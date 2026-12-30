import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import {
  GridFSBucket,
  MongoClient,
  ObjectId,
  ServerApiVersion,
  type Collection,
  type Db,
  type Document,
} from 'mongodb'
import {
  DEFAULT_GALLERY_MEDIA,
  DEFAULT_GIFT_SETTINGS,
  DEFAULT_PROGRAMS,
  DEFAULT_VENUE,
  DEFAULT_WEDDING_SETTINGS,
} from '../src/data/defaultWeddingData'
import { createGuestWish } from '../src/lib/guestWishes'
import { notifyGuestWish } from './_telegram'

const SESSION_COOKIE = 'wedding_admin_session'
const SESSION_SECONDS = 60 * 60 * 12
const allowedEvents = new Set(['opened', 'video_completed', 'video_skipped', 'rsvp_updated'])
const allowedRsvp = new Set(['pending', 'attending', 'declined'])

type JsonRecord = Record<string, unknown>
type StoredDocument = Document & { _id: string | ObjectId }
type WeddingDb = Omit<Db, 'collection'> & {
  collection(name: string): Collection<StoredDocument>
}

declare global {
  var weddingMongoClient: Promise<MongoClient> | undefined
  var weddingMongoSetup: Promise<void> | undefined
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

async function database(): Promise<WeddingDb> {
  if (!globalThis.weddingMongoClient) {
    const client = new MongoClient(env('MONGODB_URI'), {
      serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true },
      maxPoolSize: 10,
    })
    globalThis.weddingMongoClient = client.connect()
  }
  const client = await globalThis.weddingMongoClient
  const db = client.db(process.env.MONGODB_DB_NAME?.trim() || 'khmer_wedding') as WeddingDb
  await ensureDatabase(db)
  return db
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

async function ensureDatabase(db: WeddingDb): Promise<void> {
  if (!globalThis.weddingMongoSetup) {
    globalThis.weddingMongoSetup = (async () => {
      await Promise.all([
        db.collection('invitations').createIndex({ tokenUpper: 1 }, { unique: true }),
        db.collection('invitations').createIndex({ guestId: 1 }, { unique: true }),
        db.collection('activity').createIndex({ createdAt: -1 }),
        db.collection('admins').createIndex({ emailLower: 1 }, { unique: true }),
      ])

      await Promise.all([
        db.collection('settings').updateOne(
          { _id: 'singleton' },
          { $setOnInsert: { ...clone(DEFAULT_WEDDING_SETTINGS), _id: 'singleton' } },
          { upsert: true }
        ),
        db.collection('venue').updateOne(
          { _id: 'singleton' },
          { $setOnInsert: { ...clone(DEFAULT_VENUE), _id: 'singleton' } },
          { upsert: true }
        ),
        db.collection('gift').updateOne(
          { _id: 'singleton' },
          { $setOnInsert: { ...clone(DEFAULT_GIFT_SETTINGS), _id: 'singleton' } },
          { upsert: true }
        ),
      ])

      // Backfill settings documents created before the blessing message became editable.
      await db.collection('settings').updateOne(
        { _id: 'singleton', blessingMessageKm: { $exists: false } },
        { $set: { blessingMessageKm: DEFAULT_WEDDING_SETTINGS.blessingMessageKm } }
      )

      if ((await db.collection('programs').estimatedDocumentCount()) === 0) {
        await db.collection('programs').insertMany(
          DEFAULT_PROGRAMS.map((item) => ({ ...clone(item), _id: item.id }))
        )
      }
      if ((await db.collection('media').estimatedDocumentCount()) === 0) {
        await db.collection('media').insertMany(
          DEFAULT_GALLERY_MEDIA.map((item) => ({ ...clone(item), _id: item.id }))
        )
      }
      const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
      const adminPassword = process.env.ADMIN_PASSWORD
      if (adminEmail && adminPassword) {
        if (adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.')
        const existing = await db.collection('admins').findOne({ emailLower: adminEmail })
        if (!existing) {
          await db.collection('admins').insertOne({
            _id: randomUUID(),
            email: process.env.ADMIN_EMAIL!.trim(),
            emailLower: adminEmail,
            passwordHash: hashPassword(adminPassword),
            role: 'admin',
            createdAt: new Date().toISOString(),
          })
        }
      }
    })().catch((error) => {
      globalThis.weddingMongoSetup = undefined
      throw error
    })
  }
  await globalThis.weddingMongoSetup
}

function withoutMongoId<T extends Document>(document: T | null): JsonRecord {
  if (!document) return {}
  const { _id: _mongoId, tokenUpper: _tokenUpper, ...rest } = document
  return rest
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

async function publicPayload(db: WeddingDb, rawToken: string): Promise<JsonRecord> {
  const [settings, programs, gallery, venue, gift] = await Promise.all([
    db.collection('settings').findOne({ _id: 'singleton' }),
    db.collection('programs').find().sort({ sortOrder: 1 }).toArray(),
    db.collection('media').find({ mediaType: 'gallery' }).sort({ sortOrder: 1 }).toArray(),
    db.collection('venue').findOne({ _id: 'singleton' }),
    db.collection('gift').findOne({ _id: 'singleton' }),
  ])
  const common = {
    settings: withoutMongoId(settings),
    programs: programs.filter((item) => item.isVisible !== false).map(withoutMongoId),
    gallery: gallery.map(withoutMongoId),
    venue: withoutMongoId(venue),
    gift: withoutMongoId(gift),
  }
  const invitation = await db.collection('invitations').findOne({ tokenUpper: rawToken.trim().toUpperCase() })
  if (!invitation) return { status: 'not_found', ...common }
  if (!invitation.isActive) return { status: 'disabled', ...common }
  const guest = await db.collection('guests').findOne({ id: invitation.guestId })
  if (!guest) return { status: 'not_found', ...common }
  const otherWishes = await db.collection('invitations').find(
    { _id: { $ne: invitation._id }, isActive: true, 'wish.message': { $exists: true } },
    { projection: { _id: 0, wish: 1 } }
  ).sort({ 'wish.updatedAt': -1 }).toArray()
  return {
    status: 'valid',
    otherWishes: otherWishes.map((item) => item.wish),
    guest: {
      nameKm: guest.nameKm,
      nameEn: guest.nameEn,
      guestType: guest.guestType,
      expectedPartySize: guest.expectedPartySize,
    },
    invitation: {
      token: invitation.token,
      wish: invitation.wish,
      openedAt: invitation.openedAt ?? null,
      rsvpStatus: invitation.rsvpStatus,
      rsvpGuestsCount: invitation.rsvpGuestsCount ?? null,
      rsvpNote: invitation.rsvpNote ?? null,
    },
    ...common,
  }
}

async function adminSnapshot(db: WeddingDb): Promise<JsonRecord> {
  const [settings, programs, gallery, venue, gift, guestDocs, invitations, activity] = await Promise.all([
    db.collection('settings').findOne({ _id: 'singleton' }),
    db.collection('programs').find().sort({ sortOrder: 1 }).toArray(),
    db.collection('media').find({ mediaType: 'gallery' }).sort({ sortOrder: 1 }).toArray(),
    db.collection('venue').findOne({ _id: 'singleton' }),
    db.collection('gift').findOne({ _id: 'singleton' }),
    db.collection('guests').find().sort({ createdAt: -1 }).toArray(),
    db.collection('invitations').find().toArray(),
    db.collection('activity').find().sort({ createdAt: -1 }).limit(50).toArray(),
  ])
  const invitationByGuest = new Map(invitations.map((item) => [item.guestId, withoutMongoId(item)]))
  return {
    settings: withoutMongoId(settings),
    programs: programs.map(withoutMongoId),
    gallery: gallery.map(withoutMongoId),
    venue: withoutMongoId(venue),
    gift: withoutMongoId(gift),
    guests: guestDocs.map((guest) => ({ ...withoutMongoId(guest), invitation: invitationByGuest.get(guest.id) ?? null })),
    activity: activity.map(withoutMongoId),
  }
}

async function serveMedia(db: WeddingDb, id: string): Promise<Response> {
  if (!ObjectId.isValid(id)) return json({ error: 'Media not found.' }, 404)
  const objectId = new ObjectId(id)
  const files = db.collection('wedding_uploads.files')
  const file = await files.findOne({ _id: objectId })
  if (!file) return json({ error: 'Media not found.' }, 404)
  const chunks: Buffer[] = []
  const stream = new GridFSBucket(db as Db, { bucketName: 'wedding_uploads' }).openDownloadStream(objectId)
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  return new Response(Buffer.concat(chunks), {
    headers: {
      'Content-Type': String(file.metadata?.contentType || 'application/octet-stream'),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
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
    const invitation = await db.collection('invitations').findOne({
      tokenUpper: String(input.token || '').trim().toUpperCase(),
      isActive: true,
    })
    if (!invitation) return noContent()
    const now = new Date().toISOString()
    if (eventType === 'opened') {
      await db.collection('invitations').updateOne(
        { id: invitation.id },
        { $inc: { openCount: 1 }, $set: { openedAt: invitation.openedAt || now } }
      )
    }
    const guest = await db.collection('guests').findOne({ id: invitation.guestId })
    const activityId = randomUUID()
    await db.collection('activity').insertOne({
      _id: activityId,
      id: activityId,
      invitationId: invitation.id,
      guestNameKm: guest?.nameKm,
      guestNameEn: guest?.nameEn,
      eventType,
      userAgent: request.headers.get('user-agent')?.slice(0, 300) || null,
      createdAt: now,
    })
    return noContent()
  }
  if (operation === 'guest-wish' && (request.method === 'POST' || request.method === 'DELETE')) {
    const input = await body(request)
    const active = { tokenUpper: String(input.token || '').trim().toUpperCase(), isActive: true }
    const invitation = await db.collection('invitations').findOne(active)
    if (!invitation) return json({ error: 'Invalid or inactive invitation.' }, 404)
    const guest = await db.collection('guests').findOne({ id: invitation.guestId })
    if (!guest) return json({ error: 'Guest not found.' }, 404)

    const wish = request.method === 'DELETE' ? null : createGuestWish(guest.nameKm || guest.nameEn, input.message)
    const previous = await db.collection('invitations').findOneAndUpdate(
      { ...active, _id: invitation._id },
      wish ? { $set: { wish } } : { $unset: { wish: '' } },
      { returnDocument: 'before', projection: { 'wish.message': 1 } }
    )
    if (!previous) return json({ error: 'Invitation no longer active.' }, 404)
    if (wish && !previous.wish) await notifyGuestWish(wish)
    return json({ wish })
  }
  if (operation === 'rsvp' && request.method === 'POST') {
    const input = await body(request)
    const status = String(input.status || '')
    if (!allowedRsvp.has(status)) return json({ error: 'Invalid RSVP status.' }, 400)
    const invitation = await db.collection('invitations').findOne({
      tokenUpper: String(input.token || '').trim().toUpperCase(),
      isActive: true,
    })
    if (!invitation) return json({ error: 'Invalid or inactive invitation token.' }, 404)
    const now = new Date().toISOString()
    await db.collection('invitations').updateOne(
      { id: invitation.id },
      { $set: {
        rsvpStatus: status,
        rsvpGuestsCount: Math.max(0, Math.min(Number(input.guestsCount) || 1, 20)),
        rsvpNote: String(input.note || '').slice(0, 250),
        rsvpAt: now,
      } }
    )
    const guest = await db.collection('guests').findOne({ id: invitation.guestId })
    const activityId = randomUUID()
    await db.collection('activity').insertOne({
      _id: activityId,
      id: activityId,
      invitationId: invitation.id,
      guestNameKm: guest?.nameKm,
      guestNameEn: guest?.nameEn,
      eventType: 'rsvp_updated',
      userAgent: null,
      createdAt: now,
    })
    return noContent()
  }
  if (operation === 'admin-login' && request.method === 'POST') {
    const input = await body(request)
    const email = String(input.email || '').trim()
    const password = String(input.password || '').slice(0, 256)
    const admin = await db.collection('admins').findOne({ emailLower: email.toLowerCase() })
    if (!admin || !passwordMatches(password, String(admin.passwordHash || ''))) {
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
      updatedAt: now,
    }
    if (!guest.nameKm && !guest.nameEn) return json({ error: 'Guest name is required.' }, 400)
    if (input.id) {
      await db.collection('guests').updateOne({ id: String(input.id) }, { $set: guest })
      if (typeof input.isActive === 'boolean') {
        await db.collection('invitations').updateOne(
          { guestId: String(input.id) },
          { $set: { isActive: input.isActive } }
        )
      }
    } else {
      const guestId = randomUUID()
      const invitationId = randomUUID()
      const invitationToken = token()
      await db.collection('guests').insertOne({ _id: guestId, id: guestId, ...guest, createdAt: now })
      await db.collection('invitations').insertOne({
        _id: invitationId,
        id: invitationId,
        guestId,
        token: invitationToken,
        tokenUpper: invitationToken,
        isActive: input.isActive !== false,
        openedAt: null,
        openCount: 0,
        rsvpStatus: 'pending',
        rsvpGuestsCount: null,
        rsvpNote: null,
        rsvpAt: null,
        createdAt: now,
      })
    }
    return noContent()
  }

  if (operation === 'admin-guests-import' && request.method === 'POST') {
    const input = await body(request)
    const rows = Array.isArray(input.rows) ? (input.rows as JsonRecord[]) : []
    if (!rows.length) return json({ count: 0 })
    const now = new Date().toISOString()
    const guests: StoredDocument[] = []
    const invitations: StoredDocument[] = []
    for (const row of rows.slice(0, 1000)) {
      const guestId = randomUUID()
      const invitationId = randomUUID()
      const invitationToken = token()
      guests.push({
        _id: guestId, id: guestId, nameKm: String(row.nameKm || ''), nameEn: String(row.nameEn || ''),
        guestType: String(row.guestType || 'individual'), phone: String(row.phone || ''),
        notes: String(row.notes || ''), expectedPartySize: Math.max(1, Number(row.expectedPartySize) || 1),
        createdAt: now, updatedAt: now,
      })
      invitations.push({
        _id: invitationId, id: invitationId, guestId, token: invitationToken, tokenUpper: invitationToken,
        isActive: true, openedAt: null, openCount: 0, rsvpStatus: 'pending', rsvpGuestsCount: null,
        rsvpNote: null, rsvpAt: null, createdAt: now,
      })
    }
    await db.collection('guests').insertMany(guests)
    await db.collection('invitations').insertMany(invitations)
    return json({ count: guests.length })
  }

  if (operation === 'admin-invitation-status' && request.method === 'POST') {
    const input = await body(request)
    await db.collection('invitations').updateOne(
      { id: String(input.invitationId || '') },
      { $set: { isActive: Boolean(input.isActive) } }
    )
    return noContent()
  }
  if (operation === 'admin-invitation-regenerate' && request.method === 'POST') {
    const input = await body(request)
    const nextToken = token()
    await db.collection('invitations').updateOne(
      { id: String(input.invitationId || '') },
      { $set: { token: nextToken, tokenUpper: nextToken } }
    )
    return json({ token: nextToken })
  }
  if (operation === 'admin-guest-delete' && request.method === 'POST') {
    const input = await body(request)
    const guestId = String(input.guestId || '')
    const invitation = await db.collection('invitations').findOne({ guestId })
    if (invitation) await db.collection('activity').deleteMany({ invitationId: invitation.id })
    await db.collection('invitations').deleteMany({ guestId })
    await db.collection('guests').deleteOne({ id: guestId })
    return noContent()
  }

  if (operation === 'admin-settings' && request.method === 'POST') {
    const input = await body(request)
    await db.collection('settings').replaceOne(
      { _id: 'singleton' },
      { ...(input.settings as JsonRecord), _id: 'singleton', updatedAt: new Date().toISOString() },
      { upsert: true }
    )
    return noContent()
  }
  if (operation === 'admin-venue' && request.method === 'POST') {
    const input = await body(request)
    await db.collection('venue').replaceOne(
      { _id: 'singleton' },
      { ...(input.venue as JsonRecord), _id: 'singleton', updatedAt: new Date().toISOString() },
      { upsert: true }
    )
    return noContent()
  }
  if (operation === 'admin-gift' && request.method === 'POST') {
    const input = await body(request)
    await db.collection('gift').replaceOne(
      { _id: 'singleton' },
      { ...(input.gift as JsonRecord), _id: 'singleton', updatedAt: new Date().toISOString() },
      { upsert: true }
    )
    return noContent()
  }
  if (operation === 'admin-programs' && request.method === 'POST') {
    const input = await body(request)
    const programs = Array.isArray(input.programs) ? (input.programs as JsonRecord[]) : []
    await db.collection('programs').deleteMany({})
    if (programs.length) {
      await db.collection('programs').insertMany(programs.map((item, index) => {
        const id = String(item.id || randomUUID())
        return { ...item, _id: id, id, sortOrder: index + 1 }
      }))
    }
    return noContent()
  }

  if (operation === 'admin-media-upload' && request.method === 'POST') {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return json({ error: 'A media file is required.' }, 400)
    if (file.size > 4 * 1024 * 1024) return json({ error: 'Media must be 4 MB or smaller.' }, 413)
    const folder = String(form.get('folder') || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '')
    const bucket = new GridFSBucket(db as Db, { bucketName: 'wedding_uploads' })
    const stream = bucket.openUploadStream(`${folder}/${Date.now()}-${file.name}`, {
      metadata: {
        folder,
        kind: String(form.get('kind') || ''),
        contentType: file.type || 'application/octet-stream',
      },
    })
    const uploaded = new Promise<ObjectId>((resolve, reject) => {
      stream.on('error', reject)
      stream.on('finish', () => resolve(stream.id))
    })
    stream.end(Buffer.from(await file.arrayBuffer()))
    const id = await uploaded
    return json({ url: `/api?op=media&id=${id.toHexString()}`, storagePath: `gridfs:${id.toHexString()}` })
  }

  if (operation === 'admin-gallery-add' && request.method === 'POST') {
    const input = await body(request)
    const id = randomUUID()
    const created = {
      ...(input.item as JsonRecord),
      _id: id,
      id,
      mediaType: 'gallery',
      createdAt: new Date().toISOString(),
    }
    await db.collection('media').insertOne(created)
    return json(withoutMongoId(created))
  }
  if (operation === 'admin-gallery-order' && request.method === 'POST') {
    const input = await body(request)
    const items = Array.isArray(input.items) ? (input.items as JsonRecord[]) : []
    await Promise.all(items.map((item, index) => db.collection('media').updateOne(
      { id: String(item.id || '') },
      { $set: { sortOrder: index + 1, title: String(item.title || ''), caption: String(item.caption || '') } }
    )))
    return noContent()
  }
  if (operation === 'admin-gallery-delete' && request.method === 'POST') {
    const input = await body(request)
    const photo = await db.collection('media').findOneAndDelete({ id: String(input.id || '') })
    const storagePath = String(photo?.storagePath || '')
    if (storagePath.startsWith('gridfs:') && ObjectId.isValid(storagePath.slice(7))) {
      // A gallery photo can still be in use in either portrait frame.
      const inUse = await db.collection('settings').findOne({
        _id: 'singleton',
        $or: [{ groomPhotoUrl: photo?.url }, { bridePhotoUrl: photo?.url }],
      }, { projection: { _id: 1 } })
      if (inUse) return noContent()
      try {
        await new GridFSBucket(db as Db, { bucketName: 'wedding_uploads' }).delete(new ObjectId(storagePath.slice(7)))
      } catch {
        // The metadata is already deleted; a missing GridFS file is harmless.
      }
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
