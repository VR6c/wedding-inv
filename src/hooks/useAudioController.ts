import { useCallback, useEffect, useRef, useState } from 'react'

export interface AudioController {
  isPlaying: boolean
  isMuted: boolean
  hasTrack: boolean
  unlockAndPlay: () => void
  togglePlayPause: () => void
  toggleMute: () => void
}

/** Background music starts on a guest interaction and uses a single audio element. */
export function useAudioController(musicUrl: string, musicEnabledByAdmin: boolean): AudioController {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const hasTrack = Boolean(musicUrl && musicEnabledByAdmin)

  useEffect(() => {
    if (!hasTrack) {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
        audioRef.current = null
      }
      setIsPlaying(false)
      return
    }

    const audio = new Audio(musicUrl)
    audio.loop = true
    audio.preload = 'none'
    audio.volume = 0.45
    audio.muted = isMuted
    audioRef.current = audio

    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)

    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.pause()
      audio.src = ''
      if (audioRef.current === audio) {
        audioRef.current = null
      }
    }
  }, [musicUrl, hasTrack])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted
    }
  }, [isMuted])

  const unlockAndPlay = useCallback(() => {
    if (!audioRef.current || !hasTrack) return
    audioRef.current.play().catch(() => {
      setIsPlaying(false)
    })
  }, [hasTrack])

  const togglePlayPause = useCallback(() => {
    if (!audioRef.current || !hasTrack) return
    if (audioRef.current.paused) {
      unlockAndPlay()
    } else {
      audioRef.current.pause()
    }
  }, [hasTrack, unlockAndPlay])

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev)
  }, [])

  return {
    isPlaying,
    isMuted,
    hasTrack,
    unlockAndPlay,
    togglePlayPause,
    toggleMute,
  }
}
