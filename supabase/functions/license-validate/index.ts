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
      limiter: Ratelimit.slidingWindow(60, '60 s'),
    })
    const { success } = await ratelimit.limit(`validate:${env}:${ip}`)
    if (!success) return json({ valid: false, error: 'RATE_LIMITED' }, 429)
  } catch (err) {
    console.error('[license-validate] rate limit check failed:', err)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 400)
  }

  if (typeof body !== 'object' || body === null) {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 400)
  }

  const { activationToken, deviceId } = body as Record<string, unknown>

  if (typeof activationToken !== 'string' || activationToken.trim() === '') {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 400)
  }
  if (typeof deviceId !== 'string' || deviceId.trim() === '') {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 400)
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  try {
    // Step 1: Hash both credentials
    const tokenHash = await sha256hex(activationToken.trim())
    const deviceIdHash = await sha256hex(deviceId.trim())

    // Step 2: Find device matching token + device ID
    const { data: device, error: deviceError } = await supabase
      .from('license_devices')
      .select('id, license_id')
      .eq('activation_token_hash', tokenHash)
      .eq('device_id_hash', deviceIdHash)
      .eq('status', 'active')
      .single()

    // PGRST116 = no rows matched .single() — the device/token pair doesn't exist
    if (deviceError) {
      if (deviceError.code === 'PGRST116') return json({ valid: false, error: 'LICENSE_INVALID' }, 200)
      console.error('[license-validate] device lookup error:', deviceError)
      return json({ valid: false, error: 'INTERNAL_ERROR' }, 500)
    }
    if (!device) return json({ valid: false, error: 'LICENSE_INVALID' }, 200)

    // Step 3: Verify the linked license is still active
    const { data: license, error: licenseError } = await supabase
      .from('licenses')
      .select('plan, status')
      .eq('id', device.license_id)
      .single()

    if (licenseError) {
      if (licenseError.code === 'PGRST116') return json({ valid: false, error: 'LICENSE_INVALID' }, 200)
      console.error('[license-validate] license lookup error:', licenseError)
      return json({ valid: false, error: 'INTERNAL_ERROR' }, 500)
    }
    if (!license) return json({ valid: false, error: 'LICENSE_INVALID' }, 200)

    if (license.status === 'revoked') return json({ valid: false, error: 'LICENSE_REVOKED' }, 200)
    if (license.status === 'expired') return json({ valid: false, error: 'LICENSE_EXPIRED' }, 200)
    if (license.status !== 'active') return json({ valid: false, error: 'LICENSE_INVALID' }, 200)

    // Step 4: Update last_seen
    await supabase
      .from('license_devices')
      .update({ last_seen: new Date().toISOString() })
      .eq('id', device.id)

    return json({ valid: true, plan: license.plan }, 200)

  } catch (err) {
    console.error('[license-validate] unhandled exception:', err)
    return json({ valid: false, error: 'INTERNAL_ERROR' }, 500)
  }
})
