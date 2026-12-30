import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import { neon } from '@neondatabase/serverless'

const SESSION_COOKIE = 'wedding_admin_session'
const SESSION_SECONDS = 60 * 60 * 12
const allowedEvents = new Set(['opened', 'video_completed', 'video_skipped', 'rsvp_updated'])
const allowedRsvp = new Set(['pending', 'attending', 'declined'])

type JsonRecord = Record<string, unknown>
type Row = Record<string, any>
type Sql = {
  query(text: string, params?: unknown[]): Promise<Row[]>
  transaction(build: (txn: { query(text: string, params?: unknown[]): unknown }) => unknown[]): Promise<unknown>
}

declare global {
  var weddingSql: Sql | undefined
  var weddingSetup: Promise<void> | undefined
}

function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  })
}

function noContent(headers: HeadersInit = {}): Response {
  return new Response(null, { status: 204, headers })
}

function env(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} is not configured.`)
  return value
}

async function database(): Promise<Sql> {
  globalThis.weddingSql ??= neon(env('DATABASE_URL')) as unknown as Sql
  await ensureDatabase(globalThis.weddingSql)
  return globalThis.weddingSql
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

async function ensureDatabase(sql: Sql): Promise<void> {
  if (!globalThis.weddingSetup) {
    globalThis.weddingSetup = (async () => {
      for (const statement of SCHEMA) await sql.query(statement)

      const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
      const adminPassword = process.env.ADMIN_PASSWORD
      if (adminEmail && adminPassword) {
        if (adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.')
        const existing = await sql.query(`SELECT id FROM wedding_admins WHERE email_lower = $1`, [adminEmail])
        if (!existing.length) {
          await sql.query(
            `INSERT INTO wedding_admins (id, email, email_lower, password_hash, role, created_at)
             VALUES ($1, $2, $3, $4, 'admin', $5) ON CONFLICT (email_lower) DO NOTHING`,
            [randomUUID(), process.env.ADMIN_EMAIL!.trim(), adminEmail, hashPassword(adminPassword), new Date().toISOString()]
          )
        }
      }
    })().catch((error) => {
      globalThis.weddingSetup = undefined
      throw error
    })
  }
  await globalThis.weddingSetup
}

async function singleton(sql: Sql, key: string): Promise<JsonRecord> {
  const rows = await sql.query(`SELECT data FROM wedding_singletons WHERE key = $1`, [key])
  return (rows[0]?.data as JsonRecord) ?? {}
}

function saveSingleton(sql: Sql, key: string, value: unknown) {
  return sql.query(
    `INSERT INTO wedding_singletons (key, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`,
    [key, JSON.stringify({ ...(value as JsonRecord), updatedAt: new Date().toISOString() })]
  )
}

function guestJson(row: Row): JsonRecord {
  return {
    id: row.id, nameKm: row.name_km, nameEn: row.name_en, guestType: row.guest_type, phone: row.phone,
    notes: row.notes, expectedPartySize: row.expected_party_size, createdAt: row.created_at, updatedAt: row.updated_at,
  }
}

function invitationJson(row: Row): JsonRecord {
  return {
    id: row.id, guestId: row.guest_id, token: row.token, isActive: row.is_active, openedAt: row.opened_at,
    openCount: row.open_count, rsvpStatus: row.rsvp_status, rsvpGuestsCount: row.rsvp_guests_count,
    rsvpNote: row.rsvp_note, rsvpAt: row.rsvp_at, wish: row.wish ?? undefined, createdAt: row.created_at,
  }
}

function activityJson(row: Row): JsonRecord {
  return {
    id: row.id, invitationId: row.invitation_id, guestNameKm: row.guest_name_km, guestNameEn: row.guest_name_en,
    eventType: row.event_type, userAgent: row.user_agent, createdAt: row.created_at,
  }
}

function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64)
  return `scrypt:${salt.toString('base64url')}:${derived.toString('base64url')}`
}

function passwordMatches(password: string, stored: string): boolean {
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

function createSession(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })
  ).toString('base64url')
  return `${payload}.${signature(payload)}`
}

function readCookies(request: Request): Record<string, string> {
  const result: Record<string, string> = {}
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const separator = part.indexOf('=')
    if (separator > 0) result[part.slice(0, separator).trim()] = decodeURIComponent(part.slice(separator + 1))
  }
  return result
}

function readSession(request: Request): { email: string } | null {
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

function requireAdmin(request: Request): { email: string } {
  const session = readSession(request)
  if (!session) throw Object.assign(new Error('Administrator sign-in required.'), { status: 401 })
  return session
}

async function body(request: Request): Promise<JsonRecord> {
  try {
    return (await request.json()) as JsonRecord
  } catch {
    throw Object.assign(new Error('Invalid JSON request body.'), { status: 400 })
  }
}

function token(length = 12): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(length)
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}

async function publicPayload(sql: Sql, rawToken: string): Promise<JsonRecord> {
  const [settings, venue, gift, programs, gallery] = await Promise.all([
    singleton(sql, 'settings'),
    singleton(sql, 'venue'),
    singleton(sql, 'gift'),
    sql.query(`SELECT data FROM wedding_programs ORDER BY sort_order`),
    sql.query(`SELECT data FROM wedding_media WHERE media_type = 'gallery' ORDER BY sort_order`),
  ])
  const common = {
    settings,
    programs: programs.map((row) => row.data as JsonRecord).filter((item) => item.isVisible !== false),
    gallery: gallery.map((row) => row.data),
    venue,
    gift,
  }
  const rows = await sql.query(
    `SELECT i.*, g.name_km, g.name_en, g.guest_type, g.expected_party_size
     FROM wedding_invitations i JOIN wedding_guests g ON g.id = i.guest_id WHERE i.token_upper = $1`,
    [rawToken.trim().toUpperCase()]
  )
  const invitation = rows[0]
  if (!invitation) return { status: 'not_found', ...common }
  if (!invitation.is_active) return { status: 'disabled', ...common }
  const otherWishes = await sql.query(
    `SELECT wish FROM wedding_invitations WHERE id <> $1 AND is_active AND wish IS NOT NULL ORDER BY wish->>'updatedAt' DESC`,
    [invitation.id]
  )
  return {
    status: 'valid',
    otherWishes: otherWishes.map((item) => item.wish),
    guest: {
      nameKm: invitation.name_km,
      nameEn: invitation.name_en,
      guestType: invitation.guest_type,
      expectedPartySize: invitation.expected_party_size,
    },
    invitation: {
      token: invitation.token,
      wish: invitation.wish ?? undefined,
      openedAt: invitation.opened_at ?? null,
      rsvpStatus: invitation.rsvp_status,
      rsvpGuestsCount: invitation.rsvp_guests_count ?? null,
      rsvpNote: invitation.rsvp_note ?? null,
    },
    ...common,
  }
}

async function adminSnapshot(sql: Sql): Promise<JsonRecord> {
  const [settings, venue, gift, programs, gallery, guestRows, invitations, activity] = await Promise.all([
    singleton(sql, 'settings'),
    singleton(sql, 'venue'),
    singleton(sql, 'gift'),
    sql.query(`SELECT data FROM wedding_programs ORDER BY sort_order`),
    sql.query(`SELECT data FROM wedding_media WHERE media_type = 'gallery' ORDER BY sort_order`),
    sql.query(`SELECT * FROM wedding_guests ORDER BY created_at DESC`),
    sql.query(`SELECT * FROM wedding_invitations`),
    sql.query(`SELECT * FROM wedding_activity ORDER BY created_at DESC LIMIT 50`),
  ])
  const invitationByGuest = new Map(invitations.map((item) => [item.guest_id, invitationJson(item)]))
  return {
    settings,
    programs: programs.map((row) => row.data),
    gallery: gallery.map((row) => row.data),
    venue,
    gift,
    guests: guestRows.map((guest) => ({ ...guestJson(guest), invitation: invitationByGuest.get(guest.id) ?? null })),
    activity: activity.map(activityJson),
  }
}

async function serveMedia(sql: Sql, id: string): Promise<Response> {
  const rows = await sql.query(
    `SELECT content_type, encode(data, 'base64') AS data FROM wedding_uploads WHERE id = $1`,
    [id]
  )
  if (!rows[0]) return json({ error: 'Media not found.' }, 404)
  return new Response(Buffer.from(rows[0].data, 'base64'), {
    headers: {
      'Content-Type': String(rows[0].content_type || 'application/octet-stream'),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}

async function recordActivity(
  sql: Sql,
  invitation: Row,
  eventType: string,
  userAgent: string | null,
  now: string
): Promise<void> {
  await sql.query(
    `INSERT INTO wedding_activity (id, invitation_id, guest_name_km, guest_name_en, event_type, user_agent, created_at)
     VALUES ($1, $2, (SELECT name_km FROM wedding_guests WHERE id = $3), (SELECT name_en FROM wedding_guests WHERE id = $3), $4, $5, $6)`,
    [randomUUID(), invitation.id, invitation.guest_id, eventType, userAgent, now]
  )
}

const MAX_WISH_LENGTH = 300

function createGuestWish(author: string, input: unknown): JsonRecord {
  const message = typeof input === 'string' ? input.trim() : ''
  if (!message || message.length > MAX_WISH_LENGTH) {
    throw Object.assign(new Error('Invalid guest wish.'), { status: 400 })
  }
  return { author, message, updatedAt: new Date().toISOString() }
}

async function notifyGuestWish(wish: JsonRecord): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim()
  if (!token || !chatId) return

  // The wish is already stored. A failed alert must not cause a second submission.
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: `💌 សារជូនពរពីភ្ញៀវកិត្តិយស\n\nពី ៖ ${wish.author}\n\n${wish.message}`,
        link_preview_options: { is_disabled: true },
      }),
    })
    const result = await response.json() as { ok?: boolean }
    if (!response.ok || !result.ok) {
      console.warn('Telegram rejected the wedding wish alert. HTTP status', response.status)
    }
  } catch {
    // Fetch errors may include the bot token in the URL.
    console.warn('Telegram wedding wish alert could not be delivered.')
  }
}

async function activeInvitation(sql: Sql, rawToken: unknown): Promise<Row | undefined> {
  const rows = await sql.query(
    `SELECT * FROM wedding_invitations WHERE token_upper = $1 AND is_active`,
    [String(rawToken || '').trim().toUpperCase()]
  )
  return rows[0]
}

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const operation = url.searchParams.get('op') || ''
  const db = await database()

  if (operation === 'media' && request.method === 'GET') return serveMedia(db, url.searchParams.get('id') || '')
  if (operation === 'invitation' && request.method === 'GET') {
    return json(await publicPayload(db, url.searchParams.get('token') || ''))
  }
  if (operation === 'invitation-event' && request.method === 'POST') {
    const input = await body(request)
    const eventType = String(input.eventType || '')
    if (!allowedEvents.has(eventType)) return json({ error: 'Invalid invitation event.' }, 400)
    const invitation = await activeInvitation(db, input.token)
    if (!invitation) return noContent()
    const now = new Date().toISOString()
    if (eventType === 'opened') {
      await db.query(
        `UPDATE wedding_invitations SET open_count = open_count + 1, opened_at = COALESCE(opened_at, $2) WHERE id = $1`,
        [invitation.id, now]
      )
    }
    await recordActivity(db, invitation, eventType, request.headers.get('user-agent')?.slice(0, 300) || null, now)
    return noContent()
  }
  if (operation === 'guest-wish' && (request.method === 'POST' || request.method === 'DELETE')) {
    const input = await body(request)
    const invitation = await activeInvitation(db, input.token)
    if (!invitation) return json({ error: 'Invalid or inactive invitation.' }, 404)
    const guest = (await db.query(`SELECT name_km, name_en FROM wedding_guests WHERE id = $1`, [invitation.guest_id]))[0]
    if (!guest) return json({ error: 'Guest not found.' }, 404)

    const wish = request.method === 'DELETE' ? null : createGuestWish(guest.name_km || guest.name_en, input.message)
    const updated = await db.query(
      `UPDATE wedding_invitations SET wish = $2::jsonb WHERE id = $1 AND is_active RETURNING id`,
      [invitation.id, wish ? JSON.stringify(wish) : null]
    )
    if (!updated.length) return json({ error: 'Invitation no longer active.' }, 404)
    if (wish && !invitation.wish) await notifyGuestWish(wish)
    return json({ wish })
  }
  if (operation === 'rsvp' && request.method === 'POST') {
    const input = await body(request)
    const status = String(input.status || '')
    if (!allowedRsvp.has(status)) return json({ error: 'Invalid RSVP status.' }, 400)
    const invitation = await activeInvitation(db, input.token)
    if (!invitation) return json({ error: 'Invalid or inactive invitation token.' }, 404)
    const now = new Date().toISOString()
    await db.query(
      `UPDATE wedding_invitations SET rsvp_status = $2, rsvp_guests_count = $3, rsvp_note = $4, rsvp_at = $5 WHERE id = $1`,
      [
        invitation.id,
        status,
        Math.max(0, Math.min(Number(input.guestsCount) || 1, 20)),
        String(input.note || '').slice(0, 250),
        now,
      ]
    )
    await recordActivity(db, invitation, 'rsvp_updated', null, now)
    return noContent()
  }
  if (operation === 'admin-login' && request.method === 'POST') {
    const input = await body(request)
    const email = String(input.email || '').trim()
    const password = String(input.password || '').slice(0, 256)
    const admin = (await db.query(`SELECT * FROM wedding_admins WHERE email_lower = $1`, [email.toLowerCase()]))[0]
    if (!admin || !passwordMatches(password, String(admin.password_hash || ''))) {
      return json({ error: 'Invalid email or password.' }, 401)
    }
    const secure = process.env.VERCEL ? '; Secure' : ''
    return noContent({
      'Set-Cookie': `${SESSION_COOKIE}=${encodeURIComponent(createSession(String(admin.email)))}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secure}`,
    })
  }
  if (operation === 'admin-logout' && request.method === 'POST') {
    return noContent({
      'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`,
    })
  }
  if (operation === 'admin-session' && request.method === 'GET') {
    const session = readSession(request)
    return json({ authenticated: Boolean(session), email: session?.email ?? null })
  }

  requireAdmin(request)
  if (operation === 'admin-snapshot' && request.method === 'GET') return json(await adminSnapshot(db))

  if (operation === 'admin-guest' && request.method === 'POST') {
    const input = await body(request)
    const now = new Date().toISOString()
    const guest = {
      nameKm: String(input.nameKm || '').trim(),
      nameEn: String(input.nameEn || '').trim(),
      guestType: String(input.guestType || 'individual'),
      phone: String(input.phone || '').trim(),
      notes: String(input.notes || '').trim(),
      expectedPartySize: Math.max(1, Number(input.expectedPartySize) || 1),
    }
    if (!guest.nameKm && !guest.nameEn) return json({ error: 'Guest name is required.' }, 400)
    const values = [guest.nameKm, guest.nameEn, guest.guestType, guest.phone, guest.notes, guest.expectedPartySize, now]
    if (input.id) {
      await db.query(
        `UPDATE wedding_guests SET name_km = $2, name_en = $3, guest_type = $4, phone = $5, notes = $6,
         expected_party_size = $7, updated_at = $8 WHERE id = $1`,
        [String(input.id), ...values]
      )
      if (typeof input.isActive === 'boolean') {
        await db.query(`UPDATE wedding_invitations SET is_active = $2 WHERE guest_id = $1`, [String(input.id), input.isActive])
      }
    } else {
      const guestId = randomUUID()
      const invitationToken = token()
      await db.transaction((txn) => [
        txn.query(
          `INSERT INTO wedding_guests (id, name_km, name_en, guest_type, phone, notes, expected_party_size, updated_at, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)`,
          [guestId, ...values]
        ),
        txn.query(
          `INSERT INTO wedding_invitations (id, guest_id, token, token_upper, is_active, created_at)
           VALUES ($1, $2, $3, $3, $4, $5)`,
          [randomUUID(), guestId, invitationToken, input.isActive !== false, now]
        ),
      ])
    }
    return noContent()
  }

  if (operation === 'admin-guests-import' && request.method === 'POST') {
    const input = await body(request)
    const rows = Array.isArray(input.rows) ? (input.rows as JsonRecord[]) : []
    if (!rows.length) return json({ count: 0 })
    const now = new Date().toISOString()
    const prepared = rows.slice(0, 1000).map((row) => ({
      guestId: randomUUID(),
      invitationId: randomUUID(),
      token: token(),
      nameKm: String(row.nameKm || ''),
      nameEn: String(row.nameEn || ''),
      guestType: String(row.guestType || 'individual'),
      phone: String(row.phone || ''),
      notes: String(row.notes || ''),
      expectedPartySize: Math.max(1, Number(row.expectedPartySize) || 1),
    }))
    const payload = JSON.stringify(prepared)
    await db.transaction((txn) => [
      txn.query(
        `INSERT INTO wedding_guests (id, name_km, name_en, guest_type, phone, notes, expected_party_size, created_at, updated_at)
         SELECT r."guestId", r."nameKm", r."nameEn", r."guestType", r.phone, r.notes, r."expectedPartySize", $2, $2
         FROM jsonb_to_recordset($1::jsonb) AS r("guestId" text, "nameKm" text, "nameEn" text, "guestType" text,
           phone text, notes text, "expectedPartySize" int)`,
        [payload, now]
      ),
      txn.query(
        `INSERT INTO wedding_invitations (id, guest_id, token, token_upper, created_at)
         SELECT r."invitationId", r."guestId", r.token, r.token, $2
         FROM jsonb_to_recordset($1::jsonb) AS r("invitationId" text, "guestId" text, token text)`,
        [payload, now]
      ),
    ])
    return json({ count: prepared.length })
  }

  if (operation === 'admin-invitation-status' && request.method === 'POST') {
    const input = await body(request)
    await db.query(`UPDATE wedding_invitations SET is_active = $2 WHERE id = $1`, [
      String(input.invitationId || ''),
      Boolean(input.isActive),
    ])
    return noContent()
  }
  if (operation === 'admin-invitation-regenerate' && request.method === 'POST') {
    const input = await body(request)
    const nextToken = token()
    await db.query(`UPDATE wedding_invitations SET token = $2, token_upper = $2 WHERE id = $1`, [
      String(input.invitationId || ''),
      nextToken,
    ])
    return json({ token: nextToken })
  }
  if (operation === 'admin-guest-delete' && request.method === 'POST') {
    const input = await body(request)
    const guestId = String(input.guestId || '')
    await db.transaction((txn) => [
      txn.query(
        `DELETE FROM wedding_activity WHERE invitation_id IN (SELECT id FROM wedding_invitations WHERE guest_id = $1)`,
        [guestId]
      ),
      txn.query(`DELETE FROM wedding_invitations WHERE guest_id = $1`, [guestId]),
      txn.query(`DELETE FROM wedding_guests WHERE id = $1`, [guestId]),
    ])
    return noContent()
  }

  if (operation === 'admin-settings' && request.method === 'POST') {
    const input = await body(request)
    await saveSingleton(db, 'settings', input.settings)
    return noContent()
  }
  if (operation === 'admin-venue' && request.method === 'POST') {
    const input = await body(request)
    await saveSingleton(db, 'venue', input.venue)
    return noContent()
  }
  if (operation === 'admin-gift' && request.method === 'POST') {
    const input = await body(request)
    await saveSingleton(db, 'gift', input.gift)
    return noContent()
  }
  if (operation === 'admin-programs' && request.method === 'POST') {
    const input = await body(request)
    const programs = (Array.isArray(input.programs) ? (input.programs as JsonRecord[]) : []).map((item, index) => {
      const id = String(item.id || randomUUID())
      return { ...item, id, sortOrder: index + 1 }
    })
    await db.transaction((txn) => [
      txn.query(`DELETE FROM wedding_programs`),
      txn.query(
        `INSERT INTO wedding_programs (id, sort_order, data)
         SELECT item->>'id', (item->>'sortOrder')::int, item FROM jsonb_array_elements($1::jsonb) AS item`,
        [JSON.stringify(programs)]
      ),
    ])
    return noContent()
  }

  if (operation === 'admin-media-upload' && request.method === 'POST') {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return json({ error: 'A media file is required.' }, 400)
    if (file.size > 4 * 1024 * 1024) return json({ error: 'Media must be 4 MB or smaller.' }, 413)
    const folder = String(form.get('folder') || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '')
    const id = randomUUID()
    await db.query(
      `INSERT INTO wedding_uploads (id, folder, kind, content_type, data, created_at)
       VALUES ($1, $2, $3, $4, decode($5, 'base64'), $6)`,
      [
        id,
        folder,
        String(form.get('kind') || ''),
        file.type || 'application/octet-stream',
        Buffer.from(await file.arrayBuffer()).toString('base64'),
        new Date().toISOString(),
      ]
    )
    return json({ url: `/api?op=media&id=${id}`, storagePath: `db:${id}` })
  }

  if (operation === 'admin-gallery-add' && request.method === 'POST') {
    const input = await body(request)
    const id = randomUUID()
    const created: JsonRecord = {
      ...(input.item as JsonRecord),
      id,
      mediaType: 'gallery',
      createdAt: new Date().toISOString(),
    }
    await db.query(
      `INSERT INTO wedding_media (id, media_type, sort_order, created_at, data)
       VALUES ($1, 'gallery', $2, $3, $4::jsonb)`,
      [id, Number(created.sortOrder) || 0, created.createdAt, JSON.stringify(created)]
    )
    return json(created)
  }
  if (operation === 'admin-gallery-order' && request.method === 'POST') {
    const input = await body(request)
    const items = Array.isArray(input.items) ? (input.items as JsonRecord[]) : []
    await db.transaction((txn) =>
      items.map((item, index) =>
        txn.query(
          `UPDATE wedding_media SET sort_order = $2,
             data = data || jsonb_build_object('sortOrder', $2::int, 'title', $3::text, 'caption', $4::text)
           WHERE id = $1`,
          [String(item.id || ''), index + 1, String(item.title || ''), String(item.caption || '')]
        )
      )
    )
    return noContent()
  }
  if (operation === 'admin-gallery-delete' && request.method === 'POST') {
    const input = await body(request)
    const photo = (await db.query(`DELETE FROM wedding_media WHERE id = $1 RETURNING data`, [String(input.id || '')]))[0]?.data as JsonRecord | undefined
    const storagePath = String(photo?.storagePath || '')
    if (storagePath.startsWith('db:')) {
      // A gallery photo can still be in use in either portrait frame.
      const inUse = (await db.query(
        `SELECT 1 FROM wedding_singletons WHERE key = 'settings' AND ($1 IN (data->>'groomPhotoUrl', data->>'bridePhotoUrl'))`,
        [String(photo?.url || '')]
      )).length > 0
      if (inUse) return noContent()
      await db.query(`DELETE FROM wedding_uploads WHERE id = $1`, [storagePath.slice(3)])
    }
    return noContent()
  }

  return json({ error: 'API operation not found.' }, 404)
}

export default {
  async fetch(request: Request): Promise<Response> {
    try {
      return await handle(request)
    } catch (error) {
      const status = typeof error === 'object' && error && 'status' in error ? Number(error.status) : 500
      const message = error instanceof Error ? error.message : 'Unexpected server error.'
      console.error('Wedding API error:', error)
      return json({ error: message }, status)
    }
  },
}
