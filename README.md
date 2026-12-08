# Xurely TaskFlow

Developer-first durable AI execution infrastructure. Customers bring their own model accounts and pay their providers directly. Xurely charges for orchestration capacity and connected communication channels.

## Included in this foundation

- Next.js 16.5.1 App Router marketing site and pricing
- Supabase cookie-based Auth using `@supabase/ssr`
- Protected dashboard shell and health endpoint
- Initial multi-tenant schema for workspaces, members, projects, tasks, runs, provider connections, communication channels, notification preferences and audit events
- Row Level Security policies on every tenant-owned table
- Deploy configuration for Vercel

## Not live yet

This foundation does **not** yet include the durable worker, provider API adapters, encrypted credential vault, WhatsApp/Telegram webhook handlers, daily digest scheduler, billing, task execution or verified model-quota refresh detection. Those require backend implementation and provider credentials. The dashboard calls this out rather than pretending the integrations are live.

## Requirements

- Node.js 22+
- A dedicated Supabase project for TaskFlow
- A Vercel project connected to the repository

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Install the pinned dependencies and create the npm lockfile: `npm install`.
4. Run locally: `npm run dev`.
5. Check the app at `http://localhost:3000`.
6. Check health at `/api/health`.

## Supabase

Apply `supabase/migrations/20261208193722_taskflow_foundation.sql` and `supabase/migrations/20261208193743_taskflow_foreign_key_indexes.sql` only to a **dedicated TaskFlow project**, never to SutoHealth or another production database.

For a fresh Supabase project:
- Get the Project URL and publishable key from the Supabase Connect dialog.
- Apply the SQL migrations in order.
- Configure Auth email confirmation and redirect URLs for local and production domains.
- Keep all secret keys server-side. Never use `NEXT_PUBLIC_` for a Supabase secret key or model credentials.

The current app uses the Supabase SSR pattern with `getClaims()` to validate identity and cookie refresh in `proxy.ts`.

## Vercel deployment

1. Create a new Vercel project and import this repository.
2. Framework preset: Next.js.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the dedicated TaskFlow project.
4. Set the production domain after DNS is available.
5. Deploy and verify `/api/health`, `/login`, `/signup` and `/dashboard`.

A Vercel connection/deployment has not been created from this starter package.

## Initial product limits

| Plan | Projects | Concurrent executions | Members | Included channels | History |
|---|---:|---:|---:|---:|---:|
| Individual | 1 | 2 | 1 | 1 | 7 days |
| Professional | 5 | 10 | 3 | 1 | 30 days |
| Organization | 20 | 25 | 10 | 1 | 90 days |
| Organization Scale | 50 | 50 | 25 | 1 | 180 days |

Additional communication channels: **$5/month each**. Model usage is billed directly by the model provider.

## Suggested next implementation milestones

1. Create workspace onboarding and project CRUD.
2. Add encrypted BYOK provider credentials and provider test endpoints.
3. Add durable queue/worker with idempotency, checkpoints, retry scheduling and quota classification.
4. Add WhatsApp Cloud API and Telegram Bot API webhook adapters.
5. Add 7 AM timezone-aware daily digest and event notifications.
6. Add execution billing, plan enforcement, metering and audit review.
7. Add worker observability, abuse controls, quotas and operational runbooks.

## Security notes

- RLS is enabled on every table in the exposed public schema.
- Provider/channel credential columns are ciphertext placeholders only; encryption/decryption must be implemented server-side before accepting real credentials.
- Never expose a Supabase secret key or provider key to browser code.
- Validate ownership and authorization again in server handlers; UI visibility is not authorization.
