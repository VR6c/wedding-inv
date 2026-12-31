import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { CurtainIntro } from '../../components/invitation/CurtainIntro'
import { InvitationCover } from '../../components/invitation/InvitationCover'
import { GuestStatusFallback } from '../../components/invitation/GuestStatusFallback'
import { GoldLetteringBevel } from '../../components/invitation/GoldLetteringBevel'
import { MusicFloatingControl } from '../../components/invitation/MusicFloatingControl'
import { useAudioController } from '../../hooks/useAudioController'
import { fetchInvitationByToken, trackInvitationEvent } from '../../lib/weddingApi'
import type { InvitationLookupState, PublicInvitationPayload } from '../../types/wedding'

const loadMainInvitation = () =>
  import('../../components/invitation/MainWeddingInvitation').then((m) => ({
    default: m.MainWeddingInvitation,
  }))

const MainWeddingInvitation = lazy(loadMainInvitation)

type InviteStage = 'intro' | 'cover' | 'main'

export const InvitePage: React.FC = () => {
  const { token } = useParams<{ token: string }>()
  const [lookupState, setLookupState] = useState<InvitationLookupState>('loading')
  const [payload, setPayload] = useState<PublicInvitationPayload | null>(null)
  const [stage, setStage] = useState<InviteStage>('intro')

  useEffect(() => {
    let active = true
    setStage('intro')

    if (!token || !token.trim()) {
      setLookupState('no_token')
      return
    }

    setLookupState('loading')
    fetchInvitationByToken(token)
      .then((result) => {
        if (!active) return
        setPayload(result)
        if (result.status === 'valid') {
          setLookupState('valid')
        } else if (result.status === 'disabled') {
          setLookupState('disabled')
        } else {
          setLookupState('not_found')
        }
      })
      .catch(() => {
        if (!active) return
        setLookupState('error')
      })

    return () => {
      active = false
    }
  }, [token])

  // Fetch the main invitation chunk while the guest watches the curtain, so tapping "open" is instant.
  useEffect(() => {
    if (lookupState === 'valid') void loadMainInvitation()
  }, [lookupState])

  useEffect(() => {
    if (payload?.settings.siteTitle) {
      document.title = payload.settings.siteTitle
    }
  }, [payload?.settings.siteTitle])

  const audio = useAudioController(
    payload?.settings.musicUrl ?? '',
    payload?.settings.musicEnabled ?? false
  )
  const { unlockAndPlay } = audio

  const handleCurtainComplete = useCallback(() => {
    setStage((current) => current === 'intro' ? 'cover' : current)
  }, [])

  const handleOpenInvitation = useCallback(() => {
    if (!token) return
    // Track invitation open event (distinct from RSVP confirmation)
    trackInvitationEvent(token, 'opened').catch(() => {})
    unlockAndPlay()
    setStage('main')
  }, [token, unlockAndPlay])

  if (lookupState !== 'valid' || !payload || !payload.guest) {
    const fallbackState = lookupState === 'valid' ? 'not_found' : lookupState
    return <GuestStatusFallback state={fallbackState} settings={payload?.settings} />
  }

  return (
    <div className="w-full bg-royal-ivory">
      <GoldLetteringBevel />
      {/* Sync mode: the cover mounts beneath the curtain, which fades away to reveal it. */}
      <AnimatePresence>
        {stage === 'intro' && (
          <CurtainIntro key="curtain" onComplete={handleCurtainComplete} />
        )}

        {(stage === 'intro' || stage === 'cover') && (
          <InvitationCover
            key="cover"
            settings={payload.settings}
            guestNameKm={payload.guest.nameKm}
            guestNameEn={payload.guest.nameEn}
            guestType={payload.guest.guestType}
            onOpenInvitation={handleOpenInvitation}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {stage === 'main' && (
          <Suspense
            key="main"
            fallback={
              <div className="min-h-[100dvh] silk-texture flex items-center justify-center text-sm text-royal-ink">
                Opening Royal Wedding Invitation...
              </div>
            }
          >
            <MainWeddingInvitation
              payload={payload}
              musicControl={<MusicFloatingControl audio={audio} musicTitle={payload.settings.musicTitle} />}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  )
}
