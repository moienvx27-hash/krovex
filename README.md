# KROVEX Messenger — Season 2

A Persian-first messaging web app. Season 2 is focused on making the existing messaging core reliable, mobile-friendly, and portfolio-ready before expanding the product surface.

## Current implementation inventory

The current web client contains these flows:

- Email/password sign-in and account creation through Supabase Auth.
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

## First portfolio milestone (target: first third)

The first milestone is deliberately limited to the messaging foundation:

1. Authentication and profile bootstrap.
2. Direct conversations and conversation list.
3. Reliable text-message send/load and Realtime updates.
4. Mobile layout and regression tests.

Group/channel administration, media polish, voice/video calls, stories, notifications, and advanced privacy controls remain separate milestones until implemented and tested.

## Release rule

A feature is not marked complete based on a mockup or code presence alone. It needs a reproducible test and a clear verification result. Production deployment and database migrations require explicit owner approval.
