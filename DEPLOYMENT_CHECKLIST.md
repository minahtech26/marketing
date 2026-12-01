# Production deployment checklist

## 1. Supabase

- Create the production Supabase project.
- Set the production URL and anon key in Vercel.
- Apply migrations in lexical order from `supabase/migrations/`:
  - `202611280001_phase3_core_schema.sql`
  - `202611280002_phase4_anonymous_interactions.sql`
  - `202611280003_phase5_auth_profiles.sql`
  - `202611280004_phase6_publishing.sql`
  - `202611280005_phase7_analytics_settings.sql`
  - `202611280006_phase8_admin.sql`
  - `202611280007_phase9_promotions_payments.sql`
  - `202611280008_phase10_notifications.sql`
- Never deploy `SUPABASE_SERVICE_ROLE_KEY` to browser-visible environment variables.
- Configure public and owner-only storage buckets and test MIME/size policies.
- Run pgTAP tests with `npm run supabase:test` when a local stack or test database is available.

## 2. Authentication

- Enable email/password authentication.
- Enable Google OAuth and configure the production callback.
- Add production redirect URLs for:
  - `/auth/callback`
  - `/reset-password`
- Configure sender, confirmation, and password-reset email templates.

## 3. Razorpay

- Create Razorpay production credentials.
- Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` only on the server.
- Configure `/api/promotions/webhook` as the webhook URL.
- Set `RAZORPAY_WEBHOOK_SECRET` to the provider webhook secret.
- Test captured, failed, cancelled, and refunded events.
- Verify duplicate webhook events do not activate a promotion twice.

## 4. Notifications

- Configure Resend or replace the provider behind `src/app/api/notifications/email/process/route.ts`.
- Set `NOTIFICATION_FROM_EMAIL` to a verified sender/domain.
- Set a high-entropy `NOTIFICATION_PROCESS_SECRET`.
- Schedule repeated queue processing with a production cron/service.
- Never place the notification process secret in browser code.

## 5. Vercel

- Set `NEXT_PUBLIC_SITE_URL` to the canonical production origin.
- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Set all server-only credentials in Vercel environment variables.
- Deploy the `main` branch and verify build output.
- Add the custom domain and HTTPS redirect.

## 6. Validation

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- `npm run test:e2e`
- Test public visitor, advertiser, admin, and payment journeys in separate browser sessions.
- Review Supabase RLS with anonymous, advertiser, and admin identities.
- Review security headers and robots/sitemap behavior.
- Check mobile, tablet, laptop, and desktop layouts.

## 7. Release

- Create a database backup.
- Apply migrations.
- Smoke-test public pages before enabling paid traffic.
- Confirm error monitoring and logs.
- Confirm no service-role or provider secrets appear in client bundles.
