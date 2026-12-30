export type GuestType = 'individual' | 'couple' | 'family' | 'company'
export type RsvpStatus = 'pending' | 'attending' | 'declined'
export type MediaType = 'gallery' | 'profile' | 'video' | 'venue' | 'music' | 'khqr'
export type InvitationLookupState = 'loading' | 'valid' | 'disabled' | 'not_found' | 'no_token' | 'error'

export interface WeddingSettings {
  id: number
  groomNameKm: string
  groomNameEn: string
  brideNameKm: string
  brideNameEn: string
  groomFatherName?: string
  groomMotherName?: string
  brideFatherName?: string
  brideMotherName?: string
  weddingDateDisplayKm: string
  weddingDateDisplayEn: string
  eventDatetime: string // ISO string with +07:00
  invitationMessageKm: string
  invitationMessageEn: string
  thankYouMessageKm: string
  blessingMessageKm: string
  groomPhotoUrl: string
  bridePhotoUrl: string
  coupleCoverPhotoUrl: string
  musicUrl: string
  musicTitle: string
  musicEnabled: boolean
  giftSectionEnabled: boolean
  particlesEnabled: boolean
  siteTitle: string
  updatedAt?: string
}

export interface GuestRecord {
  id: string
  nameKm: string
  nameEn: string
  guestType: GuestType
  phone: string
  notes: string
  expectedPartySize: number
  createdAt: string
  updatedAt?: string
}

export interface GuestWish {
  author: string
  message: string
  updatedAt: string
}

export interface InvitationRecord {
  id: string
  guestId: string
  token: string
  isActive: boolean
  openedAt: string | null
  openCount: number
  rsvpStatus: RsvpStatus
  rsvpGuestsCount: number | null
  rsvpNote: string | null
  rsvpAt: string | null
  wish?: GuestWish
  createdAt: string
}

export interface GuestWithInvitation extends GuestRecord {
  invitation: InvitationRecord | null
}

export interface InvitationActivity {
  id: string
  invitationId: string
  guestNameKm?: string
  guestNameEn?: string
  eventType: 'opened' | 'video_completed' | 'video_skipped' | 'rsvp_updated'
  userAgent: string | null
  createdAt: string
}

export interface WeddingMediaItem {
  id: string
  mediaType: MediaType
  url: string
  storagePath: string | null
  title: string
  caption: string
  sortOrder: number
  width?: number | null
  height?: number | null
  createdAt: string
}

export interface WeddingProgramItem {
  id: string
  titleKm: string
  timeKm: string
  dateKm: string
  iconKey:
    | 'krongPali' | 'chanting' | 'betel' | 'banquet' | 'guests' | 'breakfast'
    | 'rings' | 'blessings' | 'ritual' | 'lunch' | 'dancing' | 'cake'
  sortOrder: number
  isVisible: boolean
}

export interface WeddingVenue {
  id: number
  nameKm: string
  nameEn: string
  hallName: string
  addressKm: string
  addressEn: string
  latitude: number | null
  longitude: number | null
  googleMapsEmbedUrl: string
  googleMapsUrl: string
  directionsUrl: string
  venuePhotoUrl: string
  updatedAt?: string
}

export interface GiftSettings {
  id: number
  isEnabled: boolean
  showPaymentDetails: boolean
  messageKm: string
  bankName: string
  accountHolderName: string
  accountNumber: string
  khqrImageUrl: string
  updatedAt?: string
}

export interface PublicInvitationPayload {
  status: 'valid' | 'disabled' | 'not_found'
  otherWishes?: GuestWish[]
  guest?: {
    nameKm: string
    nameEn: string
    guestType: GuestType
    expectedPartySize: number
  }
  invitation?: {
    token: string
    wish?: GuestWish
    openedAt: string | null
    rsvpStatus: RsvpStatus
    rsvpGuestsCount: number | null
    rsvpNote: string | null
  }
  settings: WeddingSettings
  programs: WeddingProgramItem[]
  gallery: WeddingMediaItem[]
  venue: WeddingVenue
  gift: GiftSettings
}
