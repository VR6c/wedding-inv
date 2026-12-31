import type { GuestWish } from '../../src/types/wedding.js'
import { HttpError } from './http.js'

const MAX_WISH_LENGTH = 300

// Mirrors src/lib/guestWishes.ts; the Vercel Function must not import runtime code from src/.
export function createGuestWish(author: string, input: unknown): GuestWish {
  const message = typeof input === 'string' ? input.trim() : ''
  if (!message || message.length > MAX_WISH_LENGTH) throw new HttpError('Invalid guest wish.', 400)
  return { author, message, updatedAt: new Date().toISOString() }
}
