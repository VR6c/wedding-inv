import React, { useId } from 'react'

interface KbachCornerProps {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  className?: string
}

/**
 * Traditional Khmer Kbach (ក្បាច់ភ្ញីទេស / Kbach Angkor) corner filigree ornament.
 */
export const KbachCorner: React.FC<KbachCornerProps> = ({ position, className = 'w-12 h-12' }) => {
  const goldId = useId()
  const transforms: Record<KbachCornerProps['position'], string> = {
    'top-left': '',
    'top-right': 'scale(-1, 1)',
    'bottom-left': 'scale(1, -1)',
    'bottom-right': 'scale(-1, -1)',
  }

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ transform: transforms[position] }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff1bb" />
          <stop offset="0.35" stopColor="#e6b956" />
          <stop offset="0.68" stopColor="#a36d24" />
          <stop offset="1" stopColor="#f3ce77" />
        </linearGradient>
      </defs>
      <path d="M4 75 V16 Q4 4 16 4 H75" stroke="#a66c26" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M7 72 V16 Q7 7 16 7 H72" stroke="#ffe5a0" strokeWidth="1" strokeLinecap="round" />
      <path d="M11 62 V19 Q11 11 19 11 H62" stroke="#c88e35" strokeWidth="0.85" strokeOpacity="0.75" />
      {/* Mirrored leaves and curling Kbach flame scrolls grow out from the corner. */}
      <path d="M12 13 C23 10 36 15 43 9 C41 20 31 25 24 23 C31 28 31 35 25 41 C24 30 17 27 12 26 Z" fill={`url(#${goldId})`} stroke="#8e5b20" strokeWidth="1.3" />
      <path d="M14 14 C23 17 28 18 36 14 M18 19 C25 23 26 29 25 35" stroke="#fff0b1" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M38 12 C49 7 54 10 63 8 C59 15 53 20 43 17 C49 19 51 24 49 29 C44 24 41 19 38 12 Z" fill={`url(#${goldId})`} stroke="#966323" strokeWidth="1" />
      <path d="M12 37 C8 46 11 54 8 63 C17 59 21 53 18 44 C21 49 26 51 31 49 C25 44 19 41 12 37 Z" fill={`url(#${goldId})`} stroke="#966323" strokeWidth="1" />
      <path d="M22 24 C32 20 39 24 37 31 C36 36 29 36 28 31 C28 28 31 27 33 29 M24 24 C20 32 23 39 30 40 C37 41 42 35 41 29" stroke="#a76d26" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M29 25 C36 22 42 24 46 29 M24 28 C23 36 26 42 31 46 M46 14 L57 10 M14 46 L10 57" stroke="#ffe8a0" strokeWidth="0.9" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3.6" fill={`url(#${goldId})`} stroke="#87571c" strokeWidth="1" />
      <circle cx="16" cy="16" r="1.25" fill="#fff5c5" />
      <circle cx="54" cy="14" r="1.7" fill="#f4cb70" />
      <circle cx="14" cy="54" r="1.7" fill="#f4cb70" />
    </svg>
  )
}

/** Decorative overlay for any positioned invitation card or border. */
export const KbachFrameCorners: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`kbach-frame-corners ${className}`} aria-hidden="true">
    <KbachCorner position="top-left" className="kbach-frame-corner kbach-frame-corner--top-left" />
    <KbachCorner position="top-right" className="kbach-frame-corner kbach-frame-corner--top-right" />
    <KbachCorner position="bottom-left" className="kbach-frame-corner kbach-frame-corner--bottom-left" />
    <KbachCorner position="bottom-right" className="kbach-frame-corner kbach-frame-corner--bottom-right" />
  </div>
)

interface KbachDividerProps {
  className?: string
}

/**
 * Symmetrical Khmer lotus & royal scroll divider used between sections and headings.
 */
export const KbachDivider: React.FC<KbachDividerProps> = ({ className = 'w-full max-w-xs' }) => {
  return (
    <div className={`mx-auto flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-royal-gold/70 to-royal-gold" />
      <svg viewBox="0 0 96 28" className="w-20 h-7 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M48 3 C51 9, 55 12, 60 14 C55 16, 51 19, 48 25 C45 19, 41 16, 36 14 C41 12, 45 9, 48 3 Z"
          stroke="rgb(var(--royal-gold))"
          strokeWidth="1.3"
          fill="rgb(var(--royal-button))"
          fillOpacity="0.32"
        />
        <path
          d="M34 14 C27 9, 20 9, 14 14 C20 19, 27 19, 34 14 Z"
          stroke="rgb(var(--royal-gold))"
          strokeWidth="1.1"
          fill="rgb(var(--royal-ivory))"
        />
        <path
          d="M62 14 C69 9, 76 9, 82 14 C76 19, 69 19, 62 14 Z"
          stroke="rgb(var(--royal-gold))"
          strokeWidth="1.1"
          fill="rgb(var(--royal-ivory))"
        />
        <circle cx="48" cy="14" r="2.5" fill="rgb(var(--royal-gold))" />
        <circle cx="8" cy="14" r="1.6" fill="rgb(var(--royal-gold))" />
        <circle cx="88" cy="14" r="1.6" fill="rgb(var(--royal-gold))" />
      </svg>
      <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-royal-gold/70 to-royal-gold" />
    </div>
  )
}

interface GoldenOrnamentalFrameProps {
  children: React.ReactNode
  className?: string
  innerClassName?: string
}

/**
 * Luxurious royal Khmer ornamental card frame with double borders and Kbach corners.
 */
export const GoldenOrnamentalFrame: React.FC<GoldenOrnamentalFrameProps> = ({
  children,
  className = '',
  innerClassName = '',
}) => {
  return (
    <div
      className={`kbach-card relative rounded-xl royal-gold-panel p-1.5 sm:p-2 ${className}`}
    >
      <KbachFrameCorners />
      <div
        className={`relative rounded-lg border border-royal-gold/45 bg-royal-ivory/90 px-4 py-4 sm:px-7 sm:py-6 ${innerClassName}`}
      >
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  )
}
