import React from 'react'

interface GoldenParticlesProps {
  enabled?: boolean
}

const STAR_COUNT = 28

const FALLING_STARS = Array.from({ length: STAR_COUNT }, (_, index) => {
  const duration = 11 + ((index * 5) % 9) * 0.7
  const phase = ((index * 11) % STAR_COUNT) / STAR_COUNT

  return {
    left: ((index + 0.25 + ((index * 3) % 7) * 0.08) / STAR_COUNT) * 100,
    size: 5 + ((index * 5) % 9),
    duration,
    delay: -phase * duration,
    twinkleDuration: 1.8 + ((index * 7) % 11) * 0.18,
    twinkleDelay: -phase * 3.6,
  }
})

export const GoldenParticles: React.FC<GoldenParticlesProps> = React.memo(({ enabled = true }) => {
  if (!enabled) return null

  return (
    <div className="golden-particles pointer-events-none absolute inset-0 z-[2] overflow-hidden" aria-hidden="true">
      {FALLING_STARS.map(({ left, size, duration, delay, twinkleDuration, twinkleDelay }) => (
        <span
          key={left}
          className="golden-falling-star"
          style={{
            left: `${left}%`,
            width: `${size}px`,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
          }}
        >
          <span
            className="golden-star-light"
            style={{
              animationDuration: `${twinkleDuration}s`,
              animationDelay: `${twinkleDelay}s`,
            }}
          />
        </span>
      ))}
    </div>
  )
})

GoldenParticles.displayName = 'GoldenParticles'
