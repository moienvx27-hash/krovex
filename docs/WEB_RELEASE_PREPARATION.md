# KROVEX Web Release Preparation

This branch prepares a repeatable web build. It does **not** publish the app or enable public registration.

## Current web client
- Expo SDK 58 / React Native Web.
- Email/password sign-up and sign-in UI are present in `App.web.tsx`.
- Sign-up stores the requested username and display name as Auth user metadata.
- The frontend requires only the Supabase project URL and publishable key.
- Never put a Supabase secret/service-role key in browser code or GitHub Pages assets.

## Build
- `npm install`
- `npm run typecheck`
- `npm run web:export`

The GitHub Actions workflow runs typecheck and a static web export on this branch and pull requests. A successful export proves that the client bundles; it does not prove that Auth, redirects, database policies, or messaging work in production.

## Required before public registration
1. Add repository Actions secrets `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable/anon client key only).
2. Configure Supabase Auth Email provider, SMTP/email confirmation policy, site URL and allowed redirect URLs for the final public domain.
3. Choose and configure the public hosting target and base path. The current GitHub Pages root on `main` is a maintenance/marketing page; do not overwrite it with the Expo export.
4. Run signup, email confirmation, login, logout, duplicate username, password reset and two-user messaging tests on the deployed URL.
5. Confirm the production Realtime setting disallows public access and rerun database security advisors.

## Registration identity
A username is not an account credential. Creating an Auth account requires a real email address and a password chosen privately by the account owner. Do not put passwords in GitHub, source files, or chat messages. The user must complete the registration form or a secure invitation flow.

## Premium catalog requirements (not implemented here)
- Gift entitlements: lifetime (no expiry).
- Paid durations: 1, 2, 3, 12, 24 and 36 months.
- Prices remain unset until the owner decides them.
- Entitlement duration and price must be server-controlled; client metadata must never grant Premium.
