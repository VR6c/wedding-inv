import React, { useLayoutEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import coverCalligraphy from '../../assets/gold-khmer-calligraphy-with-lotus-flourish.webp'
import { GoldenParticles } from '../cultural/GoldenParticles'
import { KbachDivider } from '../cultural/KbachOrnament'
import { getGuestTypeLabel } from '../../lib/utils'
import type { GuestType, WeddingSettings } from '../../types/wedding'

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const
interface InvitationCoverProps {
  settings: WeddingSettings
  guestNameKm: string
  guestNameEn?: string
  guestType: GuestType
  onOpenInvitation: () => void
}

export const InvitationCover: React.FC<InvitationCoverProps> = ({
  settings,
  guestNameKm,
  guestNameEn,
  guestType,
  onOpenInvitation,
}) => {
  const guestBadge = getGuestTypeLabel(guestType)
  const viewportRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const panel = panelRef.current
    if (!viewport || !panel) return

    const fitPanel = () => {
      // Measure the unscaled height so fonts and longer guest names can reflow.
      const scale = Math.min(1, viewport.clientHeight / panel.offsetHeight)
      panel.style.setProperty('--cover-scale', String(scale))
    }

    fitPanel()
    const observer = new ResizeObserver(fitPanel)
    observer.observe(viewport)
    observer.observe(panel)
    return () => observer.disconnect()
  }, [])

  return (
    <motion.section
      key="invitation-cover"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.9, ease: SMOOTH_EASE }}
      className="invitation-cover-scene fixed inset-0 isolate overflow-hidden"
    >
      <div ref={viewportRef} className="invitation-cover-viewport invitation-page-border grid place-items-center">
        <GoldenParticles enabled={settings.particlesEnabled} />

        <div className="invitation-cover-panel lotus-pattern relative isolate w-full min-w-0 text-center">
          <div ref={panelRef} className="invitation-cover-content flex w-full min-w-0 flex-col items-center">

            <div className="invitation-cover-column">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: SMOOTH_EASE }}
              className="invitation-cover-divider"
            >
              <KbachDivider className="w-40 sm:w-56" />
            </motion.div>

            <motion.h1
              lang="km"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.15, ease: SMOOTH_EASE }}
              className="invitation-cover-title"
            >
              <img
                src={coverCalligraphy}
                alt="សិរីសួស្តី អាពាហ៍ពិពាហ៍"
                width={2172}
                height={724}
                className="h-auto w-full"
              />
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.25, ease: SMOOTH_EASE }}
              className="invitation-cover-names flex flex-col items-center gap-1"
            >
              <div className="invitation-cover-person">
                <p lang="km" className="khmer-display text-lg sm:text-2xl invitation-gold-lettering font-semibold">
                  {settings.groomNameKm}
                </p>
                {settings.groomNameEn && (
                  <span lang="en" className="en-heading text-sm sm:text-base italic invitation-gold-lettering font-semibold tracking-wide">
                    {settings.groomNameEn}
                  </span>
                )}
              </div>

              <span className="khmer-display my-1 inline-flex items-center gap-2 text-base sm:text-lg">
                <span className="h-[1px] w-6 bg-royal-gold/60" />
                <span lang="km" className="invitation-gold-lettering">និង</span>
                <span className="h-[1px] w-6 bg-royal-gold/60" />
              </span>

              <div className="invitation-cover-person">
                <p lang="km" className="khmer-display text-lg sm:text-2xl invitation-gold-lettering font-semibold">
                  {settings.brideNameKm}
                </p>
                {settings.brideNameEn && (
                  <span lang="en" className="en-heading text-sm sm:text-base italic invitation-gold-lettering font-semibold tracking-wide">
                    {settings.brideNameEn}
                  </span>
                )}
              </div>
            </motion.div>
            </div>

            <div className="invitation-cover-column invitation-cover-details">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.35, ease: SMOOTH_EASE }}
            >
              <h2 lang="km" className="khmer-heading text-base sm:text-lg invitation-gold-lettering">
                សូមគោរពអញ្ជើញ
              </h2>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.45, ease: SMOOTH_EASE }}
              className="invitation-guest-nameplate w-full max-w-xl"
            >
              <div className="invitation-guest-nameplate-content flex flex-col items-center gap-1">
                <span className="text-[11px] uppercase tracking-[0.2em] invitation-gold-lettering font-semibold">
                  {guestBadge.km} • {guestBadge.en}
                </span>
                <p lang="km" className="invitation-cover-guest-khmer khmer-display text-base sm:text-xl md:text-2xl invitation-gold-lettering">
                  {guestNameKm}
                </p>
                {guestNameEn && (
                  <p lang="en" className="en-heading text-sm sm:text-base invitation-gold-lettering font-semibold tracking-wide">
                    {guestNameEn}
                  </p>
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.55, ease: SMOOTH_EASE }}
              className="invitation-cover-date flex flex-col items-center"
            >
              <p lang="km" className="khmer-display text-base sm:text-lg invitation-gold-lettering font-medium">
                {settings.weddingDateDisplayKm}
              </p>
              <p lang="en" className="en-heading text-xs sm:text-sm uppercase tracking-[0.22em] invitation-gold-lettering font-semibold mt-0.5">
                {settings.weddingDateDisplayEn}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.65, ease: SMOOTH_EASE }}
              className="invitation-cover-action"
            >
              <button
                type="button"
                onClick={onOpenInvitation}
                className="group relative inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full royal-gold-action px-8 py-3.5 transition-all duration-500 ease-out active:scale-[0.98] sm:px-10 sm:py-4"
              >
                <Sparkles aria-hidden="true" className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12" />
                <span lang="km" className="khmer-display text-base sm:text-lg leading-none pt-0.5 invitation-gold-lettering">
                  បើកសំបុត្រ
                </span>
              </button>
            </motion.div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
