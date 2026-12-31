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
    await ensureAdmin(sql)
  })().catch((error) => {
    globalThis.weddingSetup = undefined
    throw error
  })
  await globalThis.weddingSetup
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
