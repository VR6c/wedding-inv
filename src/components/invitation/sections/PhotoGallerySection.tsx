import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import { SunsetSectionHeading } from './SunsetSectionHeading'
import type { WeddingMediaItem } from '../../../types/wedding'

interface PhotoGallerySectionProps {
  photos: WeddingMediaItem[]
  scrollViewportRef: React.RefObject<HTMLDivElement | null>
}

export const PhotoGallerySection: React.FC<PhotoGallerySectionProps> = ({ photos, scrollViewportRef }) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const touchStartXRef = useRef<number | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  const handleNext = useCallback(() => {
    setSelectedIdx((prev) => (prev === null ? null : (prev + 1) % photos.length))
  }, [photos.length])

  const handlePrev = useCallback(() => {
    setSelectedIdx((prev) => (prev === null ? null : (prev - 1 + photos.length) % photos.length))
  }, [photos.length])

  const isLightboxOpen = selectedIdx !== null

  useEffect(() => {
    const scrollViewport = scrollViewportRef.current
    if (!isLightboxOpen || !scrollViewport) return

    const previousOverflow = scrollViewport.style.overflowY
    scrollViewport.style.overflowY = 'hidden'
    closeButtonRef.current?.focus({ preventScroll: true })

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIdx(null)
      if (e.key === 'ArrowRight') handleNext()
      if (e.key === 'ArrowLeft') handlePrev()

      if (e.key === 'Tab') {
        const dialog = closeButtonRef.current?.closest('[role="dialog"]')
        const focusable = dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
        if (!focusable?.length) return

        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      scrollViewport.style.overflowY = previousOverflow
      triggerRef.current?.focus({ preventScroll: true })
    }
  }, [isLightboxOpen, handleNext, handlePrev, scrollViewportRef])

  if (photos.length === 0) return null

  return (
    <section id="section-gallery" aria-labelledby="wedding-gallery-title" className="sunset-section sunset-gallery">
      <div className="sunset-gallery-container">
        <SunsetSectionHeading id="wedding-gallery-title" title="អាល់ប៊ុមរូបថត" subtitle="Wedding Gallery" />

        <div className="sunset-gallery-grid">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              data-invitation-reveal=""
              onClick={(event) => {
                triggerRef.current = event.currentTarget
                setSelectedIdx(index)
              }}
              className="sunset-gallery-tile"
              aria-haspopup="dialog"
              aria-label={`Open photo ${photo.title || photo.caption || index + 1}`}
            >
              <span className="sunset-gallery-photo">
                <img
                  src={photo.url}
                  alt={photo.caption || photo.title || `Wedding photo ${index + 1}`}
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="sunset-gallery-expand" aria-hidden="true"><Expand className="size-4" /></span>
            </button>
          ))}
        </div>
      </div>

      {/* Full-screen Swipeable Lightbox */}
      {createPortal(
        <AnimatePresence>
          {selectedIdx !== null && photos[selectedIdx] && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="invitation-gallery-lightbox fixed inset-0 z-50 flex touch-none items-center justify-center overscroll-contain bg-royal-background/95 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label="Wedding photo gallery lightbox"
              onClick={() => setSelectedIdx(null)}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current
                const endX = e.changedTouches[0]?.clientX
                if (startX === null || endX === undefined) return
                const delta = endX - startX
                if (Math.abs(delta) > 45) {
                  if (delta < 0) handleNext()
                  else handlePrev()
                }
                touchStartXRef.current = null
              }}
            >
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setSelectedIdx(null)}
                aria-label="Close lightbox"
                className="absolute right-4 top-4 z-10 rounded-full border border-royal-gold royal-gold-action p-2.5 transition-all duration-300 ease-out min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handlePrev()
                }}
                aria-label="Previous photo"
                className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-10 rounded-full border border-royal-gold royal-gold-action p-3 transition-all duration-300 ease-out min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div
                className="relative max-w-4xl max-h-[84dvh] flex flex-col items-center"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={photos[selectedIdx].url}
                  alt={photos[selectedIdx].caption || photos[selectedIdx].title}
                  className="max-h-[75dvh] w-auto max-w-full rounded-lg border border-royal-gold/40 object-contain shadow-royal"
                />
                <div className="mt-3 text-center text-royal-ink">
                  {photos[selectedIdx].caption && (
                    <p className="khmer-body invitation-gold-lettering text-sm">
                      {photos[selectedIdx].caption}
                    </p>
                  )}
                  <p className="invitation-gold-lettering text-xs text-royal-muted mt-1 tabular-nums">
                    {selectedIdx + 1} / {photos.length}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleNext()
                }}
                aria-label="Next photo"
                className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-10 rounded-full border border-royal-gold royal-gold-action p-3 transition-all duration-300 ease-out min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </section>
  )
}
