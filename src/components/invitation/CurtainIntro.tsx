import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import curtainLandscape from '../../assets/curtain-opening.mp4'
import curtainPortrait from '../../assets/curtain-opening-portrait.mp4'
import curtainPoster from '../../assets/curtain-opening-poster.jpg'

const INTRO_TIMEOUT_MS = 5500
const CURTAIN_START_SECONDS = 0.35
const CURTAIN_OLIVE = '#4E5B36'

export function CurtainIntro({ onComplete }: { onComplete: () => void }) {
  const reducedMotion = useReducedMotion()
  const paletteId = useId()
  const videoRef = useRef<HTMLVideoElement>(null)
  const finishedRef = useRef(false)
  const [source] = useState(() => window.matchMedia('(orientation: portrait)').matches
    ? curtainPortrait
    : curtainLandscape)

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    onComplete()
  }, [onComplete])

  useEffect(() => {
    if (reducedMotion) {
      finish()
      return
    }

    let active = true
    const timeout = window.setTimeout(finish, INTRO_TIMEOUT_MS)
    videoRef.current?.play().catch(() => {
      if (active) finish()
    })

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [finish, reducedMotion])

  if (reducedMotion) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="invitation-curtain-intro fixed inset-0 z-20 isolate overflow-hidden"
      style={{ backgroundColor: CURTAIN_OLIVE }}
    >
      <svg aria-hidden="true" className="absolute" width="0" height="0">
        <filter id={paletteId} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feFlood floodColor="#C4AA70" result="gold" />
          <feFlood floodColor={CURTAIN_OLIVE} result="cream" />
          {/* The red channel retains the velvet folds when used as a highlight mask. */}
          <feColorMatrix
            in="SourceGraphic"
            values="0 0 0 0 0
                    0 0 0 0 0
                    0 0 0 0 0
                    1 0 0 0 0"
            result="highlights"
          />
          <feComposite in="cream" in2="highlights" operator="in" result="creamHighlights" />
          <feMerge>
            <feMergeNode in="gold" />
            <feMergeNode in="creamHighlights" />
          </feMerge>
        </filter>
      </svg>
      <span role="status" className="sr-only">Opening invitation</span>
      <video
        ref={videoRef}
        src={source}
        poster={curtainPoster}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onLoadedMetadata={({ currentTarget }) => {
          currentTarget.currentTime = CURTAIN_START_SECONDS
        }}
        onEnded={finish}
        onError={finish}
        className="h-full w-full object-cover"
        style={{ filter: `url("#${paletteId}")` }}
      />
    </motion.div>
  )
}
