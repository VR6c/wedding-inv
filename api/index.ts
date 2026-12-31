import { requireAdmin } from './_lib/auth.js'
import { database } from './_lib/db.js'
import { errorResponse, json } from './_lib/http.js'
import { adminRoutes, publicRoutes } from './_lib/routes.js'

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const route = `${request.method} ${url.searchParams.get('op') || ''}`
  const ctx = { db: await database(), request, url }

  const publicHandler = publicRoutes[route]
  if (publicHandler) return publicHandler(ctx)

  requireAdmin(request)
  const adminHandler = adminRoutes[route]
  return adminHandler ? adminHandler(ctx) : json({ error: 'API operation not found.' }, 404)
}

export default {
  async fetch(request: Request): Promise<Response> {
    try {
      return await handle(request)
    } catch (error) {
      return errorResponse(error)
    }
  },
}
