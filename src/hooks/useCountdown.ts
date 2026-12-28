import { useEffect, useState } from 'react'
import { DEFAULT_WEDDING_SETTINGS } from '../data/defaultWeddingData'

export interface CountdownValues {
  days: number
  hours: number
  minutes: number
  seconds: number
  hasStarted: boolean
}

function computeRemaining(targetIso: string): CountdownValues {
  const targetMs = new Date(targetIso).getTime()
  const nowMs = Date.now()
  const diffMs = targetMs - nowMs

  if (Number.isNaN(targetMs) || diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      hasStarted: true,
    }
  }

  const totalSeconds = Math.floor(diffMs / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return {
    days,
    hours,
    minutes,
    seconds,
    hasStarted: false,
  }
}

/**
 * Real-time countdown anchored to Asia/Phnom_Penh target ISO timestamp
 * Never returns negative values.
 */
export function useCountdown(targetIso = DEFAULT_WEDDING_SETTINGS.eventDatetime): CountdownValues {
  const [values, setValues] = useState<CountdownValues>(() => computeRemaining(targetIso))

  useEffect(() => {
    setValues(computeRemaining(targetIso))
    const timer = window.setInterval(() => {
      setValues(computeRemaining(targetIso))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [targetIso])

  return values
}
