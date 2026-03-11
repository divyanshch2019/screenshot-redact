const ALLOWED_ORIGINS = [
  'https://pixelcloak.app',
  'https://dev.pixelcloak.app',
  'https://pixelcloak-dev.netlify.app',
  'http://localhost:3000',
  'http://localhost:3001',
]

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    // Vary: Origin tells CDNs to cache separate responses per origin,
    // preventing a cached pixelcloak.app CORS header from being served to localhost.
    'Vary': 'Origin',
  }
}
