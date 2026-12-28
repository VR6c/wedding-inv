import { Building2, MapPin } from 'lucide-react'
import { DEFAULT_VENUE } from '../../../data/defaultWeddingData'
import { SunsetSectionHeading } from './SunsetSectionHeading'
import type { WeddingVenue } from '../../../types/wedding'

interface VenueLocationSectionProps {
  venue: WeddingVenue
}

export function VenueLocationSection({ venue }: VenueLocationSectionProps) {
  const nameKm = venue.nameKm || 'សណ្ឋាគារ សុខា ភ្នំពេញ'
  const nameEn = venue.nameEn || 'Sokha Phnom Penh Hotel'
  const photoUrl = venue.venuePhotoUrl === DEFAULT_VENUE.venuePhotoUrl ? '' : venue.venuePhotoUrl
  const hasCoordinates = venue.latitude !== null && venue.longitude !== null
  const searchName = venue.nameEn || venue.nameKm || nameEn
  const searchAddress = venue.addressEn || venue.addressKm
  const destination = encodeURIComponent(
    hasCoordinates ? `${venue.latitude},${venue.longitude}` : [searchName, searchAddress].filter(Boolean).join(', ')
  )
  const mapUrl = venue.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${destination}`

  return (
    <section id="section-venue" className="sunset-section" aria-labelledby="wedding-venue-title">
      <div className="sunset-container">
        <SunsetSectionHeading id="wedding-venue-title" title="ទីតាំងកម្មវិធីមង្គលការ" subtitle="Wedding Venue & Location" />

        <figure className="sunset-panel sunset-venue-card royal-bevel-frame" data-invitation-reveal="">
          <div className="sunset-venue-card-photo">
            {photoUrl ? (
              <img src={photoUrl} alt={nameEn} loading="lazy" decoding="async" />
            ) : (
              <div className="sunset-photo-placeholder">
                <Building2 aria-hidden="true" />
                <span className="invitation-gold-lettering">Venue photo pending</span>
              </div>
            )}
          </div>
          <figcaption className="sunset-venue-card-content" data-invitation-reveal="">
            <h3 lang="km" className="khmer-heading sunset-gold-heading invitation-gold-lettering">{nameKm}</h3>
            <p lang="en" className="en-heading sunset-venue-name invitation-gold-lettering">{nameEn}</p>
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="sunset-button sunset-button-primary sunset-venue-view">
              <MapPin aria-hidden="true" />
              <span className="invitation-gold-lettering">View Location</span>
            </a>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
