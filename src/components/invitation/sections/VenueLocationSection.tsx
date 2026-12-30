import { MapPin } from 'lucide-react'
import { getVenueMap } from '../../../lib/venueMap'
import { VenueMapPreview } from '../../VenueMapPreview'
import { SunsetSectionHeading } from './SunsetSectionHeading'
import type { WeddingVenue } from '../../../types/wedding'

interface VenueLocationSectionProps {
  venue: WeddingVenue
}

export function VenueLocationSection({ venue }: VenueLocationSectionProps) {
  const map = getVenueMap(venue)

  return (
    <section id="section-venue" className="sunset-section" aria-labelledby="wedding-venue-title">
      <div className="sunset-container">
        <SunsetSectionHeading id="wedding-venue-title" title="ទីតាំងកម្មវិធីមង្គលការ" subtitle="Wedding Venue & Location" />

        <figure className="sunset-panel sunset-venue-card royal-bevel-frame" data-invitation-reveal="">
          {map.preview && (
            <div className="sunset-venue-map">
              <VenueMapPreview src={map.preview} />
            </div>
          )}
          <figcaption className="sunset-venue-card-content" data-invitation-reveal="">
            {venue.nameKm && <h3 lang="km" className="khmer-heading sunset-gold-heading invitation-gold-lettering">{venue.nameKm}</h3>}
            {venue.nameEn && <p lang="en" className="en-heading sunset-venue-name invitation-gold-lettering">{venue.nameEn}</p>}
            {map.href && (
              <a href={map.href} target="_blank" rel="noopener noreferrer" className="sunset-button sunset-button-primary sunset-venue-view">
                <MapPin aria-hidden="true" />
                <span className="invitation-gold-lettering">View Location</span>
              </a>
            )}
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
