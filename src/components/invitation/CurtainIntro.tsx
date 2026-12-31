import { useCallback, useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { KbachDivider } from '../cultural/KbachOrnament'

const INTRO_TIMEOUT_MS = 5500
// Timeline: panels close in over the loading screen, tug, then sweep open.
const CLOSE_IN_SECONDS = 0.9
const TUG_SECONDS = 0.3
const OPEN_START_SECONDS = CLOSE_IN_SECONDS + TUG_SECONDS
const OPEN_DURATION_SECONDS = 3.2
const TOTAL_SECONDS = OPEN_START_SECONDS + OPEN_DURATION_SECONDS
// Heavy fabric: slow start, fast middle sweep, soft settle.
const VELVET_EASE = [0.65, 0, 0.3, 1] as const

const PANEL_STYLES = `
  .curtain-velvet {
    background-color: #3a4f18;
    background-image:
      repeating-linear-gradient(
        90deg,
        rgba(0, 0, 0, 0.72) 0%,
        rgba(0, 0, 0, 0.25) 6%,
        rgba(145, 180, 65, 0.38) 12%,
        rgba(95, 125, 35, 0.1) 16%,
        rgba(0, 0, 0, 0.68) 22%,
        rgba(0, 0, 0, 0.2) 28%,
        rgba(160, 195, 75, 0.42) 34%,
        rgba(70, 95, 25, 0.15) 39%,
        rgba(0, 0, 0, 0.75) 45%
      ),
      repeating-linear-gradient(
        0deg,
        rgba(255, 255, 255, 0.02) 0px,
        rgba(255, 255, 255, 0.02) 1px,
        rgba(0, 0, 0, 0.03) 1px,
        rgba(0, 0, 0, 0.03) 3px
      ),
      radial-gradient(
        ellipse at 50% 35%,
        rgba(130, 165, 50, 0.35) 0%,
        rgba(55, 75, 20, 0.6) 55%,
        rgba(15, 22, 5, 0.95) 100%
      );
    box-shadow: inset 0 0 80px rgba(0, 0, 0, 0.75);
    background-size: 135% 100%, auto, auto;
    animation: curtain-sway ${OPEN_DURATION_SECONDS + 0.6}s ease-in-out ${OPEN_START_SECONDS}s both;
  }
  /* Light sweeping across the velvet as it moves. */
  .curtain-velvet::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(105deg, transparent 38%, rgba(255, 244, 200, 0.2) 50%, transparent 62%);
    background-size: 260% 100%;
    animation: curtain-sheen ${OPEN_DURATION_SECONDS}s cubic-bezier(0.45, 0, 0.3, 1) ${OPEN_START_SECONDS}s both;
  }
  @keyframes curtain-sway {
    0% { background-position: 0% 0, 0 0, 0 0; }
    35% { background-position: 70% 0, 0 0, 0 0; }
    100% { background-position: 100% 0, 0 0, 0 0; }
  }
  @keyframes curtain-sheen {
    from { background-position: 100% 0; }
    to { background-position: 0% 0; }
  }
  @keyframes curtain-trim-shimmer {
    from { transform: translateY(-120%); }
    to { transform: translateY(420%); }
  }
  .curtain-gold-trim::after {
    content: '';
    position: absolute;
    inset: 0 0 auto 0;
    height: 30%;
    pointer-events: none;
    background: linear-gradient(180deg, transparent, rgba(255, 240, 190, 0.6), transparent);
    animation: curtain-trim-shimmer ${OPEN_DURATION_SECONDS}s ease-in-out ${OPEN_START_SECONDS}s both;
  }
  .curtain-gold-trim {
    overflow: hidden;
    background-color: #b56c2b;
    background-image:
      radial-gradient(circle at 50% 12%, #f5b041 0%, #d4731c 25%, transparent 26%),
      radial-gradient(circle at 50% 28%, #ffd27d 0%, #c96412 18%, transparent 20%),
      radial-gradient(circle at 50% 50%, #e68a2e 0%, #8f4209 30%, transparent 32%),
      repeating-linear-gradient(
        0deg,
        rgba(45, 20, 0, 0.85) 0px,
        rgba(45, 20, 0, 0.85) 4px,
        transparent 4px,
        transparent 18px
      ),
      linear-gradient(90deg, #3d2206 0%, #d9862b 25%, #ffcf7a 50%, #d9862b 75%, #3d2206 100%);
    background-size: 22px 44px, 22px 44px, 22px 44px, 100% 100%, 100% 100%;
  }
  .curtain-edge-shadow {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.35) 35%, transparent 100%);
  }
`

type Side = 'left' | 'right'

function CurtainPanel({ side, onOpened }: { side: Side; onOpened?: () => void }) {
  const isLeft = side === 'left'
  const direction = isLeft ? -1 : 1

  return (
    <motion.div
      initial={{ x: `${direction * 100}%`, skewX: direction * 3, scaleX: 1 }}
      // Close in from the sides, a small inward tug, then the heavy sweep outward.
      animate={{
        x: [`${direction * 100}%`, '0%', `${-direction * 1.2}%`, `${direction * 46}%`],
        skewX: [direction * 3, 0, 0, direction * 2.5],
        scaleX: [1, 1, 1, 0.72],
      }}
      exit={{
        x: `${direction * 135}%`,
        skewX: direction * 4,
        transition: { duration: 0.8, ease: [0.5, 0, 0.75, 0] },
      }}
      transition={{
        duration: TOTAL_SECONDS,
        ease: [[0.25, 0.8, 0.3, 1], 'easeOut', VELVET_EASE],
        times: [0, CLOSE_IN_SECONDS / TOTAL_SECONDS, OPEN_START_SECONDS / TOTAL_SECONDS, 1],
      }}
      onAnimationComplete={(definition) => {
        if (typeof definition === 'object' && 'skewX' in definition) onOpened?.()
      }}
      className={`absolute inset-y-0 w-[54%] will-change-transform ${isLeft ? 'left-0' : 'right-0'}`}
      style={{ transformOrigin: isLeft ? 'left center' : 'right center' }}
    >
      <div className="curtain-velvet relative h-full w-full">
        <div
          className={`curtain-gold-trim absolute inset-y-0 w-[26px] shadow-[0_0_15px_rgba(0,0,0,0.8)] md:w-[32px] ${
            isLeft ? 'right-0 border-l' : 'left-0 border-r'
          } border-amber-950/80`}
        >
          <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-black/70" />
        </div>
        <div
          className={`curtain-edge-shadow pointer-events-none absolute inset-y-0 w-16 opacity-80 ${
            isLeft ? 'right-0 translate-x-full' : 'left-0 -translate-x-full rotate-180'
          }`}
        />
      </div>
    </motion.div>
  )
}

export function CurtainIntro({ onComplete }: { onComplete: () => void }) {
  const reducedMotion = useReducedMotion()
  const finishedRef = useRef(false)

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

    const timeout = window.setTimeout(finish, INTRO_TIMEOUT_MS)
    return () => window.clearTimeout(timeout)
  }, [finish, reducedMotion])

  if (reducedMotion) return null

  return (
    // Transparent overlay: the InvitationCover is mounted beneath and revealed as the panels part.
    <motion.div
      initial={false}
      // Hold the overlay until the panels have slid off, then drop it.
      exit={{ opacity: 0, transition: { delay: 0.7, duration: 0.1 } }}
      className="invitation-curtain-intro fixed inset-0 z-20 isolate overflow-hidden"
    >
      <style>{PANEL_STYLES}</style>
      <span role="status" className="sr-only">Opening invitation</span>
      {/* Same look as the loading screen, so the hand-off is seamless; the panels close over it. */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: CLOSE_IN_SECONDS, duration: 0.05 }}
        className="silk-texture absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
      >
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: CLOSE_IN_SECONDS * 0.6, ease: 'easeIn' }}
          className="flex flex-col items-center"
        >
          <KbachDivider className="w-48" />
          <p className="khmer-display mt-4 text-lg text-royal-ink">សូមមេត្តារង់ចាំបន្តិច...</p>
          <p className="en-heading mt-1 text-sm uppercase tracking-widest text-royal-muted">
            Preparing Your Royal Invitation
          </p>
        </motion.div>
      </motion.div>
      {/* Dim stage that lifts as the curtain parts, so the cover brightens into view. */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.55 }}
        animate={{ opacity: 0 }}
        transition={{ delay: OPEN_START_SECONDS + 0.4, duration: OPEN_DURATION_SECONDS - 0.6, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0 bg-black"
      />
      <CurtainPanel side="left" />
      <CurtainPanel side="right" onOpened={finish} />
    </motion.div>
  )
}
