import { CalendarDays, Clock, Sparkles, Timer } from 'lucide-react'
import { DEFAULT_WEDDING_SETTINGS } from '../../../data/defaultWeddingData'
import { useCountdown } from '../../../hooks/useCountdown'
import type { WeddingSettings } from '../../../types/wedding'

interface SaveTheDateSectionProps {
  settings: WeddingSettings
}

export function SaveTheDateSection({ settings }: SaveTheDateSectionProps) {
  const startIso = Number.isFinite(Date.parse(settings.eventDatetime))
    ? settings.eventDatetime
    : DEFAULT_WEDDING_SETTINGS.eventDatetime
  const countdown = useCountdown(startIso)
  const tiles = [
    { labelKm: 'ថ្ងៃ', labelEn: 'Days', value: countdown.days, icon: CalendarDays },
    { labelKm: 'ម៉ោង', labelEn: 'Hours', value: countdown.hours, icon: Clock },
    { labelKm: 'នាទី', labelEn: 'Minutes', value: countdown.minutes, icon: Timer },
    { labelKm: 'វិនាទី', labelEn: 'Seconds', value: countdown.seconds, icon: Sparkles },
  ]

  return (
    <section id="section-save-the-date" className="sunset-section" aria-labelledby="save-the-date-title">
      <div className="sunset-container text-center">
        <header className="sunset-heading" data-invitation-reveal="">
          <h2 id="save-the-date-title" lang="en" className="sunset-eyebrow invitation-gold-lettering">Save the Date</h2>
          <p lang="km" className="khmer-heading sunset-gold-heading sunset-date-heading invitation-gold-lettering">
            {settings.weddingDateDisplayKm || DEFAULT_WEDDING_SETTINGS.weddingDateDisplayKm}
          </p>
          <p lang="en" className="en-heading sunset-date-en invitation-gold-lettering">
            {settings.weddingDateDisplayEn || DEFAULT_WEDDING_SETTINGS.weddingDateDisplayEn}
          </p>
        </header>

        <div className="sunset-countdown" role="timer">
          {tiles.map(({ labelKm, labelEn, value, icon: Icon }) => (
            <div key={labelEn} className="sunset-panel sunset-countdown-tile" data-invitation-reveal="">
              <span className="sunset-medallion"><Icon aria-hidden="true" /></span>
              <span className="sunset-countdown-value invitation-gold-lettering">{String(value).padStart(2, '0')}</span>
              <div className="sunset-countdown-label">
                <span lang="km" className="khmer-body invitation-gold-lettering">{labelKm}</span>
                <span aria-hidden="true" className="sunset-countdown-dot invitation-gold-lettering">·</span>
                <span lang="en" className="invitation-gold-lettering">{labelEn}</span>
              </div>
            </div>
          ))}
        </div>

        {countdown.hasStarted && (
          <p className="khmer-body invitation-gold-lettering mt-5" data-invitation-reveal="">
            កម្មវិធីមង្គលការបានចាប់ផ្តើមហើយ! សូមគោរពអញ្ជើញចូលរួមដោយក្តីសោមនស្ស។
          </p>
        )}

      </div>
    </section>
  )
}
