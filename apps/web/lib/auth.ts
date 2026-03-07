import { supabase } from './supabase'

/**
 * Returns the current live Supabase access token, automatically refreshing
 * it if expired. Returns null if there is no valid session.
 *
 * Use this instead of reading `localStorage['sb-token']` directly — that
 * value is populated asynchronously by onAuthStateChange and can be stale
 * or missing on fast renders / expired sessions.
 */
export async function getAccessToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token ?? null
}
