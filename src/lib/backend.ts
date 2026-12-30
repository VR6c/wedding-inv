const configuredApiBase = (import.meta.env.VITE_MONGODB_API_URL as string | undefined)?.trim()

// Production builds always use the /api function; demo mode is for local `vite` only.
export const isMongoConfigured = import.meta.env.PROD || Boolean(configuredApiBase)
export const apiBaseUrl = configuredApiBase?.replace(/\/$/, '') ?? '/api'

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error || `Request failed (${response.status}).`
  } catch {
    return `Request failed (${response.status}).`
  }
}

export async function apiRequest<T>(
  operation: string,
  init: RequestInit = {},
  query: Record<string, string> = {}
): Promise<T> {
  const url = new URL(apiBaseUrl, window.location.origin)
  url.searchParams.set('op', operation)
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value)

  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(url, { ...init, headers, credentials: 'same-origin' })
  if (!response.ok) throw new Error(await readError(response))
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
