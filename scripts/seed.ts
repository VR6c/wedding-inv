// Creates the schema and loads the default wedding content into the database in DATABASE_URL.
// Safe to re-run: existing rows are never overwritten. Run with `npm run seed`.
import api from '../api/index'

const response = await api.fetch(new Request('http://localhost/api?op=admin-session'))
if (!response.ok) {
  console.error('Seed failed:', response.status, await response.text())
  process.exit(1)
}
console.log('Database schema and default wedding content are in place.')
console.log(process.env.ADMIN_EMAIL ? `Admin ensured for ${process.env.ADMIN_EMAIL}.` : 'ADMIN_EMAIL/ADMIN_PASSWORD not set: no admin account created.')
