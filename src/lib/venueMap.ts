import type { WeddingVenue } from '../types/wedding'

function readLink(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url : null
  } catch {
    return null
  }
}

function mapDestination(url: URL | null) {
  if (!url) return ''
  const params = url.searchParams
  const query = params.get('destination') || params.get('query') || params.get('q')
  if (query) return query

  // Google place links can have both a pin and a different camera center.
  const pin = url.pathname.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
  if (pin) return `${pin[1]},${pin[2]}`
  const place = url.pathname.match(/\/maps\/(?:place|search)\/([^/]+)/)
  if (place) return new URLSearchParams(`q=${place[1]}`).get('q') || ''
  return url.pathname.match(/@(-?[\d.]+,-?[\d.]+)/)?.[1] || ''
}

export function getVenueMap(venue: WeddingVenue) {
  const share = readLink(venue.googleMapsUrl)
  const directions = readLink(venue.directionsUrl)
  const embed = readLink(venue.googleMapsEmbedUrl)
  const customEmbed = embed?.protocol === 'https:' &&
    ['www.google.com', 'maps.google.com', 'google.com'].includes(embed.hostname) &&
    (embed.pathname === '/maps/embed' || (embed.pathname === '/maps' && embed.searchParams.get('output') === 'embed'))
    ? embed.href : ''
  const coordinates = Number.isFinite(venue.latitude) && Number.isFinite(venue.longitude)
    ? `${venue.latitude},${venue.longitude}` : ''
  const pin = coordinates || mapDestination(share) || mapDestination(directions)
  const location = [venue.nameEn || venue.nameKm, venue.addressEn || venue.addressKm].filter(Boolean).join(', ')
  const query = encodeURIComponent(pin || location)
  const search = `https://www.google.com/maps/search/?api=1&query=${query}`

  return {
    preview: customEmbed || (query && `https://www.google.com/maps?q=${query}&z=16&output=embed`),
    href: share?.href || directions?.href || (query && search),
    needsPin: Boolean((share || directions) && !pin && !customEmbed),
  }
}
