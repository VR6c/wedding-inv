import type { GuestWish } from '../types/wedding'

export const MAX_WISH_LENGTH = 300

export function createGuestWish(author: string, input: unknown): GuestWish {
  const message = typeof input === 'string' ? input.trim() : ''
  if (!message || message.length > MAX_WISH_LENGTH) {
    throw Object.assign(new Error('Invalid guest wish.'), { status: 400 })
  }
  return { author, message, updatedAt: new Date().toISOString() }
}
