import {
  DEFAULT_DEMO_ACTIVITY,
  DEFAULT_DEMO_GUESTS,
  DEFAULT_GALLERY_MEDIA,
  DEFAULT_GIFT_SETTINGS,
  DEFAULT_PROGRAMS,
  DEFAULT_VENUE,
  DEFAULT_WEDDING_SETTINGS,
} from '../data/defaultWeddingData'
import type {
  GiftSettings,
  GuestWithInvitation,
  InvitationActivity,
  PublicInvitationPayload,
  RsvpStatus,
  WeddingMediaItem,
  WeddingProgramItem,
  WeddingSettings,
  WeddingVenue,
} from '../types/wedding'

const STORAGE_KEY = 'khmer_royal_wedding_demo_v1'

export interface DemoDatabaseState {
  settings: WeddingSettings
  programs: WeddingProgramItem[]
  gallery: WeddingMediaItem[]
  venue: WeddingVenue
  gift: GiftSettings
  guests: GuestWithInvitation[]
  activity: InvitationActivity[]
}

function getInitialState(): DemoDatabaseState {
  return {
    settings: DEFAULT_WEDDING_SETTINGS,
    programs: DEFAULT_PROGRAMS,
    gallery: DEFAULT_GALLERY_MEDIA,
    venue: DEFAULT_VENUE,
    gift: DEFAULT_GIFT_SETTINGS,
    guests: DEFAULT_DEMO_GUESTS,
    activity: DEFAULT_DEMO_ACTIVITY,
  }
}

function refreshDemoWeddingDefaults(settings: WeddingSettings): WeddingSettings {
  const defaults = DEFAULT_WEDDING_SETTINGS
  const updated = { ...settings }

  if (settings.groomNameEn === 'Sok Vibol (Placeholder)') {
    updated.groomNameEn = defaults.groomNameEn
    if (settings.groomNameKm.includes('គំរូ')) updated.groomNameKm = defaults.groomNameKm
  }
  if (settings.brideNameEn === 'Chan Sovannary (Placeholder)') {
    updated.brideNameEn = defaults.brideNameEn
    if (settings.brideNameKm.includes('គំរូ')) updated.brideNameKm = defaults.brideNameKm
  }
  if (settings.brideNameKm === 'ឡៅ ស្រីម៉ី') updated.brideNameKm = defaults.brideNameKm

  if (settings.weddingDateDisplayKm === '១២ ធ្នូ ២០២៦') {
    updated.weddingDateDisplayKm = defaults.weddingDateDisplayKm
  }
  if (settings.weddingDateDisplayEn === 'Saturday, December 12, 2026') {
    updated.weddingDateDisplayEn = defaults.weddingDateDisplayEn
  }
  if (settings.eventDatetime === '2026-12-12T07:00:00+07:00') {
    updated.eventDatetime = defaults.eventDatetime
  }

  return updated
}

export function loadDemoState(): DemoDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const initial = getInitialState()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
      return initial
    }
    const parsed = JSON.parse(raw) as Partial<DemoDatabaseState>
    const initial = getInitialState()
    return {
      settings: refreshDemoWeddingDefaults({ ...initial.settings, ...parsed.settings }),
      programs: parsed.programs ?? initial.programs,
      gallery: parsed.gallery ?? initial.gallery,
      venue: { ...initial.venue, ...parsed.venue },
      gift: { ...initial.gift, ...parsed.gift },
      guests: parsed.guests ?? initial.guests,
      activity: parsed.activity ?? initial.activity,
    }
  } catch {
    return getInitialState()
  }
}

export function saveDemoState(state: DemoDatabaseState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function resetDemoState(): DemoDatabaseState {
  const initial = getInitialState()
  saveDemoState(initial)
  return initial
}

export function getDemoPublicInvitationPayload(token: string): PublicInvitationPayload {
  const state = loadDemoState()
  const normalized = token.trim()
  const matchedGuest = state.guests.find(
    (g) => g.invitation?.token.toLowerCase() === normalized.toLowerCase()
  )

  const base = {
    settings: state.settings,
    programs: state.programs
      .filter((p) => p.isVisible)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    gallery: [...state.gallery].sort((a, b) => a.sortOrder - b.sortOrder),
    venue: state.venue,
    gift: state.gift,
  }

  if (!matchedGuest || !matchedGuest.invitation) {
    return { status: 'not_found', ...base }
  }

  if (!matchedGuest.invitation.isActive) {
    return { status: 'disabled', ...base }
  }

  return {
    status: 'valid',
    otherWishes: state.guests.flatMap(({ invitation }) =>
      invitation?.isActive && invitation !== matchedGuest.invitation && invitation.wish
        ? [invitation.wish] : []
    ).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    guest: {
      nameKm: matchedGuest.nameKm,
      nameEn: matchedGuest.nameEn,
      guestType: matchedGuest.guestType,
      expectedPartySize: matchedGuest.expectedPartySize,
    },
    invitation: {
      token: matchedGuest.invitation.token,
      wish: matchedGuest.invitation.wish,
      openedAt: matchedGuest.invitation.openedAt,
      rsvpStatus: matchedGuest.invitation.rsvpStatus,
      rsvpGuestsCount: matchedGuest.invitation.rsvpGuestsCount,
      rsvpNote: matchedGuest.invitation.rsvpNote,
    },
    ...base,
  }
}

export function recordDemoInvitationEvent(
  token: string,
  eventType: InvitationActivity['eventType']
): void {
  const state = loadDemoState()
  const now = new Date().toISOString()
  const idx = state.guests.findIndex(
    (g) => g.invitation?.token.toLowerCase() === token.trim().toLowerCase()
  )
  if (idx === -1 || !state.guests[idx].invitation) return

  const guest = state.guests[idx]
  const inv = guest.invitation!

  if (eventType === 'opened') {
    inv.openCount += 1
    if (!inv.openedAt) {
      inv.openedAt = now
    }
  }

  state.activity.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    invitationId: inv.id,
    guestNameKm: guest.nameKm,
    guestNameEn: guest.nameEn,
    eventType,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    createdAt: now,
  })

  state.activity = state.activity.slice(0, 100)
  saveDemoState(state)
}

export function submitDemoGuestRsvp(
  token: string,
  status: RsvpStatus,
  guestsCount: number,
  note: string
): void {
  const state = loadDemoState()
  const now = new Date().toISOString()
  const idx = state.guests.findIndex(
    (g) => g.invitation?.token.toLowerCase() === token.trim().toLowerCase()
  )
  if (idx === -1 || !state.guests[idx].invitation) return

  const guest = state.guests[idx]
  const inv = guest.invitation!
  inv.rsvpStatus = status
  inv.rsvpGuestsCount = guestsCount
  inv.rsvpNote = note
  inv.rsvpAt = now

  state.activity.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    invitationId: inv.id,
    guestNameKm: guest.nameKm,
    guestNameEn: guest.nameEn,
    eventType: 'rsvp_updated',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    createdAt: now,
  })

  saveDemoState(state)
}
