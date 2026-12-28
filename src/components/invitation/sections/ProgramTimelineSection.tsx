import { CakeSlice, Clock, Gem, Gift, HandHeart, Users, Utensils } from 'lucide-react'
import { SunsetSectionHeading } from './SunsetSectionHeading'
import type { WeddingProgramItem } from '../../../types/wedding'

interface ProgramTimelineSectionProps {
  programs: WeddingProgramItem[]
}

const PROGRAM_ICONS = {
  guests: Users,
  blessings: HandHeart,
  ritual: Gem,
  lunch: Utensils,
  banquet: Gift,
  cake: CakeSlice,
} satisfies Record<WeddingProgramItem['iconKey'], typeof Clock>

export function ProgramTimelineSection({ programs }: ProgramTimelineSectionProps) {
  const visiblePrograms = programs.filter((item) => item.isVisible).sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <section id="section-program" className="sunset-section" aria-labelledby="wedding-program-title">
      <div className="sunset-container sunset-program">
        <SunsetSectionHeading id="wedding-program-title" title="កម្មវិធីមង្គលការ" subtitle="Wedding Program" />
        <ol className="sunset-program-list">
          {visiblePrograms.map((item) => {
            const Icon = PROGRAM_ICONS[item.iconKey] ?? Clock
            return (
              <li
                key={item.id}
                data-invitation-reveal=""
                className="sunset-panel sunset-program-item"
              >
                <span className="sunset-medallion"><Icon aria-hidden="true" /></span>
                <div className="min-w-0">
                  <h3 lang="km" className="khmer-body sunset-gold-copy py-1 font-bold">{item.titleKm}</h3>
                  <div className="sunset-program-details khmer-body">
                    <p><Clock aria-hidden="true" /><strong className="sunset-gold-copy">{item.timeKm}</strong></p>
                  </div>
                  <p className="khmer-body sunset-program-date sunset-gold-copy" lang="km">{item.dateKm}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
