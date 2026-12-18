# Archai Partners — نظام شركاء أراكي

A partner / referral system for Archai Solutions. Each partner gets a link and a code; leads that arrive through the link are recorded against that partner and then handed to the company on WhatsApp.

نظام شركاء أراكي: كل شريك له لينك وكود، والليد بيتسجل باسمه قبل ما يتفتح واتساب الشركة.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript — one project, deploys to Vercel as a single app.
- Postgres. `DATABASE_URL` (Neon / Supabase / Vercel Postgres) in production; with no `DATABASE_URL` the app runs on a bundled local Postgres (PGlite) stored in `.data/` so you can preview it with zero setup.
- Arabic-first UI (RTL) with an English option, light/dark/system themes, responsive from 360px up.

## Run locally

```bash
npm install
cp .env.example .env.local     # set AUTH_SECRET (openssl rand -hex 32)
npm run demo:seed              # local preview data + admin@archai.local / archai1234
npm run dev
```

Open http://localhost:3000 — the first run redirects to `/setup` if there are no accounts.

## Deploy to Vercel

1. Import the repo, framework preset **Next.js**, no extra build settings.
2. Add env vars: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_SITE_URL`.
3. The schema is created automatically on the first request.
4. Open the deployment, it sends you to `/setup` to create the first admin.

## Routes

| Route | Who | What |
| --- | --- | --- |
| `/` | public | Landing page |
| `/r/[code]` | public | Partner lead page: explain the idea first (recorded lead) or go straight to WhatsApp |
| `/login` | all | Sign in |
| `/setup` | public, only while there are no accounts | Create the first admin |
| `/dashboard` | admin + partner | Overview, referral link, recent leads |
| `/dashboard/leads` | admin + partner | Leads (partners see only their own: name, phone, status) |
| `/dashboard/partners` | admin | Add / pause / delete partners, copy links and codes |
| `/dashboard/team` | admin | Add admins, pause them |

## How a lead flows

1. Admin adds a partner (name, phone, optional email). The system generates the code and the link `/r/<code>`.
2. The partner shares the link.
3. On the lead page the client picks **tell us the idea** (name, phone, optional description) or **WhatsApp now**.
4. In the explain path the lead is inserted first; only then the WhatsApp handoff opens. If saving fails, no handoff happens.
5. Both paths open `wa.me` with a prefilled message that starts with the partner's name, phone and code, then the lead's name, phone and description (Arabic by default, English when the page is in English).

## Permissions

- **Admin**: everything — all partners, all leads, statuses, admins.
- **Partner**: sees only the leads that came through their own link (name, phone, status). No editing, no access to other partners.

## Notes / limits

- Sessions are signed cookies; passwords are scrypt-hashed.
- The public lead form is rate-limited in memory (8 submissions per IP per 10 minutes) — fine for a single instance, replace with a shared store if you scale out.
- "WhatsApp now" does not create a lead row, since the client gives no details; those leads arrive as a WhatsApp message with the partner code. Add them from the dashboard when needed.
- `npm run demo:seed` inserts preview data and must never run against production.
