import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { env } from './env.js'
import { HttpError } from './http.js'

export const SESSION_COOKIE = 'wedding_admin_session'
export const SESSION_SECONDS = 60 * 60 * 12

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64)
  return `scrypt:${salt.toString('base64url')}:${derived.toString('base64url')}`
}

export function passwordMatches(password: string, stored: string): boolean {
  const [algorithm, saltText, hashText] = stored.split(':')
  if (algorithm !== 'scrypt' || !saltText || !hashText) return false
  const expected = Buffer.from(hashText, 'base64url')
  const actual = scryptSync(password, Buffer.from(saltText, 'base64url'), expected.length)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

function signature(value: string): string {
  const secret = env('SESSION_SECRET')
  if (secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters.')
  return createHmac('sha256', secret).update(value).digest('base64url')
}

export function createSession(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })
  ).toString('base64url')
  return `${payload}.${signature(payload)}`
}

export function sessionCookie(email: string): string {
  const secure = process.env.VERCEL ? '; Secure' : ''
  return `${SESSION_COOKIE}=${encodeURIComponent(createSession(email))}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secure}`
}

export const CLEARED_SESSION_COOKIE = `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`

function readCookies(request: Request): Record<string, string> {
  const result: Record<string, string> = {}
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const separator = part.indexOf('=')
    if (separator > 0) result[part.slice(0, separator).trim()] = decodeURIComponent(part.slice(separator + 1))
  }
  return result
}

export function readSession(request: Request): { email: string } | null {
  try {
    const token = readCookies(request)[SESSION_COOKIE]
    if (!token) return null
    const [payload, providedSignature] = token.split('.')
    if (!payload || !providedSignature) return null
    const expected = Buffer.from(signature(payload))
    const provided = Buffer.from(providedSignature)
    if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string
      exp?: number
    }
    if (!parsed.email || !parsed.exp || parsed.exp <= Math.floor(Date.now() / 1000)) return null
    return { email: parsed.email }
  } catch {
    return null
  }
}

export function requireAdmin(request: Request): { email: string } {
  const session = readSession(request)
  if (!session) throw new HttpError('Administrator sign-in required.', 401)
  return session
}
