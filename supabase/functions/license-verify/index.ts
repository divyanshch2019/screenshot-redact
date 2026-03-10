// This endpoint has been superseded by license-activate and license-validate.
// It remains deployed to avoid breaking any in-flight requests, but all calls
// are rejected with 410 Gone.

import { corsHeaders } from '../_shared/cors.ts'

Deno.serve((req: Request) => {
  const cors = corsHeaders(req)

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors })
  }

  return new Response(JSON.stringify({ error: 'DEPRECATED_ENDPOINT' }), {
    status: 410,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
})
