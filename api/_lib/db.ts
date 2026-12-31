import { randomUUID } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import { hashPassword } from './auth.js'
import { env } from './env.js'

export type JsonRecord = Record<string, unknown>
export type Row = Record<string, any>
export type Sql = {
  query(text: string, params?: unknown[]): Promise<Row[]>
  transaction(build: (txn: { query(text: string, params?: unknown[]): unknown }) => unknown[]): Promise<unknown>
}

declare global {
  var weddingSql: Sql | undefined
  var weddingSetup: Promise<void> | undefined
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wedding_singletons (key text PRIMARY KEY, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS wedding_programs (id text PRIMARY KEY, sort_order int NOT NULL, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS wedding_media (id text PRIMARY KEY, media_type text NOT NULL, sort_order int NOT NULL DEFAULT 0, created_at text, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS wedding_guests (
    id text PRIMARY KEY, name_km text NOT NULL DEFAULT '', name_en text NOT NULL DEFAULT '',
    guest_type text NOT NULL DEFAULT 'individual', phone text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '',
    expected_party_size int NOT NULL DEFAULT 1, created_at text NOT NULL, updated_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS wedding_invitations (
    id text PRIMARY KEY, guest_id text NOT NULL UNIQUE, token text NOT NULL, token_upper text NOT NULL UNIQUE,
    is_active boolean NOT NULL DEFAULT true, opened_at text, open_count int NOT NULL DEFAULT 0,
    rsvp_status text NOT NULL DEFAULT 'pending', rsvp_guests_count int, rsvp_note text, rsvp_at text, created_at text NOT NULL)`,
  `ALTER TABLE wedding_invitations ADD COLUMN IF NOT EXISTS wish jsonb`,
  `ALTER TABLE wedding_invitations ADD COLUMN IF NOT EXISTS slug text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wedding_invitations_slug_idx ON wedding_invitations (lower(slug))`,
  `CREATE TABLE IF NOT EXISTS wedding_activity (
    id text PRIMARY KEY, invitation_id text, guest_name_km text, guest_name_en text,
    event_type text NOT NULL, user_agent text, created_at text NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS wedding_activity_created_idx ON wedding_activity (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS wedding_admins (
    id text PRIMARY KEY, email text NOT NULL, email_lower text NOT NULL UNIQUE,
    password_hash text NOT NULL, role text NOT NULL DEFAULT 'admin', created_at text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS wedding_uploads (
    id text PRIMARY KEY, folder text, kind text, content_type text NOT NULL, data bytea NOT NULL, created_at text NOT NULL)`,
]

export async function database(): Promise<Sql> {
  globalThis.weddingSql ??= neon(env('DATABASE_URL')) as unknown as Sql
  await ensureDatabase(globalThis.weddingSql)
  return globalThis.weddingSql
}

async function ensureDatabase(sql: Sql): Promise<void> {
  globalThis.weddingSetup ??= (async () => {
    for (const statement of SCHEMA) await sql.query(statement)
    await backfillSlugs(sql)
    await ensureAdmin(sql)
  })().catch((error) => {
    globalThis.weddingSetup = undefined
    throw error
  })
  await globalThis.weddingSetup
}

/** Gives invitations created before slugs existed a name-based slug. */
async function backfillSlugs(sql: Sql): Promise<void> {
  const rows = await sql.query(
    `SELECT i.id, g.name_en, g.name_km FROM wedding_invitations i JOIN wedding_guests g ON g.id = i.guest_id
     WHERE i.slug IS NULL ORDER BY i.created_at`
  )
  for (const row of rows) {
    await sql.query(`UPDATE wedding_invitations SET slug = $2 WHERE id = $1`, [
      row.id,
      await uniqueSlug(sql, row.name_en, row.name_km),
    ])
  }
}

/** URL-safe slug from a guest's name; keeps Khmer letters, spaces become hyphens. */
export function slugify(nameEn: string, nameKm: string): string {
  const slug = (nameEn.trim() || nameKm.trim())
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return slug.slice(0, 60).replace(/-+$/, '') || 'guest'
}

/** Slug for a guest name, suffixed with -2, -3, ... until no invitation (or `taken` entry) uses it. */
export async function uniqueSlug(sql: Sql, nameEn: string, nameKm: string, taken = new Set<string>()): Promise<string> {
  const base = slugify(nameEn, nameKm)
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`
    if (taken.has(candidate)) continue
    const rows = await sql.query(`SELECT 1 FROM wedding_invitations WHERE lower(slug) = $1`, [candidate])
    if (!rows.length) {
      taken.add(candidate)
      return candidate
    }
  }
}

async function ensureAdmin(sql: Sql): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD
  if (!adminEmail || !adminPassword) return
  if (adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.')

  const existing = await sql.query(`SELECT id FROM wedding_admins WHERE email_lower = $1`, [adminEmail])
  if (existing.length) return
  await sql.query(
    `INSERT INTO wedding_admins (id, email, email_lower, password_hash, role, created_at)
     VALUES ($1, $2, $3, $4, 'admin', $5) ON CONFLICT (email_lower) DO NOTHING`,
    [randomUUID(), process.env.ADMIN_EMAIL!.trim(), adminEmail, hashPassword(adminPassword), new Date().toISOString()]
  )
}

export async function singleton(sql: Sql, key: string): Promise<JsonRecord> {
  const rows = await sql.query(`SELECT data FROM wedding_singletons WHERE key = $1`, [key])
  return (rows[0]?.data as JsonRecord) ?? {}
}

export function saveSingleton(sql: Sql, key: string, value: unknown) {
  return sql.query(
    `INSERT INTO wedding_singletons (key, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`,
    [key, JSON.stringify({ ...(value as JsonRecord), updatedAt: new Date().toISOString() })]
  )
}
