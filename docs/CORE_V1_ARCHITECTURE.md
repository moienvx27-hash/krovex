# KROVEX Core v1 — Architecture and delivery plan

## Product scope
- Messaging: direct conversations, groups, channels, text/media/files/audio/video, replies, edits, soft deletes, delivery/read receipts.
- Polls: single/multiple choice, anonymous/non-anonymous, optional closing time.
- Bots: user-owned bot identities, command registry, future webhook/runtime API. Never store raw bot tokens in client-readable tables.
- Official smart operators: server-controlled identity registry and verified profile mark.
- KROVEX AI: separate first-party operator, distinct from user-created bots; quota enforcement must be server-side.
- Accounts: Supabase Auth as identity/session authority; support email and username UX only after a secure mapping and recovery flow are implemented and tested.
- Premium: monthly/yearly/trial/gift entitlements. Client cannot grant or edit entitlements.
- Settings: locale, light/dark/system theme, accent, font family/scale, notifications and privacy preferences.
- Notifications: device registration table is present; delivery requires a supported push provider/runtime and user permission.
- No games. No paid infrastructure or plan upgrades without explicit authorization.

## Design principles learned from established systems
- Telegram Bot API: bots are server-backed identities; command menus, scoped commands, inline/reply keyboards, and webhook or long-poll update delivery are useful patterns. Always validate commands and permissions server-side; make webhook handling idempotent.
- Large messaging systems: separate identity, conversation membership, message persistence, media metadata, delivery receipts, and real-time fanout. Use cursor pagination and idempotent client message IDs.
- Signal-style E2EE: do not invent cryptography. End-to-end encryption is a later phase requiring a reviewed, established protocol and careful multi-device key management. Until then, do not claim E2EE.
- Supabase: RLS plus least-privilege grants is the authorization boundary. Private Realtime channels and authorization policies should replace broad public subscriptions as the client is integrated.

## Current database foundation (applied to project)
- Existing: profiles, conversations, conversation_members, messages, message_receipts, message_attachments, private auth rate limits and recovery-code storage.
- Added: polls, poll_options, poll_votes, user_settings, push_devices, bots, bot_commands, official_operators, premium_entitlements.
- RLS is enabled on the new exposed tables. The official operator registry and Premium entitlement table are service-role-only.
- Profile verification and account type are server-managed; authenticated users cannot update those columns.
- Repaired two malformed policy predicates affecting attachment ownership and empty-conversation deletion.
- Poll vote mode is checked under a transaction-scoped advisory lock.
- Supabase security/performance/health checks returned no warning-or-higher issues after this migration.

## Important implementation status
Database schema is not a finished application. Still required:
1. Build the actual Expo + React Native + TypeScript client and web target.
2. Implement and test Auth signup/login/logout/session refresh, email verification, username lookup, password recovery and backup codes.
3. Implement secure server-side message/poll/bot/AI/Premium endpoints and test with two real test accounts.
4. Implement private Realtime authorization, message fanout, pagination, retries, deduplication and offline outbox.
5. Implement private media upload/download and file validation.
6. Implement push delivery; a device token table alone does not send notifications.
7. Implement bot token issuance, rotation, webhook signature validation, rate limits, sandboxed execution and abuse controls.
8. Implement poll aggregate results without exposing individual votes in anonymous polls.
9. Implement Premium trial/gift issuance and server-side quotas. Do not collect payment details until a free-compatible payment path is approved.
10. Add automated RLS allow/deny tests, integration tests, backup/restore drills and load tests.

## Security non-negotiables
- Never put Supabase secret/service-role keys, bot tokens, or provider credentials in client code or Git.
- Never let a client set is_verified, account_type, subscription status, or AI quota.
- Validate conversation membership and role on every server-side action.
- Use private storage and private Realtime topics with explicit authorization.
- Rate-limit authentication, message creation, bot webhooks and AI requests.
- Use bounded payloads, MIME sniffing, upload size limits, safe text rendering, idempotency keys and audit events.
- Do not claim "unhackable", "perfectly secure", or E2EE before a reviewed protocol is shipped.

## First-screen and UX requirements
K logo with emerald/blue treatment, rotating ring loading state, then auth/onboarding. Full settings for language, theme, typography, notifications, privacy and personalization. Floating controls must not obscure content or accessibility focus. No games.
