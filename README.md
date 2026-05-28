# Multi-Tenant SaaS Starter

Production-oriented boilerplate for B2B SaaS: **Next.js 15 (App Router)**, **TypeScript**, **Tailwind**, **shadcn-style UI**, **Supabase Auth + Postgres**, **Prisma**, **Stripe subscriptions**, **TanStack Query**, **Zod**, and **React Hook Form**.

The experience is modeled after modern workspace products (Notion / Linear / Slack): sidebar navigation, organization switcher, command palette (**⌘K**), dark mode, toasts, role-aware team tooling, plus an AI workspace layer.

## Features

| Area | Details |
|------|---------|
| **Auth** | Email/password, Google OAuth (configure in Supabase), forgot password, middleware guards, cookie-backed sessions via `@supabase/ssr`. |
| **Multi-tenant orgs** | Many orgs per user; HTTP-only `active_org_id` cookie; Prisma models: `users`, `organizations`, `memberships`, `invites`, `subscriptions`, `activity_logs`, `api_keys`. |
| **RBAC** | Roles: `owner`, `admin`, `member`. Central permission map in `src/lib/rbac.ts`; enforced in server actions. |
| **Invites** | Tokenized invites, expiry, accept flow at `/invite/[token]`, cancel from team page. |
| **AI assistant** | `/dashboard/assistant` with streaming chat responses (SSE), conversation history (`ai_chats`, `ai_messages`), markdown output, and workspace-aware context. |
| **AI summaries + email** | Activity summary generation on `/dashboard/activity` and AI email generation on `/dashboard/emails` with tone selection, copy, and regenerate actions. |
| **RAG documents** | Upload PDF/TXT/MD in `/dashboard/documents`, chunk + embed + retrieval, then ask questions with citation snippets. |
| **Realtime + notifications** | Supabase Realtime for live activity/notification updates, notification center with unread badges, mark-read actions, and org event notifications. |
| **Storage** | Supabase Storage integration for `avatars`, `documents`, and `workspace-assets` buckets. |
| **Analytics** | `/dashboard/analytics` with activity trends, member engagement charts, and AI-oriented recommendations. |
| **Stripe** | Checkout, customer portal, webhooks (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`), plan-aware **Free (max 3 members)** vs **Pro/Enterprise (unlimited)**. |
| **Dashboard** | `/dashboard`, `/dashboard/assistant`, `/dashboard/analytics`, `/dashboard/documents`, `/dashboard/emails`, `/dashboard/team`, `/dashboard/billing`, `/dashboard/settings`, `/dashboard/onboarding`, activity feed. |
| **Security** | Server actions + Zod; optional **RLS** SQL in `supabase/migrations/`; rate limiting helper + `/api/health` demo; secrets only on server. |

## Quick start

### 1. Install

```bash
cp .env.example .env
npm install
```

Fill `.env` with real Supabase and database values (see below). Without `NEXT_PUBLIC_SUPABASE_*`, middleware skips auth (useful only for static checks); the app expects real values locally.

### 2. Supabase project

1. Create a project at [https://supabase.com](https://supabase.com).
2. **Auth → URL configuration**: add `http://localhost:3000/auth/callback` (and production URL later).
3. Enable **Email** provider; optionally enable **Google** and add OAuth client IDs.
4. **Project Settings → Database**: copy **URI** strings:
   - **Transaction pooler** → `DATABASE_URL` (usually port **6543**).
   - **Direct** → `DIRECT_URL` (usually port **5432**).
5. After saving `.env`, run **`npm run check:db-url`** — it prints host/port (not your password). Ports should be **6543** and **5432**. If you see **P1013 invalid port**, your password likely contains **`:`** or **`@`** — [URL-encode](https://www.urlencoder.org/) those characters in the password part, or reset the DB password to letters and numbers only.

### 3. Database

```bash
npm run check:db-url
npx prisma migrate deploy
# or during development:
npx prisma migrate dev
```

Optional: apply Row Level Security policies from `supabase/migrations/20250512000001_rls.sql` in the Supabase SQL editor (recommended if you expose PostgREST/Realtime to end users). The Next.js server uses Prisma with your connection string (typically **service role / direct** for migrations and app writes).

### 4. Realtime + storage bootstrap (Supabase)

After DB schema is applied, run:

```sql
-- scripts/supabase-ai-setup.sql
alter publication supabase_realtime add table activity_logs;
alter publication supabase_realtime add table notifications;
```

And create storage buckets (SQL or Dashboard):
- `avatars` (public)
- `documents` (private)
- `workspace-assets` (private)

You can use the ready script at `scripts/supabase-ai-setup.sql`.

### 5. Stripe

1. Create **Products** with recurring prices for **Pro** and **Enterprise**.
2. Set `STRIPE_PRICE_PRO` and `STRIPE_PRICE_ENTERPRISE` to those price IDs.
3. For local webhooks, use `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and set `STRIPE_WEBHOOK_SECRET` from the CLI output.
4. In production, add the HTTPS webhook endpoint in the Stripe dashboard with the same secret.

### 6. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign up, create a workspace, and explore:
- `/dashboard/assistant` for AI chat
- `/dashboard/activity` for AI summary
- `/dashboard/emails` for generated emails
- `/dashboard/documents` for RAG upload + Q&A

### Optional seed

If `SUPABASE_SERVICE_ROLE_KEY` is set, `npm run db:seed` can create a demo auth user and workspace via the Supabase Admin API. Default credentials (when creation succeeds) are printed in the console (`founder@example.com` / `password12345`). Re-run safely: existing users are detected.

## Environment variables

See `.env.example` for all keys. **Never** expose `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, or `STRIPE_WEBHOOK_SECRET` to the client.

For AI + email features, set:
- `GEMINI_API_KEY`
- `RESEND_API_KEY` (optional, enables real invite email sending)
- `RESEND_FROM_EMAIL` (recommended sender)

**Supabase pooler + Prisma:** If `DATABASE_URL` uses the host `*.pooler.supabase.com`, it must include **`pgbouncer=true`** in the query string (e.g. `?pgbouncer=true`). Otherwise you may see Postgres **`prepared statement "s0" does not exist`** (code 26000). Run `npm run check:db-url` — it warns if this is missing.

## Deployment (e.g. Vercel)

1. Push the repo and import it in Vercel.
2. Set all environment variables from `.env.example` for the **production** Supabase project and Stripe live keys.
3. Use `npm run build` as the build command; Prisma runs `postinstall` → `prisma generate`.
4. Run migrations against production (`prisma migrate deploy` in CI or a one-off job).
5. Point Stripe webhooks to `https://your-domain.com/api/webhooks/stripe`.
6. Add production URLs to Supabase Auth redirect allow list.

## Project structure (high level)

- `src/app` — App Router routes (marketing, auth, dashboard, invite, webhooks, auth callback).
- `src/features` — Feature modules (`auth`, `organizations`, `billing`, `ai`, `documents`, `analytics`, dashboard UI).
- `src/components/ui` — Reusable primitives (shadcn-style).
- `src/lib` — Supabase clients, Prisma, Stripe, RBAC, AI providers/guards/RAG, validation, rate limit, dashboard context.
- `prisma` — Schema + migrations + optional seed.
- `supabase/migrations` — RLS policies to run in Supabase SQL.

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Next.js dev server |
| `npm run build` / `start` | Production build & serve |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Prisma migrate (dev) |
| `npm run db:push` | Push schema (prototyping) |
| `npm run db:seed` | Optional demo data |
| `npm run db:studio` | Prisma Studio |
| `npm run check:db-url` | Validate Supabase DB URLs / ports |

## License

Use freely for internal products and client work. Add your own license file if you redistribute as a template.
