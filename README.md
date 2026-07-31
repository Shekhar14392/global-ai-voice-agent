# Global AI Voice Sales Agent — Deployment Guide

This is a complete, working codebase for the platform: multi-tenant CRM,
AI outbound voice calling (Twilio + OpenAI Realtime), lead capture from
Instagram/Facebook/WhatsApp/website, admin panel, billing, and audit logs.

**Nothing here is deployed yet.** Deploying requires accounts and credentials
tied to *your* business (Twilio number, OpenAI billing, Meta app review,
etc.) — no one, including an AI, can create those on your behalf. This guide
gets you from "code on disk" to "live system" in the fewest steps possible.

Total setup time: roughly 2–4 hours of clicking through provider dashboards,
plus 3–10 business days waiting on Meta's app review for Instagram/Facebook
Lead Ads and WhatsApp Business API approval (you can launch website-based
lead capture immediately while that's pending).

---

## 0. What you'll need accounts for

| Service | Why | Approval time |
|---|---|---|
| Supabase | Postgres database | Instant |
| Render | Backend + voice-bridge hosting | Instant |
| Vercel | Frontend hosting | Instant |
| Clerk | Authentication | Instant |
| OpenAI | AI voice + summaries (needs billing enabled) | Instant |
| Twilio | Phone calls + WhatsApp | Instant (number purchase) |
| Stripe | Billing your customers | Instant |
| Meta Developers | Instagram + Facebook Lead Ads | **3–10 business days** (app review) |
| Meta WhatsApp Business | WhatsApp lead capture + follow-ups | **Days**, needs business verification |
| Google Cloud | Calendar scheduling | Instant (OAuth consent screen) |

---

## 1. Database (Supabase) — 10 minutes

1. Create a project at supabase.com.
2. Open the SQL Editor → paste the contents of `backend/src/db/schema.sql` → Run.
3. Copy your connection string (Settings → Database) into `DATABASE_URL`.
4. Create your first org and user manually via SQL Editor:
   ```sql
   insert into orgs (name) values ('My Company') returning id;
   -- copy the returned id, then:
   insert into users (org_id, auth_provider_id, email, role)
   values ('<org_id>', '<clerk_user_id>', 'you@company.com', 'owner');
   ```
   (You'll get your `clerk_user_id` after step 2 below.)

## 2. Auth (Clerk) — 10 minutes

1. Create an application at clerk.com.
2. Copy the publishable key and secret key into the frontend `.env`.
3. Copy the JWKS URL and Issuer into the backend `.env`.
4. Sign up once through your deployed frontend's `/register` page, then
   grab your user ID from the Clerk dashboard to finish step 1.4 above.

## 3. Backend + Voice Bridge (Render) — 15 minutes

1. Push this repo to GitHub.
2. In Render, "New → Blueprint", point it at your repo — it will read
   `render.yaml` and create both the backend and voice-bridge services.
3. Fill in the environment variables flagged `sync: false` in the Render
   dashboard for each service (see `.env.example` in each folder for the
   full list).
4. Once both are live, note their URLs — you'll need them for cross-references
   (`VOICE_BRIDGE_URL`, `BACKEND_PUBLIC_URL`, `BACKEND_INTERNAL_URL`).

## 4. Frontend (Vercel) — 10 minutes

1. In Vercel, "Add New → Project", import the same repo, set root directory
   to `frontend`.
2. Add the environment variables from `frontend/.env.example`.
3. Deploy. This is your live website URL.

## 5. OpenAI — 5 minutes

1. Create an API key at platform.openai.com, enable billing.
2. Add it as `OPENAI_API_KEY` to **both** the backend and voice-bridge services.
3. Realtime API access may require your org to be on a paid tier — check
   platform.openai.com/docs for current eligibility.

## 6. Twilio — 20 minutes

1. Buy a phone number (Console → Phone Numbers).
2. Copy Account SID + Auth Token into the backend `.env`.
3. Set `TWILIO_FROM_NUMBER` to your purchased number.
4. For WhatsApp: apply for WhatsApp access under Messaging → Try WhatsApp,
   then follow Twilio's Business Profile approval flow.

## 7. Stripe — 15 minutes

1. Create products/prices for Starter/Pro/Enterprise plans.
2. Copy the price IDs into backend `.env`.
3. Add a webhook endpoint pointing to `https://<backend-url>/api/webhooks/stripe`,
   subscribed to `checkout.session.completed` and `customer.subscription.*`.
4. Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET`.

## 8. Google Calendar — 15 minutes

1. Create a project in Google Cloud Console, enable the Calendar API.
2. Configure an OAuth consent screen and create OAuth 2.0 credentials.
3. Run the standard OAuth flow once (authorize your own calendar) to get a
   refresh token — the simplest way is Google's OAuth Playground
   (developers.google.com/oauthplayground) with your client ID/secret.
4. Put the refresh token in `GOOGLE_REFRESH_TOKEN`.

## 9. Meta — Instagram + Facebook Lead Ads (3–10 business days)

1. Create an app at developers.facebook.com.
2. Add the "Webhooks" and "Lead Ads" products.
3. Set your webhook callback URL to `https://<backend-url>/api/webhooks/meta`
   with the verify token matching `META_VERIFY_TOKEN`.
4. Submit for App Review requesting `leads_retrieval` and
   `pages_manage_ads` permissions. **This is a manual Meta review — nothing
   here can skip or speed it up.**
5. Until approved, your website and WhatsApp lead capture already work fully.

## 10. WhatsApp Business Cloud API

1. Under the same Meta app, add the "WhatsApp" product.
2. Set the webhook URL to `https://<backend-url>/api/webhooks/whatsapp`
   with verify token `WHATSAPP_VERIFY_TOKEN`.
3. Business verification is required before you can message non-test numbers —
   this is Meta's process, done in Meta Business Manager.

---

## Testing the AI call flow end-to-end

1. Submit the `/book-demo` form on your live frontend with your own phone number.
2. Within a few seconds you should get a call — the AI will open by
   identifying itself as an AI assistant (this is hardcoded in
   `voice-bridge/src/server.js` and should not be removed).
3. After the call ends, check `/dashboard` — the lead, transcript, and
   AI-generated summary should all appear within about 10–20 seconds.

## Security notes (already implemented, verify before going live)

- Row-Level Security policies enforce per-org data isolation (`schema.sql`).
- All dashboard/admin routes require a valid Clerk JWT (`middleware/auth.js`).
- Admin routes additionally require `owner`/`admin` role (RBAC).
- Every admin action is written to `audit_logs`.
- Stripe and Twilio webhooks should be signature-verified in production —
  the Stripe handler already does this; add Twilio's `validateRequest()`
  before trusting webhook bodies at scale.
- This is a functioning starting point, not a substitute for a security
  review — get one before handling real customer PII and payment data at scale.

## Legal note

Outbound AI calling is regulated in most countries (e.g. TCPA in the US).
The consent checkbox on `/contact` and `/book-demo`, and the mandatory AI
disclosure at the start of every call, are there to help — they are not a
substitute for your own legal review of applicable telemarketing law in
each region you operate in.
