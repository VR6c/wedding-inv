import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert, Sparkles } from 'lucide-react'
import { GoldenOrnamentalFrame, KbachDivider } from '../cultural/KbachOrnament'
import type { InvitationLookupState, WeddingSettings } from '../../types/wedding'

interface GuestStatusFallbackProps {
  state: Exclude<InvitationLookupState, 'valid'>
  settings?: WeddingSettings
}

export const GuestStatusFallback: React.FC<GuestStatusFallbackProps> = ({ state, settings }) => {
  if (state === 'loading') {
    return (
      <div className="min-h-[100dvh] silk-texture flex flex-col items-center justify-center px-6 text-center">
        <KbachDivider className="w-48 animate-pulse" />
        <p className="khmer-display mt-4 text-lg text-royal-ink">
          សូមមេត្តារង់ចាំបន្តិច...
        </p>
        <p className="en-heading text-sm text-royal-muted tracking-widest uppercase mt-1">
          Preparing Your Royal Invitation
        </p>
      </div>
    )
  }

  const contentMap = {
    not_found: {
      titleKm: 'រកមិនឃើញលិខិតអញ្ជើញនេះទេ',
      titleEn: 'Invitation Link Not Found',
      descKm:
        'សូមអភ័យទោស តំណភ្ជាប់សំបុត្រអញ្ជើញនេះមិនត្រឹមត្រូវ ឬត្រូវបានផ្លាស់ប្តូរ។ សូមទាក់ទងម្ចាស់កម្មវិធី ដើម្បីទទួលបានតំណភ្ជាប់ផ្ទាល់ខ្លួនរបស់លោកអ្នក។',
      descEn:
        'This personalized invitation link is invalid or could not be found. Please check the link shared with you.',
    },
    disabled: {
      titleKm: 'លិខិតអញ្ជើញនេះត្រូវបានផ្អាកដំណើរការ',
      titleEn: 'Invitation Currently Inactive',
      descKm:
        'សូមអភ័យទោស តំណភ្ជាប់សំបុត្រអញ្ជើញនេះត្រូវបានផ្អាកដំណើរការជាបណ្តោះអាសន្ន។ សូមទាក់ទងម្ចាស់កម្មវិធីសម្រាប់ព័ត៌មានបន្ថែម។',
      descEn:
        'This invitation link has been deactivated by the hosts. Please contact the wedding organizers for assistance.',
    },
    no_token: {
      titleKm: 'សិរីសួស្តីអាពាហ៍ពិពាហ៍',
      titleEn: 'Personalized Royal Invitation',
      descKm:
        'សូមបើកលិខិតអញ្ជើញតាមរយៈតំណភ្ជាប់ផ្ទាល់ខ្លួនដែលបានផ្ញើជូនលោកអ្នកតាម Telegram, Messenger ឬ WhatsApp។',
      descEn:
        'Please open your personalized invitation link directly from the message sent to you.',
    },
    error: {
      titleKm: 'មានបញ្ហាបណ្តាញបណ្តោះអាសន្ន',
      titleEn: 'Temporary Connection Issue',
      descKm: 'សូមសាកល្បងផ្ទុកទំព័រនេះឡើងវិញម្តងទៀត។',
      descEn: 'Unable to verify the invitation right now. Please refresh and try again.',
    },
  }

  const msg = contentMap[state]

  return (
    <div className="min-h-[100dvh] silk-texture flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg text-center">
        <KbachDivider className="mx-auto mb-4 w-48" />

        <GoldenOrnamentalFrame>
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="w-11 h-11 rounded-full bg-royal-champagne/80 border border-royal-gold/50 flex items-center justify-center text-royal-ink">
              {state === 'no_token' ? (
                <Sparkles className="w-5 h-5 text-royal-muted" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-royal-ink" />
              )}
            </div>

            <h1 className="khmer-heading text-xl royal-gold-heading">{msg.titleKm}</h1>
            <p className="en-heading text-base uppercase tracking-[0.16em] text-royal-muted font-semibold">
              {msg.titleEn}
            </p>

            {settings && state === 'no_token' && (
              <p className="khmer-display text-base text-royal-ink pt-1">
                {settings.groomNameKm} <span className="text-royal-muted">និង</span>{' '}
                {settings.brideNameKm}
              </p>
            )}

            <p className="khmer-body text-sm text-royal-muted leading-relaxed max-w-md">
              {msg.descKm}
            </p>
            <p className="en-heading text-sm italic text-royal-muted max-w-md">
              {msg.descEn}
            </p>

            {state === 'no_token' && (
              <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/invite/GUEST001"
                  className="inline-flex items-center gap-2 rounded-full royal-gold-action px-5 py-2.5 text-xs font-medium border border-royal-gold/60 transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-royal-ink" />
                  <span>Preview Sample Invitation (GUEST001)</span>
                </Link>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 rounded-full bg-royal-champagne/70 px-5 py-2.5 text-xs font-medium text-royal-ink border border-royal-gold/50 hover:bg-royal-champagne transition"
                >
                  <span>Admin Dashboard</span>
                </Link>
              </div>
            )}
          </div>
        </GoldenOrnamentalFrame>
      </div>
    </div>
  )
}
