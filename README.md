# Archai Partners

A responsive React + Supabase referral tracking MVP for Archai Solutions.

## What's included
- Public landing page and partner login.
- Referral page at `/ref/:slug` with lead capture before WhatsApp redirect.
- Partner dashboard showing only their own referrals.
- Admin dashboard to create/pause partners, view all leads and update lead status.
- WhatsApp message prefilled with the lead details, partner name and referral code.
- Demo mode with local browser storage so you can inspect the full UI immediately.
- Supabase schema, RLS policies and Edge Functions for production lead/partner creation.

## 1. Run the demo locally
Requirements: Node.js 20+.

```bash
npm install
cp .env.example .env
npm run dev
```

The project defaults to demo mode (`VITE_DEMO_MODE=true`).

Demo logins:
- Admin: `admin@archai.local` / `admin123`
- Partner: `ahmed@example.com` / `partner123`
- Second partner: `mariam@example.com` / `partner123`

Demo data is stored in the browser's localStorage. It is for preview only, not production.

## 2. Connect Supabase
1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL Editor.
3. Create your admin user in Supabase Authentication.
4. Copy that user's UUID and run the admin promotion SQL at the bottom of `schema.sql`.
5. Deploy the Edge Functions:
   ```bash
   supabase functions deploy create-lead
   supabase functions deploy create-partner
   ```
6. Set the frontend environment variables:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_WHATSAPP_NUMBER=201036828698
   VITE_DEMO_MODE=false
   ```
7. Add Edge Function secrets (Supabase Dashboard > Edge Functions > Secrets):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
8. Add your first partners through the Admin > Partners page. Set a temporary password in the Add Partner form and share it with the partner securely. For production onboarding, replace this with an invitation / password-setup email flow.

## 3. Deploy frontend
Build with `npm run build`, then deploy the `dist` folder to Vercel or Netlify. Add a rewrite so client-side routes resolve to `index.html` (Vercel usually detects Vite automatically).

## Important behavior / current MVP boundaries
- A referral lead is stored before redirecting to WhatsApp. If saving fails, the visitor is not redirected.
- WhatsApp opens with a prefilled message; the visitor must press Send manually. `wa.me` cannot send automatically.
- Duplicate phone numbers are blocked by a unique database index in the initial implementation. For production, decide whether a repeat inquiry should be assigned to the first partner, rejected, or handled by admin review.
- The public referral form asks for name, phone, service and optional project description.
- Partner referral URL format: `https://YOUR_DOMAIN/ref/PARTNER_SLUG`.
- Commission calculation, payouts, discount milestones, email invitations/password reset, analytics and QR codes are intentionally not part of this first MVP.
- Demo mode is not secure and must never be used with real customer information.
- Before production, review the RLS policies and add rate limiting / CAPTCHA to the public lead form to reduce spam.

## Project structure
```
src/
  App.tsx
  lib/
    demo.ts
    supabase.ts
    types.ts
  styles.css
supabase/
  schema.sql
  functions/
    create-lead/index.ts
    create-partner/index.ts
```
