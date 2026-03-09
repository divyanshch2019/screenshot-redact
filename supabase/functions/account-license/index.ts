import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { decryptLicense } from '../_shared/crypto.ts'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://pixelcloak.app',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}

function json(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const authHeader = req.headers.get('authorization')
  if (!authHeader) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  const encryptionKey = Deno.env.get('LICENSE_ENCRYPTION_KEY')
  if (!encryptionKey) {
    console.error('Missing LICENSE_ENCRYPTION_KEY')
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }

  // Validate session token via user-scoped client
  const userClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader, apikey: Deno.env.get('SUPABASE_ANON_KEY')! } } },
  )

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser()

  if (authError || !user) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  // Use service role for database query — ownership is enforced by the user_id filter.
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  try {
    // Fetch the most recent active license — .single() fails when user has multiple licenses.
    const { data: license, error: licenseError } = await admin
      .from('licenses')
      .select('id, plan, license_key_last4, license_key_encrypted, status, max_devices, created_at')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (licenseError || !license) {
      return json({ error: 'No license found' }, 404)
    }

    // Decrypt the license key for the authenticated owner.
    // Returns null if the license predates encrypted storage.
    let licenseKey: string | null = null
    if (license.license_key_encrypted) {
      try {
        licenseKey = await decryptLicense(license.license_key_encrypted as string, encryptionKey)
      } catch {
        console.error('Failed to decrypt license key for user:', user.id)
        return json({ error: 'INTERNAL_ERROR' }, 500)
      }
    }

    // Fetch active devices for this license
    const { data: devices } = await admin
      .from('license_devices')
      .select('id, device_name, device_id_hash, last_seen')
      .eq('license_id', license.id)
      .eq('status', 'active')
      .order('last_seen', { ascending: false })

    const deviceList = (devices ?? []).map((d: { device_name: string | null; device_id_hash: string | null; last_seen: string }) => ({
      name: d.device_name,
      deviceLast4: d.device_id_hash ? d.device_id_hash.slice(-4) : null,
      lastSeen: d.last_seen,
    }))

    return json({
      plan: license.plan as string,
      licenseKey,
      licenseLast4: license.license_key_last4 as string,
      status: license.status as string,
      maxDevices: license.max_devices as number,
      purchasedAt: license.created_at as string,
      activeDevices: deviceList.length,
      devices: deviceList,
    }, 200)

  } catch {
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }
})
