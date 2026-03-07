import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

async function sha256hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function generateActivationToken(): string {
  const arr = new Uint8Array(32)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

function featuresForPlan(plan: string) {
  const isPro = plan === 'pro'
  return {
    unlimitedDownloads: isPro,
    customRegex: isPro,
    advancedDetection: isPro,
    customShortcut: isPro,
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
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

  const { licenseKey, activationToken, deviceId, deviceName, extensionVersion } =
    body as Record<string, unknown>

  if (typeof deviceId !== 'string' || deviceId.trim() === '') {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 400)
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  // Route by which credential was provided
  const hasLicenseKey = typeof licenseKey === 'string' && licenseKey.trim() !== ''
  const hasActivationToken = typeof activationToken === 'string' && activationToken.trim() !== ''

  if (!hasLicenseKey && !hasActivationToken) {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 400)
  }

  try {
    if (hasActivationToken) {
      return await handleModeB(supabase, activationToken as string, deviceId)
    }
    return await handleModeA(
      supabase,
      licenseKey as string,
      deviceId,
      deviceName,
      extensionVersion,
    )
  } catch {
    return json({ valid: false, error: 'INTERNAL_ERROR' }, 500)
  }
})

// ─── Mode A: First activation with licenseKey ────────────────────────────────

async function handleModeA(
  supabase: ReturnType<typeof createClient>,
  licenseKey: string,
  deviceId: string,
  deviceName: unknown,
  extensionVersion: unknown,
): Promise<Response> {
  // Step 1: Hash license key and look up license
  const licenseKeyHash = await sha256hex(licenseKey.trim())

  const { data: license, error: licenseError } = await supabase
    .from('licenses')
    .select('id, plan, status, max_devices')
    .eq('license_key_hash', licenseKeyHash)
    .single()

  if (licenseError || !license) {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 200)
  }

  if (license.status !== 'active') {
    if (license.status === 'revoked') return json({ valid: false, error: 'LICENSE_REVOKED' }, 200)
    if (license.status === 'expired') return json({ valid: false, error: 'LICENSE_EXPIRED' }, 200)
    return json({ valid: false, error: 'LICENSE_INVALID' }, 200)
  }

  // Step 2: Hash device ID and check if device is already registered
  const deviceIdHash = await sha256hex(deviceId.trim())

  const { data: existingDevice } = await supabase
    .from('license_devices')
    .select('id')
    .eq('license_id', license.id)
    .eq('device_id_hash', deviceIdHash)
    .eq('status', 'active')
    .single()

  // Step 3: Generate fresh activation token
  const newToken = generateActivationToken()
  const newTokenHash = await sha256hex(newToken)
  const now = new Date().toISOString()

  if (existingDevice) {
    // Known device — refresh last_seen and issue new activation token
    await supabase
      .from('license_devices')
      .update({
        last_seen: now,
        activation_token_hash: newTokenHash,
        activation_token_issued_at: now,
        ...(typeof extensionVersion === 'string' ? { extension_version: extensionVersion } : {}),
      })
      .eq('id', existingDevice.id)

    const { count } = await supabase
      .from('license_devices')
      .select('id', { count: 'exact', head: true })
      .eq('license_id', license.id)
      .eq('status', 'active')

    return json(
      {
        valid: true,
        plan: license.plan,
        activationToken: newToken,
        device: {
          status: 'active',
          slotsUsed: count ?? 1,
          maxDevices: license.max_devices,
        },
        features: featuresForPlan(license.plan),
        reverifyAfterSeconds: 86400,
      },
      200,
    )
  }

  // Step 4: New device — rotate if slots full
  const { count: activeCount } = await supabase
    .from('license_devices')
    .select('id', { count: 'exact', head: true })
    .eq('license_id', license.id)
    .eq('status', 'active')

  const slotsUsed = activeCount ?? 0

  if (slotsUsed >= license.max_devices) {
    // Automatic rotation: revoke the oldest active device to make room.
    // Users never see a hard limit error — the new device silently replaces the oldest slot.
    const { data: oldest } = await supabase
      .from('license_devices')
      .select('id')
      .eq('license_id', license.id)
      .eq('status', 'active')
      .order('first_seen', { ascending: true })
      .limit(1)
      .single()

    if (oldest) {
      await supabase.from('license_devices').update({ status: 'revoked' }).eq('id', oldest.id)
    }
  }

  // Step 5: Activate new device with activation token
  await supabase.from('license_devices').insert({
    license_id: license.id,
    device_id_hash: deviceIdHash,
    device_name: typeof deviceName === 'string' ? deviceName : null,
    extension_version: typeof extensionVersion === 'string' ? extensionVersion : null,
    activation_token_hash: newTokenHash,
    activation_token_issued_at: now,
    status: 'active',
  })

  const finalSlotsUsed =
    slotsUsed >= license.max_devices ? license.max_devices : slotsUsed + 1

  return json(
    {
      valid: true,
      plan: license.plan,
      activationToken: newToken,
      device: {
        status: 'active',
        slotsUsed: finalSlotsUsed,
        maxDevices: license.max_devices,
      },
      features: featuresForPlan(license.plan),
      reverifyAfterSeconds: 86400,
    },
    200,
  )
}

// ─── Mode B: Startup verification with activationToken ───────────────────────

async function handleModeB(
  supabase: ReturnType<typeof createClient>,
  activationToken: string,
  deviceId: string,
): Promise<Response> {
  // Step 1: Hash both credentials
  const tokenHash = await sha256hex(activationToken.trim())
  const deviceIdHash = await sha256hex(deviceId.trim())

  // Step 2: Find the active device matching both hashes
  const { data: device, error: deviceError } = await supabase
    .from('license_devices')
    .select('id, license_id')
    .eq('activation_token_hash', tokenHash)
    .eq('device_id_hash', deviceIdHash)
    .eq('status', 'active')
    .single()

  if (deviceError || !device) {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 200)
  }

  // Step 3: Verify the linked license is still active
  const { data: license, error: licenseError } = await supabase
    .from('licenses')
    .select('id, plan, status, max_devices')
    .eq('id', device.license_id)
    .single()

  if (licenseError || !license) {
    return json({ valid: false, error: 'LICENSE_INVALID' }, 200)
  }

  if (license.status !== 'active') {
    if (license.status === 'revoked') return json({ valid: false, error: 'LICENSE_REVOKED' }, 200)
    if (license.status === 'expired') return json({ valid: false, error: 'LICENSE_EXPIRED' }, 200)
    return json({ valid: false, error: 'LICENSE_INVALID' }, 200)
  }

  // Step 4: Update last_seen
  await supabase
    .from('license_devices')
    .update({ last_seen: new Date().toISOString() })
    .eq('id', device.id)

  // Step 5: Return success (no new token issued — client reuses existing token)
  const { count } = await supabase
    .from('license_devices')
    .select('id', { count: 'exact', head: true })
    .eq('license_id', license.id)
    .eq('status', 'active')

  return json(
    {
      valid: true,
      plan: license.plan,
      device: {
        status: 'active',
        slotsUsed: count ?? 1,
        maxDevices: license.max_devices,
      },
      features: featuresForPlan(license.plan),
      reverifyAfterSeconds: 86400,
    },
    200,
  )
}
