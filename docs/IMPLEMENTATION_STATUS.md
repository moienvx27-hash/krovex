# KROVEX Core v1 — implementation status

Last checked: 2026-12-18

## Completed in the development branch
- Expo SDK 58 / React Native 0.88 / TypeScript project scaffold for Android and Web.
- Branded K splash/loading view and email/password signup/login shell.
- Four main navigation sections: chats, contacts, calls and stories; no games.
- Direct conversation creation RPC with idempotent pair lookup and a two-member enforcement trigger.
- Username lookup against the authenticated profile directory.
- First direct chat screen: message history, send text, retry-safe client message ID and private Realtime subscription.
- Persistent user settings API and initial settings screen for locale code, theme, accent and font scale.
- Poll schema, transactional poll creation, single/multi-choice voting and privacy-preserving aggregate counts.
- Bot identities, command registry and server-only hashed bot token storage.
- Premium entitlement and gift-code registries; clients cannot grant or mutate entitlements.
- Server-controlled official-operator registry and profile verification fields.
- Private storage bucket and member-scoped storage policies.
- Private conversation Broadcast/Presence RLS policies and database triggers.
- Two malformed RLS policy predicates were repaired.
- At the last database audit, 24 public tables were present and all 24 had RLS enabled; rerun the audit after every schema change.
- Supabase Advisor returned no warning-or-higher issues after the latest database changes.
- GitHub Actions TypeScript check passed for the social API commit; the branch-reconciliation changes require a fresh CI run.

## Not yet production-ready
- Supabase Email provider and new-user signup are now enabled; one real account (`vixor`) was created and its email is confirmed on 2026-12-18. The temporary registration page is deployed on GitHub Pages. Production redirect URLs and the full app login flow still need end-to-end verification.
- Direct chats, polls, message receipts and realtime have not been end-to-end tested with two separate accounts.
- Supabase Realtime project setting "Allow public access" must be disabled before private topics are relied on.
- Full message UI features (media upload, voice, file previews, replies, edit/delete, receipts) are incomplete.
- Poll creation/voting API exists; full poll composer/results UI is incomplete.
- Bot execution runtime, webhook delivery, token issuance/rotation and abuse sandbox are incomplete.
- KROVEX AI model/provider runtime and server-side quotas are incomplete.
- Push delivery is not implemented; device registration schema exists only.
- Settings persistence and screen exist; theme application, font application, notification controls and privacy controls need app-wide wiring.
- Only Persian UI strings exist so far; full translation catalogs and RTL/LTR switching are incomplete.
- Calls, stories, groups/channels UI and Premium purchase/gift-claim flows remain incomplete.
- E2EE is not implemented. Do not claim end-to-end encryption or "unhackable" security.

## Deployment and cost
- All work is on `core-v1-foundation`, not merged into `main`.
- No paid Supabase/Expo plan upgrade or paid provider was purchased or enabled.
- GitHub Pages deployment workflow is active and its latest push deployment completed successfully. The public root currently serves a temporary registration page, not the full messenger app.
- No secret/service-role keys are committed to the repository.
