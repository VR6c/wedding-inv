import React from 'react'
import { AudioLines, Play, Volume2, VolumeX } from 'lucide-react'
import type { AudioController } from '../../hooks/useAudioController'

interface MusicFloatingControlProps {
  audio: AudioController
  musicTitle: string
}

export const MusicFloatingControl: React.FC<MusicFloatingControlProps> = ({
  audio,
  musicTitle,
}) => {
  if (!audio.hasTrack) return null

  return (
    <div
      className="absolute right-3 top-3 z-10 flex items-center rounded-full border border-royal-gold/60 bg-royal-ivory/95 px-1 text-royal-ink shadow-lg backdrop-blur-sm sm:right-4 sm:top-4"
      role="group"
      aria-label="Wedding background music controls"
      title={musicTitle || 'Khmer Instrumental'}
    >
      <button
        type="button"
        onClick={audio.togglePlayPause}
        aria-label={audio.isPlaying ? 'Pause background music' : 'Play background music'}
        className="en-heading flex min-h-11 items-center gap-2 rounded-full px-2.5 text-sm font-bold uppercase tracking-wide transition-colors duration-300 hover:bg-royal-champagne/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal-gold"
      >
        {audio.isPlaying ? <AudioLines aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
        <span className="invitation-gold-lettering">{audio.isPlaying && !audio.isMuted ? 'Music On' : 'Music Off'}</span>
      </button>

      <button
        type="button"
        onClick={audio.toggleMute}
        aria-label={audio.isMuted ? 'Unmute background music' : 'Mute background music'}
        className="flex size-11 items-center justify-center rounded-full transition-colors duration-300 hover:bg-royal-champagne/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal-gold"
      >
        {audio.isMuted ? <VolumeX aria-hidden="true" className="size-4" /> : <Volume2 aria-hidden="true" className="size-4" />}
      </button>
    </div>
  )
}
