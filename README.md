# Order Nest

Multi-tenant food ordering SaaS — any food business signs up, sets up its own store
(menu, pricing, branding basics), and gets a customer-facing ordering experience.
Orders land in that business's own admin dashboard in real time.

This is the v1 (web-only) scope: admin web app + customer web storefront, both in this
one app, deployed together. See the PRD for full context on phasing (v1 → v1.1 WhatsApp
ordering → v2 native apps).

## Stack

- **Backend:** Supabase (Postgres + Auth + Realtime), schema/RLS in `supabase/migrations/`
- **Frontend:** React + Vite + TypeScript + Tailwind CSS, React Router
- **Deploy target:** Netlify

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project, then apply `supabase/migrations/0001_init_schema.sql`
   (via the Supabase SQL editor, or `supabase db push` if using the CLI).

3. Copy `.env.example` to `.env` and fill in your project's URL and anon key:

   ```bash
   cp .env.example .env
   ```

4. Enable phone (SMS OTP) auth in Supabase Auth settings — this is the login method for
   both business admins and customers.

5. Run the dev server:

   ```bash
   npm run dev
   ```

## Project structure

- `src/pages/admin/` — admin dashboard, orders, menu, expenses, settings, onboarding
- `src/pages/storefront/` — customer-facing store browse/cart/checkout/order history,
  reached via `/store/:slug`
- `src/contexts/` — auth (phone OTP) and cart state
- `src/hooks/` — business resolution (by slug for customers, by admin membership for admins)
- `supabase/migrations/` — schema + Row Level Security policies (multi-tenant isolation
  by `business_id`)
- `src/types/database.ts` — hand-written to match the migration; regenerate with the
  Supabase CLI once a real project exists:

  ```bash
  supabase gen types typescript --project-id <ref> > src/types/database.ts
  ```

## What's scaffolded vs. still open

Done: schema + RLS, admin onboarding/login/dashboard/orders/menu/expenses/settings,
customer storefront browse/cart/checkout/order history/reorder, phone+OTP auth for both,
realtime order updates on the admin dashboard, and the margin/pricing-flags AI card
(no LLM, per PRD §7.5).

Not yet built: smart order-entry paste & parse (§7.3, needs an Edge Function calling the
Anthropic API), demand/customer-insight cards (§7.4/§7.6), and everything in v1.1+
(WhatsApp ordering, payments, native apps).
