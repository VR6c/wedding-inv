import {
  getDemoPublicInvitationPayload,
  loadDemoState,
  recordDemoInvitationEvent,
  saveDemoState,
  submitDemoGuestRsvp,
} from './demoStore'
import { apiRequest, isApiConfigured } from './backend'
import { compressImageFile, validateUploadFile } from './imageCompression'
import { createGuestWish } from './guestWishes'
import { generateInvitationToken } from './utils'
import type {
  GiftSettings,
  GuestType,
  GuestWish,
  GuestWithInvitation,
  InvitationActivity,
  PublicInvitationPayload,
  RsvpStatus,
  WeddingMediaItem,
  WeddingProgramItem,
  WeddingSettings,
  WeddingVenue,
} from '../types/wedding'

export interface AdminSnapshot {
  settings: WeddingSettings
  programs: WeddingProgramItem[]
  gallery: WeddingMediaItem[]
  venue: WeddingVenue
  gift: GiftSettings
  guests: GuestWithInvitation[]
  activity: InvitationActivity[]
}

export async function fetchInvitationByToken(token: string): Promise<PublicInvitationPayload> {
  if (!isApiConfigured) return getDemoPublicInvitationPayload(token)
  return apiRequest<PublicInvitationPayload>('invitation', {}, { token: token.trim() })
}

export async function trackInvitationEvent(
  token: string,
  eventType: InvitationActivity['eventType']
): Promise<void> {
  if (!token) return
  if (!isApiConfigured) return recordDemoInvitationEvent(token, eventType)
  await apiRequest<void>('invitation-event', {
    method: 'POST',
    body: JSON.stringify({ token: token.trim(), eventType }),
  })
}

export async function saveGuestWish(token: string, message: string | null): Promise<GuestWish | null> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    const guest = state.guests.find((g) => g.invitation?.token.toLowerCase() === token.trim().toLowerCase())
    if (!guest?.invitation?.isActive) throw new Error('Invalid or inactive invitation.')
    const isNew = !guest.invitation.wish
    if (message === null) delete guest.invitation.wish
    else guest.invitation.wish = createGuestWish(guest.nameKm || guest.nameEn, message)
    saveDemoContent(state)
    if (import.meta.env.DEV && isNew && guest.invitation.wish) {
      void fetch('/__demo/guest-wish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(guest.invitation.wish),
        keepalive: true,
      }).catch(() => console.warn('Local wedding wish alert unavailable.'))
    }
    return guest.invitation.wish ?? null
  }
  const result = await apiRequest<{ wish: GuestWish | null }>('guest-wish', {
    method: message === null ? 'DELETE' : 'POST',
    body: JSON.stringify({ token, message }),
  })
  return result.wish
}

export async function submitGuestRsvp(
  token: string,
  status: RsvpStatus,
  guestsCount: number,
  note: string
): Promise<void> {
  if (!isApiConfigured) return submitDemoGuestRsvp(token, status, guestsCount, note)
  await apiRequest<void>('rsvp', {
    method: 'POST',
    body: JSON.stringify({ token: token.trim(), status, guestsCount, note }),
  })
}

export async function signInAdmin(email: string, password: string): Promise<void> {
  if (!isApiConfigured) {
    if (!email.trim() || !password.trim()) throw new Error('Please enter email and password.')
    sessionStorage.setItem('khmer_wedding_demo_admin', email.trim())
    return
  }
  await apiRequest<void>('admin-login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password }),
  })
}

export async function signOutAdmin(): Promise<void> {
  if (!isApiConfigured) {
    sessionStorage.removeItem('khmer_wedding_demo_admin')
    return
  }
  await apiRequest<void>('admin-logout', { method: 'POST' })
}

export async function getAdminSession(): Promise<{ authenticated: boolean; email: string | null }> {
  if (!isApiConfigured) {
    const email = sessionStorage.getItem('khmer_wedding_demo_admin')
    return { authenticated: Boolean(email), email }
  }
  return apiRequest('admin-session')
}

export interface AdminUser {
  id: string
  email: string
  createdAt: string
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  if (!isApiConfigured) {
    const email = sessionStorage.getItem('khmer_wedding_demo_admin') || 'demo@example.com'
    return [{ id: 'demo', email, createdAt: new Date().toISOString() }]
  }
  return apiRequest<AdminUser[]>('admin-users')
}

export async function createAdminUser(email: string, password: string): Promise<void> {
  if (!isApiConfigured) throw new Error('Admin accounts require the API backend.')
  await apiRequest<void>('admin-user', { method: 'POST', body: JSON.stringify({ email, password }) })
}

export async function changeAdminPassword(currentPassword: string, newPassword: string): Promise<void> {
  if (!isApiConfigured) throw new Error('Changing passwords requires the API backend.')
  await apiRequest<void>('admin-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  })
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshot> {
  if (!isApiConfigured) return loadDemoState()
  return apiRequest<AdminSnapshot>('admin-snapshot')
}

export async function upsertGuestWithInvitation(input: {
  id?: string
  nameKm: string
  nameEn: string
  guestType: GuestType
  phone: string
  notes: string
  expectedPartySize: number
  isActive?: boolean
}): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    const now = new Date().toISOString()
    if (input.id) {
      const index = state.guests.findIndex((guest) => guest.id === input.id)
      if (index !== -1) {
        const previous = state.guests[index]
        state.guests[index] = {
          ...previous,
          nameKm: input.nameKm,
          nameEn: input.nameEn,
          guestType: input.guestType,
          phone: input.phone,
          notes: input.notes,
          expectedPartySize: input.expectedPartySize,
          updatedAt: now,
          invitation: previous.invitation
            ? { ...previous.invitation, isActive: input.isActive ?? previous.invitation.isActive }
            : null,
        }
      }
    } else {
      const guestId = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      state.guests.unshift({
        id: guestId,
        nameKm: input.nameKm,
        nameEn: input.nameEn,
        guestType: input.guestType,
        phone: input.phone,
        notes: input.notes,
        expectedPartySize: input.expectedPartySize,
        createdAt: now,
        invitation: {
          id: `inv-${Date.now()}`,
          guestId,
          token: generateInvitationToken(12),
          isActive: input.isActive ?? true,
          openedAt: null,
          openCount: 0,
          rsvpStatus: 'pending',
          rsvpGuestsCount: null,
          rsvpNote: null,
          rsvpAt: null,
          createdAt: now,
        },
      })
    }
    saveDemoState(state)
    return
  }
  await apiRequest<void>('admin-guest', { method: 'POST', body: JSON.stringify(input) })
}

export async function bulkImportGuests(
  rows: Array<{
    nameKm: string
    nameEn: string
    guestType: GuestType
    phone: string
    notes: string
    expectedPartySize: number
  }>
): Promise<number> {
  if (rows.length === 0) return 0
  if (!isApiConfigured) {
    for (const row of rows) await upsertGuestWithInvitation(row)
    return rows.length
  }
  const result = await apiRequest<{ count: number }>('admin-guests-import', {
    method: 'POST',
    body: JSON.stringify({ rows }),
  })
  return result.count
}

export async function toggleInvitationStatus(invitationId: string, isActive: boolean): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    const guest = state.guests.find((item) => item.invitation?.id === invitationId)
    if (guest?.invitation) guest.invitation.isActive = isActive
    saveDemoState(state)
    return
  }
  await apiRequest<void>('admin-invitation-status', {
    method: 'POST',
    body: JSON.stringify({ invitationId, isActive }),
  })
}

export async function regenerateInvitationToken(invitationId: string): Promise<string> {
  if (!isApiConfigured) {
    const token = generateInvitationToken(12)
    const state = loadDemoState()
    const guest = state.guests.find((item) => item.invitation?.id === invitationId)
    if (guest?.invitation) guest.invitation.token = token
    saveDemoState(state)
    return token
  }
  const result = await apiRequest<{ token: string }>('admin-invitation-regenerate', {
    method: 'POST',
    body: JSON.stringify({ invitationId }),
  })
  return result.token
}

export async function updateInvitationSlug(invitationId: string, slug: string): Promise<string> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    const guest = state.guests.find((item) => item.invitation?.id === invitationId)
    if (guest?.invitation) guest.invitation.slug = slug.trim()
    saveDemoState(state)
    return slug.trim()
  }
  const result = await apiRequest<{ slug: string }>('admin-invitation-slug', {
    method: 'POST',
    body: JSON.stringify({ invitationId, slug }),
  })
  return result.slug
}

export async function deleteGuest(guestId: string): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    state.guests = state.guests.filter((guest) => guest.id !== guestId)
    saveDemoState(state)
    return
  }
  await apiRequest<void>('admin-guest-delete', {
    method: 'POST',
    body: JSON.stringify({ guestId }),
  })
}

async function save(operation: string, value: unknown): Promise<void> {
  await apiRequest<void>(operation, { method: 'POST', body: JSON.stringify(value) })
}

function saveDemoContent(state: ReturnType<typeof loadDemoState>) {
  if (!saveDemoState(state)) {
    throw new Error('Could not save to browser storage. Try smaller photos or free up space and try again.')
  }
}

export async function saveWeddingSettings(settings: WeddingSettings): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    state.settings = { ...settings, updatedAt: new Date().toISOString() }
    saveDemoContent(state)
    return
  }
  await save('admin-settings', { settings })
}

export async function saveWeddingPrograms(programs: WeddingProgramItem[]): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    state.programs = programs
    saveDemoContent(state)
    return
  }
  await save('admin-programs', { programs })
}

export async function saveWeddingVenue(venue: WeddingVenue): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    state.venue = { ...venue, updatedAt: new Date().toISOString() }
    saveDemoContent(state)
    return
  }
  await save('admin-venue', { venue })
}

export async function saveGiftSettings(gift: GiftSettings): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    state.gift = { ...gift, updatedAt: new Date().toISOString() }
    saveDemoState(state)
    return
  }
  await save('admin-gift', { gift })
}

export async function uploadWeddingMediaFile(
  file: File,
  kind: 'image' | 'video' | 'audio',
  folder: string
): Promise<{ url: string; storagePath: string; width?: number; height?: number }> {
  const validation = validateUploadFile(file, kind)
  if (!validation.valid) throw new Error(validation.error)

  let uploadFile = file
  let width: number | undefined
  let height: number | undefined
  if (kind === 'image') {
    const compressed = await compressImageFile(file, isApiConfigured ? 1800 : 1400, 0.82)
    uploadFile = new File([compressed.blob], `${file.name.replace(/\.[^.]+$/, '')}.${compressed.extension}`, {
      type: compressed.blob.type,
    })
    width = compressed.width
    height = compressed.height
  }

  const direct = isApiConfigured && kind !== 'image'
  if (isApiConfigured && !direct && uploadFile.size > 4 * 1024 * 1024) {
    throw new Error('Media uploads must be 4 MB or smaller on the current Vercel setup.')
  }

  if (!isApiConfigured) {
    if (kind === 'image') {
      const url = await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.readAsDataURL(uploadFile)
      })
      return { url, storagePath: `demo/${folder}/${uploadFile.name}`, width, height }
    }
    return { url: URL.createObjectURL(file), storagePath: `demo/${folder}/${file.name}` }
  }

  if (direct) {
    const contentType = file.type || (kind === 'audio' ? 'audio/mpeg' : 'video/mp4')
    const presigned = await apiRequest<{ uploadUrl: string; url: string; storagePath: string }>('admin-media-presign', {
      method: 'POST',
      body: JSON.stringify({ kind, folder, fileName: file.name, contentType, size: file.size }),
    })
    const response = await fetch(presigned.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
    })
    if (!response.ok) throw new Error(`Upload to storage failed (${response.status}).`)
    return { url: presigned.url, storagePath: presigned.storagePath }
  }

  const form = new FormData()
  form.append('file', uploadFile)
  form.append('kind', kind)
  form.append('folder', folder)
  const result = await apiRequest<{ url: string; storagePath: string }>('admin-media-upload', {
    method: 'POST',
    body: form,
  })
  return { ...result, width, height }
}

export async function addGalleryPhoto(
  item: Omit<WeddingMediaItem, 'id' | 'createdAt'>
): Promise<WeddingMediaItem> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    const created = { ...item, id: `gal-${Date.now()}`, createdAt: new Date().toISOString() }
    state.gallery.push(created)
    saveDemoContent(state)
    return created
  }
  return apiRequest<WeddingMediaItem>('admin-gallery-add', {
    method: 'POST',
    body: JSON.stringify({ item }),
  })
}

export async function saveGalleryOrder(items: WeddingMediaItem[]): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    state.gallery = items.map((item, index) => ({ ...item, sortOrder: index + 1 }))
    saveDemoState(state)
    return
  }
  await save('admin-gallery-order', { items })
}

export async function deleteGalleryPhoto(item: WeddingMediaItem): Promise<void> {
  if (!isApiConfigured) {
    const state = loadDemoState()
    state.gallery = state.gallery.filter((photo) => photo.id !== item.id)
    saveDemoState(state)
    return
  }
  await apiRequest<void>('admin-gallery-delete', {
    method: 'POST',
    body: JSON.stringify({ id: item.id }),
  })
}
