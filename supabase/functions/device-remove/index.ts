import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

Deno.serve(async (req: Request) => {
  const cors = corsHeaders(req)

  function json(data: unknown, status: number): Response {
    return new Response(JSON.stringify(data), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    })
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const authHeader = req.headers.get('authorization')
  if (!authHeader) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  const userClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader, apikey: Deno.env.get('SUPABASE_ANON_KEY')! } } },
  )

  const { data: { user }, error: authError } = await userClient.auth.getUser()
  if (authError || !user) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  let deviceId: string
  try {
    const body = await req.json() as { deviceId?: unknown }
    if (typeof body.deviceId !== 'string' || !body.deviceId) {
      return json({ error: 'INVALID_REQUEST' }, 400)
    }
    deviceId = body.deviceId
  } catch {
    return json({ error: 'INVALID_REQUEST' }, 400)
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  try {
    // Verify the device belongs to a license owned by this user
    const { data: device, error: deviceError } = await admin
      .from('license_devices')
      .select('id, license_id, licenses!inner(user_id)')
      .eq('id', deviceId)
      .eq('status', 'active')
      .single()

    if (deviceError) {
      if (deviceError.code === 'PGRST116') return json({ error: 'NOT_FOUND' }, 404)
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }
    if (!device) return json({ error: 'NOT_FOUND' }, 404)

    const license = device.licenses as { user_id: string }
    if (license.user_id !== user.id) {
      return json({ error: 'FORBIDDEN' }, 403)
    }

    const { error: updateError } = await admin
      .from('license_devices')
      .update({ status: 'revoked' })
      .eq('id', deviceId)

    if (updateError) return json({ error: 'INTERNAL_ERROR' }, 500)

    return json({ ok: true }, 200)

  } catch {
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }
})
