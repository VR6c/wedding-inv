import type { GuestType } from '../types/wedding'

/** Generates a cryptographically random, non-guessable URL-safe invitation token. */
export function generateInvitationToken(length = 12): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz'
  const bytes = new Uint8Array(length)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  let token = ''
  for (let i = 0; i < length; i++) {
    token += alphabet[bytes[i] % alphabet.length]
  }
  return token
}

/** `key` is the invitation's slug (guest name), falling back to its token. */
export function getInvitePath(key: string): string {
  return `/invite/${encodeURIComponent(key)}`
}

export function getInviteUrl(key: string): string {
  if (typeof window === 'undefined') return getInvitePath(key)
  return `${window.location.origin}${getInvitePath(key)}`
}

export function buildTelegramShareUrl(token: string, guestNameKm: string): string {
  const url = getInviteUrl(token)
  const text = `សូមគោរពអញ្ជើញ ${guestNameKm} ចូលរួមក្នុងពិធីសិរីមង្គលអាពាហ៍ពិពាហ៍របស់យើងខ្ញុំ។`
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
}

export function buildWhatsAppShareUrl(token: string, guestNameKm: string): string {
  const url = getInviteUrl(token)
  const text = `សូមគោរពអញ្ជើញ ${guestNameKm} ចូលរួមក្នុងពិធីសិរីមង្គលអាពាហ៍ពិពាហ៍របស់យើងខ្ញុំ៖ ${url}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

export function getGuestTypeLabel(type: GuestType): { km: string; en: string } {
  switch (type) {
    case 'couple':
      return { km: 'គូស្វាមីភរិយា', en: 'Couple' }
    case 'family':
      return { km: 'ក្រុមគ្រួសារ', en: 'Family' }
    case 'company':
      return { km: 'ស្ថាប័ន / ក្រុមហ៊ុន', en: 'Company' }
    default:
      return { km: 'ភ្ញៀវកិត្តិយស', en: 'Individual' }
  }
}

export function toKhmerNumerals(input: number | string): string {
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩']
  return String(input).replace(/\d/g, (digit) => khmerDigits[Number(digit)] ?? digit)
}

export function formatRelativeTime(isoDate: string | null): string {
  if (!isoDate) return '—'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Phnom_Penh',
  }).format(date)
}
