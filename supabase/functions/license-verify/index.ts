// This endpoint has been superseded by license-activate and license-validate.
// It remains deployed to avoid breaking any in-flight requests, but all calls
// are rejected with 410 Gone.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://pixelcloak.app',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}

Deno.serve((req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  return new Response(JSON.stringify({ error: 'DEPRECATED_ENDPOINT' }), {
    status: 410,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
})
