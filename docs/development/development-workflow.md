# Development Workflow

## Repository

Monorepo structure:

apps/
extension/
web/

packages/
shared/
ui/

supabase/
functions/
migrations/

## Development Order

1. Build marketing website
2. Build login system
3. Build license verification API
4. Integrate payment provider
5. Integrate extension verification
6. Add device management UI

## Deployment

Website:

Cloudflare Pages or Netlify

Backend:

Supabase

Payments:

Paddle