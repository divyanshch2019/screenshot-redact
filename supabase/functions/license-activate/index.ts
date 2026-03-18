import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Ratelimit } from 'https://esm.sh/@upstash/ratelimit@1'
import { Redis } from 'https://esm.sh/@upstash/redis@1'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

async function sha256hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return json({ error: 'METHOD_NOT_ALLOWED' }, 405)
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const env = Deno.env.get('ENVIRONMENT') ?? 'prod'
  try {
    const ratelimit = new Ratelimit({
      redis: new Redis({
        url: Deno.env.get('UPSTASH_REDIS_REST_URL')!,
        token: Deno.env.get('UPSTASH_REDIS_REST_TOKEN')!,
      }),
      limiter: Ratelimit.slidingWindow(10, '60 s'),
    })
    const { success } = await ratelimit.limit(`activate:${env}:${ip}`)
    if (!success) return json({ error: 'RATE_LIMITED' }, 429)
  } catch (err) {
    console.error('[license-activate] rate limit check failed:', err)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json({ error: 'LICENSE_INVALID' }, 400)
  }

  if (typeof body !== 'object' || body === null) {
    return json({ error: 'LICENSE_INVALID' }, 400)
  }

  const { licenseKey, deviceId, deviceName } = body as Record<string, unknown>

  if (typeof licenseKey !== 'string' || licenseKey.trim() === '') {
    return json({ error: 'LICENSE_INVALID' }, 400)
  }
  if (licenseKey.length > 32) {
    return json({ error: 'LICENSE_INVALID' }, 400)
  }
  if (typeof deviceId !== 'string' || deviceId.trim() === '') {
    return json({ error: 'LICENSE_INVALID' }, 400)
  }
  if (deviceId.length > 64) {
    return json({ error: 'LICENSE_INVALID' }, 400)
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  try {
    // Step 1: Hash license key and look up license
    const keyHash = await sha256hex(licenseKey.trim())

    const { data: license, error: licenseError } = await supabase
      .from('licenses')
      .select('id, plan, status, max_devices, license_key_last4')
      .eq('license_key_hash', keyHash)
      .single()

    if (licenseError || !license) {
      return json({ error: 'LICENSE_INVALID' }, 200)
    }

    if (license.status === 'revoked') return json({ error: 'LICENSE_REVOKED' }, 200)
    if (license.status === 'expired') return json({ error: 'LICENSE_EXPIRED' }, 200)
    if (license.status !== 'active') return json({ error: 'LICENSE_INVALID' }, 200)

    // Step 2: Hash device ID
    const deviceIdHash = await sha256hex(deviceId.trim())

    // Step 3: Generate new activation token
    const token = crypto.randomUUID()
    const tokenHash = await sha256hex(token)
    const now = new Date().toISOString()

    // Step 4: Check if this device is already registered on this license
    const { data: existingDevice } = await supabase
      .from('license_devices')
      .select('id')
      .eq('license_id', license.id)
      .eq('device_id_hash', deviceIdHash)
      .eq('status', 'active')
      .single()

    const safeDeviceName =
      typeof deviceName === 'string'
        ? deviceName.slice(0, 64).replace(/[<>"'&]/g, '')
        : null

    if (existingDevice) {
      // Known device — refresh token and last_seen
      await supabase
        .from('license_devices')
        .update({
          activation_token_hash: tokenHash,
          activation_token_issued_at: now,
          last_seen: now,
          device_id_last4: deviceId.trim().slice(-4),
          ...(safeDeviceName !== null ? { device_name: safeDeviceName } : {}),
        })
        .eq('id', existingDevice.id)

      return json({
        activationToken: token,
        plan: license.plan,
        licenseLast4: license.license_key_last4,
        maxDevices: license.max_devices,
      }, 200)
    }

    // Step 5: New device — count active slots
    const { count: activeCount } = await supabase
      .from('license_devices')
      .select('id', { count: 'exact', head: true })
      .eq('license_id', license.id)
      .eq('status', 'active')

    // Step 6: Reject if at device limit — owner must remove a device via their account
    if ((activeCount ?? 0) >= license.max_devices) {
      return json({ error: 'DEVICE_LIMIT_REACHED' }, 200)
    }

    // Step 7: Insert new device record
    const { error: insertError } = await supabase.from('license_devices').insert({
      license_id: license.id,
      device_id_hash: deviceIdHash,
      device_id_last4: deviceId.trim().slice(-4),
      device_name: safeDeviceName,
      activation_token_hash: tokenHash,
      activation_token_issued_at: now,
      status: 'active',
    })

    if (insertError) {
      console.error('[license-activate] insert failed:', insertError)
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    return json({
      activationToken: token,
      plan: license.plan,
      licenseLast4: license.license_key_last4,
      maxDevices: license.max_devices,
    }, 200)

  } catch {
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }
})
