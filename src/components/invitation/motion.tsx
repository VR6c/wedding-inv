import React from 'react'
import { motion } from 'framer-motion'
import calligraphy from '../../assets/gold-khmer-calligraphy-with-lotus-flourish.webp'

export const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const

interface FadeInProps {
  delay?: number
  /** Vertical offset to rise from; 0 skips the slide. */
  y?: number
  /** Starting scale; 1 skips the zoom. */
  scale?: number
  className?: string
  children: React.ReactNode
}

/** Entrance used by the cover: fades in (optionally rising or scaling) once on mount. */
export const FadeIn: React.FC<FadeInProps> = ({ delay = 0, y = 12, scale = 1, className, children }) => (
  <motion.div
    initial={{ opacity: 0, y, scale }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ duration: 1, delay, ease: SMOOTH_EASE }}
    className={className}
  >
    {children}
  </motion.div>
)

/** The "Siri Sovsdey Apeapipea" gold calligraphy shared by the cover and the hero card. */
export const CalligraphyImage: React.FC = () => (
  <img
    src={calligraphy}
    alt="សិរីសួស្តី អាពាហ៍ពិពាហ៍"
    width={2172}
    height={724}
    className="h-auto w-full"
  />
)
