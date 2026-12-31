import React from 'react'
import { KbachDivider } from '../../cultural/KbachOrnament'
import type { WeddingSettings } from '../../../types/wedding'

interface InvitationMessageSectionProps {
  settings: WeddingSettings
  guestNameKm: string
  guestNameEn?: string
}

export const InvitationMessageSection: React.FC<InvitationMessageSectionProps> = ({
  settings,
  guestNameKm,
  guestNameEn,
}) => {
  return (
    <section id="section-invitation-message" className="py-12 sm:py-16 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl" data-invitation-reveal="">
        <div className="sunset-panel sunset-message-frame">
          <div className="text-center py-3 sm:py-5 px-3 sm:px-6">
            <h2 className="khmer-heading sunset-gold-heading invitation-gold-lettering text-xl sm:text-2xl md:text-3xl">
              សូមគោរពអញ្ជើញ
            </h2>
            <p className="sunset-eyebrow invitation-gold-lettering mt-1">
              Cordial Invitation
            </p>
            <KbachDivider className="w-44 my-4" />

            <div className="invitation-guest-nameplate mx-auto my-5 max-w-lg" data-invitation-reveal="">
              <div className="invitation-guest-nameplate-content">
                <p className="sunset-muted-copy invitation-gold-lettering text-xs font-medium sm:text-sm">
                  ជូនចំពោះភ្ញៀវកិត្តិយស • Honored Guest
                </p>
                <p className="khmer-heading sunset-gold-heading invitation-gold-lettering mt-1 text-sm leading-snug sm:text-2xl">
                  {guestNameKm}
                </p>
                {guestNameEn && (
                  <p className="en-heading sunset-muted-copy invitation-gold-lettering mt-0.5 text-[0.6875rem] italic sm:text-base">
                    {guestNameEn}
                  </p>
                )}
              </div>
            </div>

            <p className="khmer-body sunset-gold-copy mx-auto max-w-2xl text-base leading-[2] md:text-[1.0625rem]" data-invitation-reveal="">
              {settings.invitationMessageKm}
            </p>

            <p className="en-heading sunset-gold-copy mx-auto mt-5 max-w-xl text-base italic leading-relaxed sm:text-lg" data-invitation-reveal="">
              &ldquo;{settings.invitationMessageEn}&rdquo;
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
