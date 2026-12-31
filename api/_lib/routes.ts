import { randomBytes, randomUUID } from 'node:crypto'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { CLEARED_SESSION_COOKIE, hashPassword, passwordMatches, readSession, requireAdmin, sessionCookie } from './auth.js'
import { saveSingleton, slugify, uniqueSlug } from './db.js'
import type { JsonRecord, Row, Sql } from './db.js'
import { env } from './env.js'
import { HttpError, json, noContent, readBody } from './http.js'
import { adminSnapshot, publicPayload } from './payloads.js'
import { createGuestWish } from './wishes.js'
import { notifyGuestWish } from '../_telegram.js'

export interface Context {
  db: Sql
  request: Request
  url: URL
}
export type Handler = (ctx: Context) => Promise<Response>

const ALLOWED_EVENTS = new Set(['opened', 'video_completed', 'video_skipped', 'rsvp_updated'])
const ALLOWED_RSVP = new Set(['pending', 'attending', 'declined'])
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
const MEDIA_BUCKET = 'wedding-media'
const MAX_LARGE_MEDIA_BYTES = { audio: 20 * 1024 * 1024, video: 50 * 1024 * 1024 }
const MAX_IMPORT_ROWS = 1000
const MIN_PASSWORD_LENGTH = 12
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function newPassword(value: unknown): string {
  const password = String(value || '').slice(0, 256)
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`, 400)
  }
  return password
}

function inviteToken(length = 12): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(randomBytes(length), (byte) => alphabet[byte % alphabet.length]).join('')
}

async function activeInvitation(sql: Sql, rawToken: unknown): Promise<Row | undefined> {
  const rows = await sql.query(
    `SELECT * FROM wedding_invitations WHERE (token_upper = $1 OR lower(slug) = $2) AND is_active`,
    [String(rawToken || '').trim().toUpperCase(), String(rawToken || '').trim().toLowerCase()]
  )
  return rows[0]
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

function guestFields(input: JsonRecord) {
  return {
    nameKm: String(input.nameKm || '').trim(),
    nameEn: String(input.nameEn || '').trim(),
    guestType: String(input.guestType || 'individual'),
    phone: String(input.phone || '').trim(),
    notes: String(input.notes || '').trim(),
    expectedPartySize: Math.max(1, Number(input.expectedPartySize) || 1),
  }
}

/** Wraps the common "save one JSON blob from the request body" admin endpoints. */
function singletonSaver(key: string): Handler {
  return async ({ db, request }) => {
    const input = await readBody(request)
    await saveSingleton(db, key, input[key])
    return noContent()
  }
}

// ---------------------------------------------------------------------------
// Public routes
// ---------------------------------------------------------------------------
export const publicRoutes: Record<string, Handler> = {
  'GET media': async ({ db, url }) => {
    const rows = await db.query(
      `SELECT content_type, encode(data, 'base64') AS data FROM wedding_uploads WHERE id = $1`,
      [url.searchParams.get('id') || '']
    )
    if (!rows[0]) return json({ error: 'Media not found.' }, 404)
    return new Response(Buffer.from(rows[0].data, 'base64'), {
      headers: {
        'Content-Type': String(rows[0].content_type || 'application/octet-stream'),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  },

  'GET invitation': async ({ db, url }) => json(await publicPayload(db, url.searchParams.get('token') || '')),

  'POST invitation-event': async ({ db, request }) => {
    const input = await readBody(request)
    const eventType = String(input.eventType || '')
    if (!ALLOWED_EVENTS.has(eventType)) return json({ error: 'Invalid invitation event.' }, 400)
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
  },

  'POST guest-wish': saveGuestWish,
  'DELETE guest-wish': saveGuestWish,

  'POST rsvp': async ({ db, request }) => {
    const input = await readBody(request)
    const status = String(input.status || '')
    if (!ALLOWED_RSVP.has(status)) return json({ error: 'Invalid RSVP status.' }, 400)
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
  },

  'POST admin-login': async ({ db, request }) => {
    const input = await readBody(request)
    const email = String(input.email || '').trim()
    const password = String(input.password || '').slice(0, 256)
    const admin = (await db.query(`SELECT * FROM wedding_admins WHERE email_lower = $1`, [email.toLowerCase()]))[0]
    if (!admin || !passwordMatches(password, String(admin.password_hash || ''))) {
      return json({ error: 'Invalid email or password.' }, 401)
    }
    return noContent({ 'Set-Cookie': sessionCookie(String(admin.email)) })
  },

  'POST admin-logout': async () => noContent({ 'Set-Cookie': CLEARED_SESSION_COOKIE }),

  'GET admin-session': async ({ request }) => {
    const session = readSession(request)
    return json({ authenticated: Boolean(session), email: session?.email ?? null })
  },
}

async function saveGuestWish({ db, request }: Context): Promise<Response> {
  const input = await readBody(request)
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

// ---------------------------------------------------------------------------
// Admin routes (the caller must already be signed in)
// ---------------------------------------------------------------------------
export const adminRoutes: Record<string, Handler> = {
  'GET admin-snapshot': async ({ db }) => json(await adminSnapshot(db)),

  'GET admin-users': async ({ db }) => {
    const rows = await db.query(`SELECT id, email, created_at FROM wedding_admins ORDER BY created_at`)
    return json(rows.map((row) => ({ id: row.id, email: row.email, createdAt: row.created_at })))
  },

  'POST admin-user': async ({ db, request }) => {
    const input = await readBody(request)
    const email = String(input.email || '').trim()
    if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new HttpError('Enter a valid email address.', 400)
    const password = newPassword(input.password)
    const created = await db.query(
      `INSERT INTO wedding_admins (id, email, email_lower, password_hash, role, created_at)
       VALUES ($1, $2, $3, $4, 'admin', $5) ON CONFLICT (email_lower) DO NOTHING RETURNING id`,
      [randomUUID(), email, email.toLowerCase(), hashPassword(password), new Date().toISOString()]
    )
    if (!created.length) throw new HttpError('An administrator with this email already exists.', 409)
    return noContent()
  },

  'POST admin-password': async ({ db, request }) => {
    const { email } = requireAdmin(request)
    const input = await readBody(request)
    const admin = (await db.query(`SELECT * FROM wedding_admins WHERE email_lower = $1`, [email.toLowerCase()]))[0]
    if (!admin || !passwordMatches(String(input.currentPassword || '').slice(0, 256), String(admin.password_hash))) {
      throw new HttpError('Current password is incorrect.', 400)
    }
    await db.query(`UPDATE wedding_admins SET password_hash = $2 WHERE id = $1`, [
      admin.id,
      hashPassword(newPassword(input.newPassword)),
    ])
    return noContent()
  },

  'POST admin-guest': async ({ db, request }) => {
    const input = await readBody(request)
    const now = new Date().toISOString()
    const guest = guestFields(input)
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
      const token = inviteToken()
      const slug = await uniqueSlug(db, guest.nameEn, guest.nameKm)
      await db.transaction((txn) => [
        txn.query(
          `INSERT INTO wedding_guests (id, name_km, name_en, guest_type, phone, notes, expected_party_size, updated_at, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)`,
          [guestId, ...values]
        ),
        txn.query(
          `INSERT INTO wedding_invitations (id, guest_id, token, token_upper, slug, is_active, created_at)
           VALUES ($1, $2, $3, $3, $4, $5, $6)`,
          [randomUUID(), guestId, token, slug, input.isActive !== false, now]
        ),
      ])
    }
    return noContent()
  },

  'POST admin-guests-import': async ({ db, request }) => {
    const input = await readBody(request)
    const rows = Array.isArray(input.rows) ? (input.rows as JsonRecord[]) : []
    if (!rows.length) return json({ count: 0 })
    const now = new Date().toISOString()
    const usedSlugs = new Set<string>()
    const prepared = []
    for (const row of rows.slice(0, MAX_IMPORT_ROWS)) {
      const guest = guestFields(row)
      prepared.push({
        guestId: randomUUID(),
        invitationId: randomUUID(),
        token: inviteToken(),
        slug: await uniqueSlug(db, guest.nameEn, guest.nameKm, usedSlugs),
        ...guest,
      })
    }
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
        `INSERT INTO wedding_invitations (id, guest_id, token, token_upper, slug, created_at)
         SELECT r."invitationId", r."guestId", r.token, r.token, r.slug, $2
         FROM jsonb_to_recordset($1::jsonb) AS r("invitationId" text, "guestId" text, token text, slug text)`,
        [payload, now]
      ),
    ])
    return json({ count: prepared.length })
  },

  'POST admin-invitation-status': async ({ db, request }) => {
    const input = await readBody(request)
    await db.query(`UPDATE wedding_invitations SET is_active = $2 WHERE id = $1`, [
      String(input.invitationId || ''),
      Boolean(input.isActive),
    ])
    return noContent()
  },

  'POST admin-invitation-regenerate': async ({ db, request }) => {
    const input = await readBody(request)
    const token = inviteToken()
    await db.query(`UPDATE wedding_invitations SET token = $2, token_upper = $2 WHERE id = $1`, [
      String(input.invitationId || ''),
      token,
    ])
    return json({ token })
  },

  'POST admin-invitation-slug': async ({ db, request }) => {
    const input = await readBody(request)
    const raw = String(input.slug || '').slice(0, 120)
    const slug = slugify(raw, '')
    if (!/[\p{L}\p{N}]/u.test(raw)) {
      throw new HttpError('Enter a link name using letters or numbers.', 400)
    }
    const invitationId = String(input.invitationId || '')
    const taken = await db.query(`SELECT 1 FROM wedding_invitations WHERE lower(slug) = $1 AND id <> $2`, [slug, invitationId])
    if (taken.length) throw new HttpError('That link name is already used by another guest.', 409)
    await db.query(`UPDATE wedding_invitations SET slug = $2 WHERE id = $1`, [invitationId, slug])
    return json({ slug })
  },

  'POST admin-guest-delete': async ({ db, request }) => {
    const input = await readBody(request)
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
  },

  'POST admin-settings': singletonSaver('settings'),
  'POST admin-venue': singletonSaver('venue'),
  'POST admin-gift': singletonSaver('gift'),

  'POST admin-programs': async ({ db, request }) => {
    const input = await readBody(request)
    const programs = (Array.isArray(input.programs) ? (input.programs as JsonRecord[]) : []).map((item, index) => ({
      ...item,
      id: String(item.id || randomUUID()),
      sortOrder: index + 1,
    }))
    await db.transaction((txn) => [
      txn.query(`DELETE FROM wedding_programs`),
      txn.query(
        `INSERT INTO wedding_programs (id, sort_order, data)
         SELECT item->>'id', (item->>'sortOrder')::int, item FROM jsonb_array_elements($1::jsonb) AS item`,
        [JSON.stringify(programs)]
      ),
    ])
    return noContent()
  },

  'POST admin-media-upload': async ({ db, request }) => {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return json({ error: 'A media file is required.' }, 400)
    if (file.size > MAX_UPLOAD_BYTES) return json({ error: 'Media must be 4 MB or smaller.' }, 413)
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
  },

  // Audio/video go straight from the browser to Neon Object Storage (Vercel caps request bodies at 4.5 MB).
  'POST admin-media-presign': async ({ request }) => {
    const input = await readBody(request)
    const kind = String(input.kind) as 'audio' | 'video'
    const size = Number(input.size)
    const maxBytes = MAX_LARGE_MEDIA_BYTES[kind]
    if (!maxBytes) throw new HttpError('Unsupported media kind.', 400)
    if (!(size > 0) || size > maxBytes) {
      throw new HttpError(`${kind} must be ${maxBytes / 1024 / 1024} MB or smaller.`, 413)
    }
    const contentType = String(input.contentType || '')
    if (!contentType.startsWith(`${kind}/`)) throw new HttpError(`Unsupported ${kind} format.`, 400)

    const folder = String(input.folder || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '') || 'uploads'
    const extension = String(input.fileName || '').match(/\.([a-zA-Z0-9]{1,5})$/)?.[1]?.toLowerCase()
    const key = `${folder}/${randomUUID()}${extension ? `.${extension}` : ''}`

    const s3 = new S3Client({ forcePathStyle: true })
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({
        Bucket: MEDIA_BUCKET,
        Key: key,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
      { expiresIn: 600 }
    )
    const endpoint = env('AWS_ENDPOINT_URL_S3').replace(/\/$/, '')
    return json({ uploadUrl, url: `${endpoint}/${MEDIA_BUCKET}/${key}`, storagePath: `s3:${MEDIA_BUCKET}/${key}` })
  },

  'POST admin-gallery-add': async ({ db, request }) => {
    const input = await readBody(request)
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
  },

  'POST admin-gallery-order': async ({ db, request }) => {
    const input = await readBody(request)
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
  },

  'POST admin-gallery-delete': async ({ db, request }) => {
    const input = await readBody(request)
    const photo = (await db.query(`DELETE FROM wedding_media WHERE id = $1 RETURNING data`, [String(input.id || '')]))[0]?.data as JsonRecord | undefined
    const storagePath = String(photo?.storagePath || '')
    if (!storagePath.startsWith('db:')) return noContent()

    // A gallery photo can still be in use in either portrait frame.
    const inUse = (await db.query(
      `SELECT 1 FROM wedding_singletons WHERE key = 'settings' AND ($1 IN (data->>'groomPhotoUrl', data->>'bridePhotoUrl'))`,
      [String(photo?.url || '')]
    )).length > 0
    if (!inUse) await db.query(`DELETE FROM wedding_uploads WHERE id = $1`, [storagePath.slice(3)])
    return noContent()
  },
}
