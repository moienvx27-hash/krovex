# KROVEX

KROVEX is a Persian-first messaging application foundation targeting Android and Web.

## Current development branch
- Branch: `core-v1-foundation`
- Client: Expo SDK 58, React Native 0.88, TypeScript.
- Backend: Supabase Auth, PostgreSQL, RLS, Storage and Realtime.
- Current UI: branded splash, email sign-in/sign-up shell, initial four-section messenger navigation and KROVEX AI placeholder.
- Current backend: conversations, members, messages, receipts, attachments, polls, bot registry, settings, push-device registry, Premium entitlements and private Realtime authorization.
- No games.
- No paid infrastructure or plan upgrades authorized.

## Start locally
1. Install Node.js LTS (22.13 or newer for SDK 58).
2. Copy `.env.example` to `.env.local`.
3. Set the Supabase project URL and publishable key. Never put a secret/service-role key in the app.
4. Run `npm install`.
5. Run `npm run typecheck`.
6. Run `npm start` and open Android or Web.

The current sign-in screen requires the Supabase Email provider to be enabled and configured. Username sign-in, email verification, password recovery and backup codes still need their secure server-side implementation and testing.

## Important
The app shell is not yet a production messenger. Message APIs and private Realtime wiring are being added in this branch; full screens, media upload, push delivery, bot execution, KROVEX AI, Premium trial/gifts and full localization are still in development. Never claim E2EE until a reviewed standard protocol is integrated and independently audited.

See [Core v1 architecture](docs/CORE_V1_ARCHITECTURE.md).
