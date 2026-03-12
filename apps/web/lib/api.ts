// Centralised API base URL.
// Set NEXT_PUBLIC_API_BASE_URL to the Supabase project URL.
// Custom domains (api.pixelcloak.app) are deferred until launch (paid plan required).
//   dev:  https://piogbhhcpvqfybtbvdoi.supabase.co
//   prod: https://uslwvsggmnmnpycrcjjx.supabase.co
//
// All edge function calls go through:  ${API_BASE_URL}/functions/v1/<function-name>

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? ''

// Supabase anon key — required as the `apikey` header on all edge function calls.
// The Supabase gateway rejects requests that omit this header even when a valid
// user JWT is present in the Authorization header.
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  ''

/**
 * Authenticated fetch helper for edge function calls.
 * Throws an Error whose message is the HTTP status code on non-2xx responses
 * so callers can branch on specific codes (e.g. "404" → no-license state).
 */
export async function apiFetch<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: SUPABASE_ANON_KEY,
    },
  })
  if (!res.ok) throw new Error(String(res.status))
  return res.json() as Promise<T>
}

export async function apiPost<T>(path: string, token: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(String(res.status))
  return res.json() as Promise<T>
}

export async function apiPatch<T>(path: string, token: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(String(res.status))
  return res.json() as Promise<T>
}
