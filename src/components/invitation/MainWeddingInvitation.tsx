import React, { useLayoutEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { GoldenParticles } from '../cultural/GoldenParticles'
import { HeroSection, CoupleSection } from './sections/HeroAndCoupleSections'
import { InvitationMessageSection } from './sections/InvitationMessageSection'
import { PhotoGallerySection } from './sections/PhotoGallerySection'
import { SaveTheDateSection } from './sections/SaveTheDateSection'
import { ProgramTimelineSection } from './sections/ProgramTimelineSection'
import { VenueLocationSection } from './sections/VenueLocationSection'
import { WeddingGiftSection } from './sections/WeddingGiftSection'
import { ThankYouSection } from './sections/ThankYouSection'
import type { PublicInvitationPayload } from '../../types/wedding'
import './sunset-sections.css'

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const
interface MainWeddingInvitationProps {
  payload: PublicInvitationPayload
  musicControl?: React.ReactNode
}

/**
 * Page 03 — Vertically Scrolling Royal Khmer Wedding Invitation.
 * Renders Sections 01 through 09 in the exact required sequence.
 */
export const MainWeddingInvitation: React.FC<MainWeddingInvitationProps> = ({ payload, musicControl }) => {
  const guestNameKm = payload.guest?.nameKm ?? 'ភ្ញៀវកិត្តិយស'
  const guestNameEn = payload.guest?.nameEn
  const scrollViewportRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const viewport = scrollViewportRef.current
    if (!viewport || typeof IntersectionObserver === 'undefined') return

    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-invitation-reveal', 'visible')
        revealObserver.unobserve(entry.target)
      }
    }, { root: viewport })

    const observeNewContent = () => {
      for (const element of viewport.querySelectorAll('[data-invitation-reveal=""]')) {
        element.setAttribute('data-invitation-reveal', 'pending')
        revealObserver.observe(element)
      }
    }

    observeNewContent()
    const contentObserver = new MutationObserver(observeNewContent)
    contentObserver.observe(viewport, { childList: true, subtree: true })

    return () => {
      contentObserver.disconnect()
      revealObserver.disconnect()
      for (const element of viewport.querySelectorAll('[data-invitation-reveal]')) {
        element.setAttribute('data-invitation-reveal', '')
      }
    }
  }, [])

  return (
    <motion.main
      key="main-wedding-invitation"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1, ease: SMOOTH_EASE }}
      className="invitation-scene"
    >
      <div className="invitation-scene-window invitation-page-border lotus-pattern">
        <GoldenParticles enabled={payload.settings.particlesEnabled} />
        {musicControl}

        <div
          ref={scrollViewportRef}
          className="invitation-scene-scroll"
          role="region"
          aria-label="Wedding invitation"
          tabIndex={0}
        >
          <HeroSection settings={payload.settings} />
          <CoupleSection settings={payload.settings} />
          <InvitationMessageSection
            settings={payload.settings}
            guestNameKm={guestNameKm}
            guestNameEn={guestNameEn}
          />
          <PhotoGallerySection photos={payload.gallery} scrollViewportRef={scrollViewportRef} />
          <SaveTheDateSection settings={payload.settings} />
          <ProgramTimelineSection programs={payload.programs} />
          <VenueLocationSection venue={payload.venue} />
          <WeddingGiftSection gift={payload.gift} sectionEnabled={payload.settings.giftSectionEnabled} />
          <ThankYouSection payload={payload} />
        </div>
      </div>
    </motion.main>
  )
}
