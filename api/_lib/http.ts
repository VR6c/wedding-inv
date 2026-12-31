import type { JsonRecord } from './db.js'

export class HttpError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  })
}

export function noContent(headers: HeadersInit = {}): Response {
  return new Response(null, { status: 204, headers })
}

export async function readBody(request: Request): Promise<JsonRecord> {
  try {
    return (await request.json()) as JsonRecord
  } catch {
    throw new HttpError('Invalid JSON request body.', 400)
  }
}

export function errorResponse(error: unknown): Response {
  const status = error instanceof HttpError ? error.status : 500
  const message = error instanceof Error ? error.message : 'Unexpected server error.'
  console.error('Wedding API error:', error)
  return json({ error: message }, status)
}
