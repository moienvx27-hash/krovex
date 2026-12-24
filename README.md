# KROVEX Messenger — Season 2

A Persian-first messaging web app. Season 2 is focused on making the existing messaging core reliable, mobile-friendly, and portfolio-ready before expanding the product surface.

## Current implementation inventory

The current web client contains these flows:

- Email/password sign-in and account creation through Supabase Auth.
- Username/password login UI and a server-side resolver draft on the Season 2 branch; production activation is pending deployment approval and verification.
- Conversation list with search and category filters.
- Direct conversation creation and group/channel creation through database RPCs.
- Text-message loading, chronological rendering, and sending.
- Supabase Realtime subscription for incoming messages and presence.
- Idempotent message insert recovery using a client-generated message ID.
- Private file upload/download flow for allowlisted image, document, audio, and video MIME types (50 MB client-side cap).
- Responsive mobile conversation drawer and four-item bottom navigation.

These are code-level inventory items, **not a claim that every flow has passed production acceptance tests**.

## Season 2 work recorded so far

Working branch: `season2/playwright-mobile-regression`

1. Updated Playwright's browser context to a 390×844 mobile viewport because the browser tests exercise the mobile drawer.
2. Added the Season 2 branch pattern to the Playwright workflow push trigger.
3. Applied the Season 2 midnight-navy / electric-blue / cyan visual palette in CSS only. No message logic or database behavior was changed.

## Verification status

- Existing message-core workflow on `launch/web-monday`: last observed run passed.
- Existing Playwright run on `launch/web-monday`: last observed run failed 6 of 10 tests because the desktop viewport hid the mobile drawer control used by the tests.
- The Season 2 viewport correction has been committed, but a new CI result has **not yet been observed**.
- Supabase schema, RLS policies, migrations, storage policies, and production data have not been modified in Season 2.

## Username login rollout status

The username login path is implemented in the Season 2 branch. Its Edge Function has been deployed to the connected Supabase project, but the web client changes remain on this branch and are not published to the production Pages site.

- The browser submits username and password to the username-login Edge Function; Playwright covers the UI switch and client session handoff with a mock.
- The function resolves the account email only on the server, authenticates with Supabase Auth, and returns session tokens without returning the email mapping.
- Username identifiers are HMAC-hashed before using the existing database rate-limit function (8 attempts per username per 15 minutes). No client-supplied IP header is trusted as a rate-limit identity.
- Unknown usernames and incorrect passwords receive the same authentication error.
- The deployed function has JWT verification disabled because password login begins before a user session exists; it enforces the configured browser-origin allowlist and account-level rate limit.
- The function uses Supabase's standard server environment keys. Its default origin allowlist is the existing GitHub Pages origin; set KROVEX_ALLOWED_ORIGINS only if the app moves to a different domain. The service-role key must remain server-side.
- Only the new `username-login` Edge Function was deployed (version 1, ACTIVE, `verify_jwt=false`). The existing `swift-task` function, Supabase Auth settings, database schema, RLS policies, and stored user data were not changed.

Remaining verification: the Season 2 GitHub Actions workflow now performs an HTTP CORS preflight smoke test against the deployed function. Real-account acceptance tests for both login methods, generic failures, rate limits, session refresh, and account identity consistency remain pending. The local execution environment could not resolve the Supabase host, so the HTTP check must be confirmed by the GitHub runner.

## First portfolio milestone (target: first third)

The first milestone is deliberately limited to the messaging foundation:

1. Authentication and profile bootstrap.
2. Direct conversations and conversation list.
3. Reliable text-message send/load and Realtime updates.
4. Mobile layout and regression tests.

Group/channel administration, media polish, voice/video calls, stories, notifications, and advanced privacy controls remain separate milestones until implemented and tested.

## Release rule

A feature is not marked complete based on a mockup or code presence alone. It needs a reproducible test and a clear verification result. Production deployment and database migrations require explicit owner approval.
