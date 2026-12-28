import { useEffect, useState } from 'react'
import { Check, Copy, Download, Gift, QrCode } from 'lucide-react'
import { SunsetSectionHeading } from './SunsetSectionHeading'
import type { GiftSettings } from '../../../types/wedding'

interface WeddingGiftSectionProps {
  gift: GiftSettings
  sectionEnabled: boolean
}

export function WeddingGiftSection({ gift, sectionEnabled }: WeddingGiftSectionProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  useEffect(() => {
    if (copyStatus === 'idle') return
    const timer = window.setTimeout(() => setCopyStatus('idle'), 2200)
    return () => window.clearTimeout(timer)
  }, [copyStatus])

  if (!sectionEnabled || !gift.isEnabled) return null

  const qrImageUrl = gift.khqrImageUrl.trim() || '/aba-khqr.jpg'
  const hasBankDetails = Boolean(gift.bankName && gift.accountNumber && gift.accountHolderName)
  const showBankDetails = gift.showPaymentDetails && (
    hasBankDetails || Boolean(qrImageUrl && (gift.bankName || gift.accountNumber || gift.accountHolderName))
  )

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(gift.accountNumber)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  return (
    <section id="section-gift" className="sunset-section" aria-labelledby="wedding-gift-title">
      <div className="sunset-container sunset-gift">
        <SunsetSectionHeading id="wedding-gift-title" title="ចំណងដៃអាពាហ៍ពិពាហ៍" subtitle="Blessings & Gifts" />

        <div className="sunset-panel sunset-gift-panel" data-invitation-reveal="">
          {qrImageUrl && (
            <div className="sunset-qr" data-invitation-reveal="">
              <p className="en-heading sunset-qr-title invitation-gold-lettering">ABA KHQR</p>
              <div className="sunset-qr-image">
                <img src={qrImageUrl} alt="ABA KHQR payment code" loading="lazy" decoding="async" />
              </div>
              <a href={qrImageUrl} download="aba-khqr.jpg" target="_blank" rel="noopener noreferrer" className="sunset-button sunset-button-primary">
                <Download aria-hidden="true" />
                <span className="invitation-gold-lettering">Download KHQR</span>
              </a>
            </div>
          )}

          <div className="sunset-gift-message" data-invitation-reveal="">
            <span className="sunset-medallion"><Gift aria-hidden="true" /></span>
            <p lang="km" className="khmer-body sunset-gold-copy">
              {gift.messageKm ||
                'វត្តមាន និងពរជ័យរបស់លោកអ្នកគឺជាកិត្តិយសដ៏ថ្លៃថ្លាបំផុតសម្រាប់យើងខ្ញុំ។'}
            </p>
            <p lang="en" className="en-heading sunset-gift-translation sunset-gold-copy">
              Your presence and blessings mean so much to us.
            </p>

            {showBankDetails && (
              <div className="sunset-inset sunset-bank" data-invitation-reveal="">
                {gift.bankName && (
                  <p className="sunset-bank-name">
                    <QrCode aria-hidden="true" />
                    <span className="invitation-gold-lettering">{gift.bankName}</span>
                  </p>
                )}
                {gift.accountHolderName && <p className="sunset-bank-holder invitation-gold-lettering">{gift.accountHolderName}</p>}
                {gift.accountNumber && (
                  <div className="sunset-bank-number">
                    <span className="invitation-gold-lettering">{gift.accountNumber}</span>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      aria-label="Copy account number"
                      title="Copy account number"
                      className="sunset-copy"
                    >
                      {copyStatus === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    </button>
                  </div>
                )}
                <p role="status" className="sunset-copy-status invitation-gold-lettering">
                  {copyStatus === 'copied' && 'Account number copied.'}
                  {copyStatus === 'error' && 'Copy unavailable. You can select the account number above.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
