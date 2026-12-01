# Project progress

## Visual refresh — public discovery

- Reworked the public homepage into a vibrant discovery experience with a responsive hero, search CTA, real database-backed ad spotlights, category tiles, featured/trending/latest shelves, and an advertiser callout.
- Updated the shared palette, sticky responsive navigation, public ad cards, category cards, and Explore filters/results to use the violet, coral, orange, mint, lavender, and warm-cream visual system.
- Refined the Explore filter panel into a compact responsive search-and-filter control with clear labels and mobile-friendly grouping.
- Replaced the Explore hero's embedded filter form with hoverable, database-backed ad spotlights and category/trending shortcuts; moved the working search and filters into a distinct section below the hero.
- Converted homepage category tiles from a grid into a single horizontal, touch-scrollable row with snap points and a visible scroll indicator.
- Preserved Supabase data loading, filtering, pagination, anonymous likes, sharing, and view tracking; decorative hero copy is used only when there are no real ads to spotlight.
- Checked homepage and Explore at a narrow mobile viewport; the Explore heading fits without horizontal overflow.
- Validation after redesign: typecheck, lint, production build, and unit tests pass. Playwright E2E could not start because another Next.js dev server already owns the checkout's dev lock.

## Completed phases

### Phase 1 — Project initialization and UI foundation

- Initialized a Next.js App Router application with TypeScript, Tailwind CSS, and strict TypeScript checking.
- Installed Framer Motion, Lucide React, and Supabase client libraries.
- Established the visual tokens and typography using Plus Jakarta Sans and DM Sans.
- Added reusable controls, feedback components, navigation, modal/dialog, dropdown, toast, pagination, category, and advertisement cards.
- Added a responsive foundation landing screen and Supabase environment-variable template.
- Validation: `npm run typecheck`, `npm run lint`, and `npm run build` all pass.

### Phase 2 — Public homepage and advertisement discovery

- Implemented the public homepage, `/explore` discovery route, server-side filters, pagination, and `/advertisements/[slug]`.
- Added public Supabase RPC/query support for database-side sorting and aggregate metrics.
- Added metadata, canonical URL support, safe video embeds, CTAs, share actions, and related advertisements.

### Phase 3 — Supabase backend and database foundation

- Added a complete Phase 3 SQL migration for profiles, admin roles, businesses, categories, advertisements, media, interactions, saved ads, reports, promotions, payments, notifications, approvals, activity logs, and subscriptions.
- Added UUID keys, foreign keys, indexes, constraints, timestamps, categories seed data, and updated-at triggers.
- Added RLS policies for public approved content, advertiser ownership, admin-only authorization, private interactions, and frontend-controlled payment restrictions.
- Added secure profile creation, admin moderation RPC, advertiser update protection, public-safe advertisement and metrics views, ranking/count RPCs, and advertisement-media storage policies.
- Added browser/server Supabase client helpers and local Supabase CLI scripts.
- Added initial pgTAP migration structure tests.

### Phase 4 — Anonymous likes and interaction tracking

- Added an httpOnly, browser-based anonymous visitor identifier and short-lived session identifier.
- Added database-side like toggle/state RPCs, view deduplication RPC, click/share RPC, and per-minute database rate limits.
- Added `/api/interactions/like`, `/api/interactions/state`, `/api/interactions/view`, and `/api/interactions/click` route handlers.
- Added optimistic anonymous like controls for image and video cards, restored like state on mount, and detail-page view tracking through visibility detection.
- Added website, WhatsApp, and share click tracking hooks.
- Added `202611280002_phase4_anonymous_interactions.sql` and pgTAP interaction tests.
- Direct frontend writes remain blocked by RLS; interactions must use server-side RPC functions.

### Phase 5 — Authentication and advertiser registration

- Added email/password login and registration, Google OAuth initiation, forgot-password email requests, password reset, auth callback exchange, and logout.
- Added `/login`, `/register`, `/forgot-password`, `/reset-password`, `/advertise/onboarding`, `/dashboard`, and `/auth/callback`.
- Added server-side protected-route checks and Next.js Proxy optimistic session redirects.
- Added a three-step individual/business advertiser onboarding flow backed by the secure `upsert_advertiser_profile` RPC.
- Added business category, website, WhatsApp, contact email, location, and profile review fields.
- Added `202611280003_phase5_auth_profiles.sql` and pgTAP auth/onboarding tests.
- Public browsing routes remain registration-free.

### Phase 6 — Advertisement publishing and management

- Added the five-step image/social video publishing wizard with details, media upload, preview, draft, and moderation submission states.
- Added secure JPG/PNG/WebP banner uploads with MIME and 5 MB validation.
- Added YouTube, Instagram, Facebook, and fallback-thumbnail URL handling.
- Added create, edit, delete, duplicate, and rejected-ad resubmission operations through authenticated APIs.
- Added `/dashboard/advertisements`, `/dashboard/advertisements/new`, and `/dashboard/advertisements/[id]/edit`.
- Added secure create/update and duplicate database RPCs.
- Added public advertisement-media storage access and owner-only upload policies.
- Added `202611280004_phase6_publishing.sql` and pgTAP publishing tests.
- Approved advertisement edits are warned to re-enter moderation and the database trigger forces pending review for protected approved content.

### Phase 7 — Advertiser dashboard and analytics

- Added real advertiser overview totals for advertisements, approval states, views, likes, and CTA clicks.
- Added `/dashboard/analytics` with Recharts 30-day daily trends and advertisement comparison charts.
- Added best-performing advertisement metrics and engagement-rate summaries.
- Added `/dashboard/settings` for personal details, business details, logo, contact information, and password updates.
- Added a secure advertiser logo storage bucket with owner-only write policies.
- Added secure dashboard, time-series, comparison, and settings database RPCs that scope metrics to the authenticated advertiser.
- Added `202611280005_phase7_analytics_settings.sql` and pgTAP analytics/settings tests.

### Phase 8 — Administration and moderation

- Added `/admin` with platform totals, pending moderation, reports, categories, users, and business verification.
- Added server-side admin role checks and existing RLS-backed authorization.
- Added secure moderation, report resolution, category CRUD, account suspension/restoration, and business verification RPC/API operations.
- Added admin activity and approval audit records for moderation actions.
- Added `202611280006_phase8_admin.sql` and pgTAP administration tests.

### Phase 9 — Paid promotions and payment integration

- Added configurable Free, Starter, Growth, and Premium promotion packages.
- Added server-created Razorpay orders and server-side checkout verification.
- Added signed Razorpay webhook handling with duplicate-safe promotion activation.
- Added failed, cancelled, and refunded payment handling.
- Added `/dashboard/promotions`, package selection, paid checkout, and active-promotion status.
- Added sponsored labels and sponsored-first public feed ranking.
- Added promotion expiration, featured-placement cleanup, and admin package management.
- Added `202611280007_phase9_promotions_payments.sql` and pgTAP promotion/payment tests.
- **Razorpay integration is currently commented/disabled.** The payment, verification, and webhook endpoints return 503; no checkout script or paid activation UI is active. Database/package foundation and migration remain ready for key configuration.

### Phase 10 — Notifications and communication

- Added a protected `/dashboard/notifications` in-app notification center with unread counts and read-all/read-one actions.
- Added database notification triggers for advertisement approval, rejection, suspension, payment outcomes, and promotion lifecycle changes.
- Added a durable transactional email queue with pending/processing/sent/failed states.
- Added secret-protected email queue processing backed by Resend.
- Added notification bell to the advertiser and admin surfaces.
- Added `202611280008_phase10_notifications.sql` and pgTAP notification tests.

### Phase 11 — SEO, performance, and responsiveness

- Added root metadata, canonical/Open Graph/Twitter defaults, private-route noindex rules, Organization and advertisement JSON-LD.
- Added `/robots.txt`, dynamic `/sitemap.xml`, and `/manifest.webmanifest`.
- Added Next.js image formats, remote Supabase storage support, cache TTL, and security/cache headers.
- Added public-route cache hints while private APIs/admin/dashboard remain protected.
- The public discovery, detail, and auth/layout surfaces remain responsive and include loading/empty/error states.

## Pending features

- No application-development phases remain. Production release acceptance remains credential/environment-dependent.

### Phase 12 — Testing, security, and production deployment

- Added Vitest unit/component tooling and five passing initial tests.
- Added Playwright Chromium E2E tooling and three passing public-route tests.
- Added `vitest.config.ts`, `vitest.setup.ts`, `playwright.config.ts`, and `tests/e2e/public.spec.ts`.
- Added `/api/health`.
- Added `vercel.json` and `DEPLOYMENT_CHECKLIST.md`.
- Added package scripts for unit tests, E2E tests, and consolidated checks.
- Production dependency audit: passed with zero known vulnerabilities.
- Lint, strict typecheck, production build, unit tests, and public E2E tests: passed.
- Live Supabase migrations/RLS, Razorpay, Resend, OAuth, payment retry/replay, real mobile devices, Core Web Vitals, custom-domain TLS, and production account journeys remain to be verified by the owner with credentials and infrastructure.
- Razorpay code remains present as a disabled foundation and should not be re-enabled until `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and Supabase service credentials are provided.

## Phase 2 implementation notes

- Added the public homepage, category links, featured/trending/latest shelves, and advertiser entry page.
- Added `/explore` search, category/media filters, sorting, and server-rendered pagination.
- Added `/advertisements/[slug]` with dynamic metadata, safe supported-platform embeds, external CTAs, and related advertisements.
- Public data reads use the configured Supabase anon key and only request approved, published advertisements.
- Share actions use Web Share where supported and fall back to copying the URL.
- No placeholder advertisement or category records are rendered.
- Trending/most-viewed/most-liked rankings use anonymous aggregate counts and are currently capped at 1,000 candidate advertisements; Phase 3 should replace this with a database-side aggregate/ranking function before production.
- Anonymous likes and view writes remain Phase 4 work. The advertiser entry route remains informational until Phase 5 authentication is implemented.

## Known bugs

- Live advertisement browsing cannot be verified until a Supabase project and the Phase 3 schema/RLS policies are configured.
- Migration and RLS behavior could not be executed locally because Docker/Podman and a running local Supabase stack are unavailable.
- Phase 3 live role testing, storage testing, and migration application are pending project credentials and an available container runtime.
- Phase 4 browser deduplication and live aggregate counts are pending migration application and Supabase credentials.
- The interaction API smoke script needs a corrected HTTP status extraction script, though route compilation and production build succeeded.

## Database migrations

- `supabase/migrations/202611280001_phase3_core_schema.sql`
- `supabase/migrations/202611280002_phase4_anonymous_interactions.sql`
- `supabase/migrations/202611280003_phase5_auth_profiles.sql`
- `supabase/migrations/202611280004_phase6_publishing.sql`
- `supabase/migrations/202611280005_phase7_analytics_settings.sql`
- `supabase/migrations/202611280006_phase8_admin.sql`
- `supabase/migrations/202611280007_phase9_promotions_payments.sql`
- `supabase/migrations/202611280008_phase10_notifications.sql`
- No additional database migration is required for Phase 11.
- Migration status: created, but not applied or live-tested in this workspace.
- pgTAP tests: `supabase/tests/phase3_rls.test.sql`, `supabase/tests/phase4_interactions.test.sql`, `supabase/tests/phase5_auth.test.sql`, `supabase/tests/phase6_publishing.test.sql`, `supabase/tests/phase7_analytics.test.sql`, `supabase/tests/phase8_admin.test.sql`, `supabase/tests/phase9_promotions.test.sql`, and `supabase/tests/phase10_notifications.test.sql`; not executed because the local database stack is unavailable.

## Environment configuration

- Copy `.env.example` to `.env.local` and provide the Supabase project URL and public anon key when configuring the backend.
- Set `NEXT_PUBLIC_SITE_URL` to the canonical production origin to enable absolute advertisement canonical URLs.
- Configure Supabase Auth email templates and redirect URLs for `/auth/callback`, Google OAuth, and `/reset-password`.
- Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY`; never expose the secrets or service-role key in browser code.
- Configure `RESEND_API_KEY`, `NOTIFICATION_FROM_EMAIL`, and `NOTIFICATION_PROCESS_SECRET` for transactional email queue processing.
- Supabase CLI scripts: `npm run supabase:start`, `npm run supabase:stop`, `npm run supabase:status`, `npm run supabase:lint`, and `npm run supabase:test`.
- No Supabase project credentials are configured in this workspace.
- Never place a Supabase service-role key in client-visible environment variables.

## Testing status

- Initial scaffold generation succeeded.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run build`: passed; public routes are partially prerendered and stream request-time data.
- `npm run test`: passed; 3 test files and 5 unit/component tests.
- `npm run test:e2e`: passed; 3 Chromium public-route tests.
- `npm audit --omit=dev`: passed; 0 production vulnerabilities.
- Production-server smoke check: homepage, filtered explore page, advertiser entry, and advertisement detail route all returned HTTP 200 without Supabase credentials.
- Supabase CLI status/lint checks: blocked because Docker/Podman is not installed and no local database stack is running.
- Live database queries, migration application, moderation visibility, RLS, storage, and aggregate counts: not tested because no Supabase schema, credentials, or container runtime are configured.
- Anonymous like/view/click API behavior is compiled but not live-tested against Supabase.
- Email/password login, Google OAuth, password reset, protected routes, and advertiser onboarding are compiled but not live-tested against Supabase Auth or the applied migrations.
- Banner upload, publishing RPC, duplicate/delete/resubmit behavior, and protected management pages are compiled but not live-tested against Supabase.
- Analytics RPC aggregation, logo uploads, profile settings, and password updates are compiled but not live-tested against Supabase.
- Admin dashboard aggregation, moderation, report resolution, category management, account suspension, and verification actions are compiled but not live-tested against Supabase.
- Promotion checkout, signature verification, signed webhooks, refund handling, sponsored ranking, and package management are compiled but not live-tested against Razorpay or Supabase.
- Notification triggers, unread counts, read actions, and transactional email delivery are compiled but not live-tested against Supabase or Resend.
- SEO routes, manifest, robots, sitemap, structured data, and cache headers are implemented; live crawl, Core Web Vitals, mobile device, and Supabase sitemap data testing remain pending.
- Phase 12 live production acceptance is blocked by missing Supabase credentials, Docker/Podman runtime, Razorpay credentials, Resend configuration, OAuth redirect configuration, and deployment infrastructure.
