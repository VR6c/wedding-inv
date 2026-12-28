import React from 'react'

interface AngkorWatProps {
  className?: string
  variant?: 'cover' | 'hero' | 'footer'
}

/**
 * Refined architectural illustration of Angkor Wat's five iconic lotus-bud towers
 * paired with traditional Khmer pedestal linework and gentle royal halo rays.
 */
export const AngkorWatIllustration: React.FC<AngkorWatProps> = ({
  className = 'w-64 sm:w-80 h-auto',
  variant = 'cover',
}) => {
  const strokeMain = variant === 'footer' ? 'rgb(var(--royal-gold))' : 'rgb(var(--royal-muted))'
  const fillAccent = variant === 'footer' ? 'rgb(var(--royal-button))' : 'rgb(var(--royal-gold))'

  return (
    <svg
      viewBox="0 0 420 185"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="angkorGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgb(var(--royal-muted))" />
          <stop offset="48%" stopColor="rgb(var(--royal-button))" />
          <stop offset="100%" stopColor="rgb(var(--royal-muted))" />
        </linearGradient>
        <radialGradient id="angkorHalo" cx="50%" cy="48%" r="46%">
          <stop offset="0%" stopColor="rgb(var(--royal-button))" stopOpacity="0.34" />
          <stop offset="65%" stopColor="rgb(var(--royal-gold))" stopOpacity="0.1" />
          <stop offset="100%" stopColor="rgb(var(--royal-gold))" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle royal halo behind central tower */}
      <circle cx="210" cy="84" r="68" fill="url(#angkorHalo)" />
      <circle
        cx="210"
        cy="84"
        r="52"
        stroke="url(#angkorGold)"
        strokeWidth="0.8"
        strokeDasharray="3 4"
        opacity="0.65"
      />

      {/* Base Terraces & Causeway Steps */}
      <path d="M22 152 H398" stroke="url(#angkorGold)" strokeWidth="1.6" />
      <path d="M40 144 H380" stroke={strokeMain} strokeWidth="1.2" opacity="0.85" />
      <path d="M58 136 H362" stroke={strokeMain} strokeWidth="1.1" opacity="0.85" />

      {/* Outer Gallery Wings */}
      <rect x="66" y="114" width="288" height="22" stroke="url(#angkorGold)" strokeWidth="1.2" fill="rgb(var(--royal-ivory))" fillOpacity="0.45" />
      <path d="M84 114 V136 M102 114 V136 M120 114 V136 M300 114 V136 M318 114 V136 M336 114 V136" stroke={strokeMain} strokeWidth="0.9" opacity="0.7" />

      {/* Far Left & Far Right Towers (Prang 1 & 5) */}
      {[90, 330].map((cx) => (
        <g key={cx} transform={`translate(${cx}, 0)`}>
          <path
            d="M-16 114 L-13 92 L-9 76 L-5 63 L0 51 L5 63 L9 76 L13 92 L16 114 Z"
            stroke="url(#angkorGold)"
            strokeWidth="1.25"
            fill="rgb(var(--royal-ivory))"
            fillOpacity="0.7"
          />
          <path d="M-11 96 H11 M-8 82 H8 M-5 69 H5" stroke={strokeMain} strokeWidth="0.9" />
          <line x1="0" y1="43" x2="0" y2="51" stroke={fillAccent} strokeWidth="1.3" />
          <circle cx="0" cy="42" r="1.6" fill={fillAccent} />
        </g>
      ))}

      {/* Inner Left & Inner Right Towers (Prang 2 & 4) */}
      {[145, 275].map((cx) => (
        <g key={cx} transform={`translate(${cx}, 0)`}>
          <path
            d="M-21 124 L-18 98 L-14 78 L-9 60 L-4 44 L0 32 L4 44 L9 60 L14 78 L18 98 L21 124 Z"
            stroke="url(#angkorGold)"
            strokeWidth="1.35"
            fill="rgb(var(--royal-ivory))"
            fillOpacity="0.82"
          />
          <path d="M-16 102 H16 M-13 84 H13 M-9 66 H9 M-5 50 H5" stroke={strokeMain} strokeWidth="0.95" />
          <line x1="0" y1="22" x2="0" y2="32" stroke={fillAccent} strokeWidth="1.4" />
          <circle cx="0" cy="21" r="1.8" fill={fillAccent} />
        </g>
      ))}

      {/* Central Sanctuary & Tallest Lotus-Bud Tower (Prang 3) */}
      <g transform="translate(210, 0)">
        <rect x="-34" y="104" width="68" height="32" stroke="url(#angkorGold)" strokeWidth="1.3" fill="rgb(var(--royal-ivory))" fillOpacity="0.92" />
        <path
          d="M-28 104 L-24 82 L-19 62 L-13 44 L-7 29 L0 14 L7 29 L13 44 L19 62 L24 82 L28 104 Z"
          stroke="url(#angkorGold)"
          strokeWidth="1.5"
          fill="rgb(var(--royal-ivory))"
          fillOpacity="0.95"
        />
        {/* Stepped lotus tiers */}
        <path d="M-22 88 H22 M-18 71 H18 M-13 54 H13 M-8 38 H8 M-4 25 H4" stroke={strokeMain} strokeWidth="1" />
        {/* Central pediment & arched entrance */}
        <path d="M-15 136 V117 C-15 107, 15 107, 15 117 V136" stroke="rgb(var(--royal-gold))" strokeWidth="1.2" fill="rgb(var(--royal-champagne))" fillOpacity="0.65" />
        <path d="M-8 136 V121 C-8 115, 8 115, 8 121 V136" stroke="url(#angkorGold)" strokeWidth="1" />
        {/* Finial spire */}
        <line x1="0" y1="4" x2="0" y2="14" stroke={fillAccent} strokeWidth="1.6" />
        <circle cx="0" cy="4" r="2.2" fill="rgb(var(--royal-gold))" />
      </g>

      {/* Subtle Water Reflection & Naga Balustrade Line */}
      <path
        d="M84 162 H336 M122 169 H298 M160 176 H260"
        stroke="url(#angkorGold)"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Left & Right Naga tips */}
      <path d="M22 152 C14 152, 12 144, 18 140 C22 137, 25 141, 24 146" stroke="url(#angkorGold)" strokeWidth="1.4" fill="none" />
      <path d="M398 152 C406 152, 408 144, 402 140 C398 137, 395 141, 396 146" stroke="url(#angkorGold)" strokeWidth="1.4" fill="none" />
    </svg>
  )
}
