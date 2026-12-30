// Creates the schema, the initial admin, and the default wedding content in the database in DATABASE_URL.
// Safe to re-run: existing rows are never overwritten. Run with `npm run seed`.
// The default content lives here (not in api/) so the Vercel Function has no imports outside api/.
import { neon } from '@neondatabase/serverless'
import api from '../api/index.ts'
import {
  DEFAULT_GALLERY_MEDIA,
  DEFAULT_GIFT_SETTINGS,
  DEFAULT_PROGRAMS,
  DEFAULT_VENUE,
  DEFAULT_WEDDING_SETTINGS,
} from '../src/data/defaultWeddingData.ts'

// Creates the tables and the ADMIN_EMAIL account through the API's own startup path.
const response = await api.fetch(new Request('http://localhost/api?op=admin-session'))
if (!response.ok) {
  console.error('Seed failed:', response.status, await response.text())
  process.exit(1)
}

const databaseUrl = process.env.DATABASE_URL?.trim()
if (!databaseUrl) {
  console.error('Seed failed: DATABASE_URL is not configured.')
  process.exit(1)
}
const sql = neon(databaseUrl)

const singletons: [string, unknown][] = [
  ['settings', DEFAULT_WEDDING_SETTINGS],
  ['venue', DEFAULT_VENUE],
  ['gift', DEFAULT_GIFT_SETTINGS],
]
for (const [key, value] of singletons) {
  await sql.query(
    `INSERT INTO wedding_singletons (key, data) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING`,
    [key, JSON.stringify(value)]
  )
}
// Backfill settings created before the blessing message became editable.
await sql.query(
  `UPDATE wedding_singletons SET data = data || jsonb_build_object('blessingMessageKm', $1::text)
   WHERE key = 'settings' AND NOT data ? 'blessingMessageKm'`,
  [DEFAULT_WEDDING_SETTINGS.blessingMessageKm]
)

const [{ count: programCount }] = await sql.query(`SELECT count(*)::int AS count FROM wedding_programs`)
if (programCount === 0) {
  await sql.query(
    `INSERT INTO wedding_programs (id, sort_order, data)
     SELECT item->>'id', COALESCE((item->>'sortOrder')::int, 0), item FROM jsonb_array_elements($1::jsonb) AS item
     ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify(DEFAULT_PROGRAMS)]
  )
}
const [{ count: mediaCount }] = await sql.query(`SELECT count(*)::int AS count FROM wedding_media`)
if (mediaCount === 0) {
  await sql.query(
    `INSERT INTO wedding_media (id, media_type, sort_order, data)
     SELECT item->>'id', COALESCE(item->>'mediaType', 'gallery'), COALESCE((item->>'sortOrder')::int, 0), item
     FROM jsonb_array_elements($1::jsonb) AS item ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify(DEFAULT_GALLERY_MEDIA)]
  )
}

console.log('Database schema and default wedding content are in place.')
console.log(process.env.ADMIN_EMAIL ? `Admin ensured for ${process.env.ADMIN_EMAIL}.` : 'ADMIN_EMAIL/ADMIN_PASSWORD not set: no admin account created.')
