import React, { useState } from 'react'
import { Phone } from 'lucide-react'
import { KbachDivider } from '../../cultural/KbachOrnament'
import type { PublicInvitationPayload } from '../../../types/wedding'
import { GuestWishes } from './GuestWishes'

interface ThankYouSectionProps {
  payload: PublicInvitationPayload
}

const contactIconClass = 'royal-gold-action inline-flex size-12 items-center justify-center rounded-full transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal-ink'

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
      <path d="M21.5 2.4 2.4 9.8a1.2 1.2 0 0 0 .1 2.3l5.1 1.7 1.9 6.1a1.2 1.2 0 0 0 2 .5l3.1-3.1 5 3.7a1.2 1.2 0 0 0 1.9-.7l2.3-16.5a1.2 1.2 0 0 0-2.3-1.4ZM10.7 17l-1.2-3.8L20 5.8 10.7 17Z" />
    </svg>
  )
}

function MessengerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.5 2 2 6.1 2 11.2c0 2.8 1.3 5.3 3.4 7V22l3.4-1.9c1 .3 2.1.4 3.2.4 5.5 0 10-4.1 10-9.3S17.5 2 12 2Zm-1.3 12.1-2.6-2.8-4.2 2.8 4.7-5 2.7 2.8 4.7-2.8-5.3 5Z" />
    </svg>
  )
}

export const ThankYouSection: React.FC<ThankYouSectionProps> = ({ payload }) => {
  const { settings, guest, invitation, otherWishes } = payload
  const [phoneVisible, setPhoneVisible] = useState(false)

  return (
    <footer
      id="section-thank-you"
      className="relative overflow-hidden px-4 pb-20 pt-14 text-center sm:px-6"
    >
      <div
        data-invitation-reveal=""
        className="sunset-panel relative mx-auto max-w-3xl px-5 py-10 sm:px-10 sm:py-12"
      >
        <h2 className="khmer-heading sunset-gold-heading invitation-gold-lettering text-xl sm:text-2xl md:text-3xl">
          សូមថ្លែងអំណរគុណ
        </h2>
        <p className="sunset-eyebrow invitation-gold-lettering mt-1">
          WITH HEARTFELT GRATITUDE
        </p>
        <KbachDivider className="w-44 my-4" />

        <p className="khmer-body sunset-gold-copy mx-auto max-w-2xl text-base leading-[2]">
          {settings.thankYouMessageKm}
        </p>
        <p className="khmer-body sunset-gold-copy mx-auto mt-5 max-w-2xl text-base leading-[2]">
          {settings.blessingMessageKm}
        </p>
        {guest && invitation && (
          <GuestWishes
            key={invitation.token}
            token={invitation.token}
            author={guest.nameKm || guest.nameEn}
            initialWish={invitation.wish}
            otherWishes={otherWishes ?? []}
          />
        )}
      </div>

      <p className="khmer-heading sunset-gold-heading invitation-gold-lettering mt-9 text-base sm:text-lg" data-invitation-reveal="">
        ទំនាក់ទំនងម្ចាស់កម្មវិធី
      </p>
      <nav aria-label="ទំនាក់ទំនងម្ចាស់កម្មវិធី" className="mt-4 flex items-center justify-center gap-4" data-invitation-reveal="">
        <button
          type="button"
          className={contactIconClass}
          onClick={() => setPhoneVisible(true)}
          aria-label="Show phone number"
          aria-expanded={phoneVisible}
          title="Show phone number"
        >
          <Phone className="size-6" aria-hidden="true" />
        </button>
        <a
          href="https://t.me/Huotphanit168"
          target="_blank"
          rel="noopener noreferrer"
          className={contactIconClass}
          aria-label="Open Telegram"
          title="Telegram"
        >
          <TelegramIcon />
        </a>
        <a
          href="https://www.facebook.com/huot.phanit.2025"
          target="_blank"
          rel="noopener noreferrer"
          className={contactIconClass}
          aria-label="Open Facebook Messenger"
          title="Messenger"
        >
          <MessengerIcon />
        </a>
      </nav>
      {phoneVisible && (
        <a href="tel:0965758004" className="mt-3 inline-block text-base font-semibold text-royal-ink underline underline-offset-4" aria-live="polite" data-invitation-reveal="">
          <span className="invitation-gold-lettering">096 57 58 004</span>
        </a>
      )}
    </footer>
  )
}
