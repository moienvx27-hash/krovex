# KROVEX — Telegram-inspired product and engineering blueprint

> This document is a planning and verification baseline, not a claim that every listed feature is already implemented. KROVEX must use its own identity and independently implemented code. Do not copy Telegram trademarks, proprietary assets, source code, or private infrastructure.

## 1. Current verified baseline (2026-12-18)

- The GitHub Pages site is deployed from `main` by `.github/workflows/deploy-pages.yml`.
- The current web client is a single-file HTML/JavaScript application in `index.html`.
- Authentication uses Supabase Auth; the client reads profiles, conversations, conversation_members, messages, message_attachments, and private Storage bucket `krovex-chat-files`.
- The client has sign-up/sign-in UI, profile display, conversation list, direct conversation creation, group/channel creation, adding a member, message history, Realtime inserts, text messages, and limited file uploads/downloads.
- The current upload limit is 50 MiB and the client accepts a limited MIME allowlist. This is a client-side guard, not a substitute for server-side enforcement.
- The current web UI does not yet provide the complete Telegram-like feature set below.
- End-to-end encryption is not implemented. Do not describe cloud messages as E2EE.
- Voice/video calls, push notifications, bot runtime, stories, complete moderation, and Premium entitlement flows are not verified as operational.
- The existing production database and user content are valuable. A frontend rebuild must not drop tables, wipe auth users, truncate messages, or replace production migrations.

## 2. Product surface and navigation

Build a responsive full-screen messenger with KROVEX branding:
- Mobile-first single conversation canvas; conversation drawer is opened on demand.
- Desktop can use adaptive navigation, but never force a cramped fixed sidebar on narrow screens.
- Global search, new message, contacts, saved messages, archive, folders, settings, profile, and help.
- Consistent design tokens for color, spacing, typography, radii, elevation, focus, motion, and reduced-motion preferences.
- Light, dark, and system themes; accessible contrast; keyboard navigation; screen-reader labels.
- Loading, empty, offline, retry, permission-denied, and error states for every major screen.
- Persian RTL as first-class layout; correct mixed Persian/Latin text, numbers, timestamps, emoji, and file names.

## 3. Feature inventory and acceptance criteria

### A. Accounts and identity
- Email/phone authentication options supported by configured providers; secure password reset and email verification.
- Unique username, display name, avatar, bio, profile accent, and public profile link.
- Session/device list, revoke one/all sessions, suspicious-login notification, optional passkey and second factor.
- Account export, account deletion with confirmation and retention policy.
- Never expose service-role credentials or private provider tokens in browser code.

### B. Private and group messaging
- Direct chats, group chats, channel conversations, saved messages, archived chats, folders, pinned chats.
- Text, image, video, audio, document, sticker, GIF, location, contact card, poll, and supported rich previews.
- Reply/thread, edit, delete-for-me/delete-for-everyone with policy, forward, copy, reactions, mentions, hashtags, pin, schedule, draft, unread marker.
- Delivery/read state, typing state, online/last-seen privacy controls, mute and per-chat notification preferences.
- Message pagination, deduplication, optimistic UI with rollback, reconnect/resume, idempotency keys, and safe retry.
- Search by text, sender, date range, and media type; server-side pagination and authorization.

### C. Groups and channels
- Public/private groups and channels, invite links, join requests, member roles, granular admin permissions.
- Member restrictions, slow mode, anti-spam/rate limits, ban/unban, report, audit log, content protection.
- Topics, pinned posts, channel discussion group, comments, polls/quizzes, scheduled posts, statistics.
- Every privileged action must be authorized server-side, not merely hidden in the UI.

### D. Stories and social
- 24-hour stories with audience selection, view list, replies/reactions, expiry and deletion.
- Story media processing, size/type checks, private object storage, signed access URLs, cleanup.
- Feed posts, comments, reactions, report/block/mute, moderation and privacy controls.

### E. Calls and live communication
- One-to-one voice/video calls, group calls, screen sharing, device selection, mute/camera controls, call history.
- Use WebRTC with TURN fallback, short-lived authenticated signaling, abuse controls and connection diagnostics.
- Do not advertise E2EE calls until the chosen protocol and key verification are independently implemented and tested.

### F. Bots and KROVEX AI
- Bot accounts, bot directory, commands, webhook registration, secret rotation, scoped permissions and rate limits.
- Sandboxed bot execution, outbound network policy, timeout, quotas, audit logs, abuse reporting.
- AI provider abstraction, server-side secrets, per-user quotas, streaming, conversation isolation, opt-out and data retention controls.
- No fake AI replies or browser-embedded provider secrets.

### G. Files and storage
- Private bucket by default; object paths scoped to user/conversation; signed URLs with short expiry.
- Server-side membership and ownership checks on upload, download, delete, and metadata access.
- Enforce size/type limits on the server; verify actual content, not only file extension or browser MIME.
- Resumable/multipart uploads, progress, cancellation, checksum, retry, thumbnail generation, cleanup of orphaned objects.
- Quota accounting and clear user-facing usage. The current Supabase Free storage limit is not equivalent to a 200 MiB per-file allowance.
- R2 is a separate future integration; do not imply it is active until bucket, Worker, secrets, policy, and end-to-end tests are verified.

### H. Premium and payments
- Server-authoritative entitlements and expiry; plans for 1, 2, 3, 12, 24, and 36 months.
- Permanent owner entitlement and the 15 permanent gift codes are requirements, not active entitlements until securely provisioned.
- Single-use gift redemption must be atomic, hashed at rest, rate-limited, auditable, and protected against replay.
- Payment webhooks must be signature-verified and idempotent. Never trust a client-side Premium flag.

## 4. Security baseline (release blockers)

1. Enable and verify RLS on every exposed table; test both allowed and denied access with two separate accounts.
2. Ensure policies validate conversation membership for message reads/writes and storage object access.
3. Ensure Realtime publication and channel authorization cannot leak private conversations or presence.
4. Keep service-role and signing secrets server-side only; rotate any credential ever exposed.
5. Apply server-side validation, size limits, MIME/content inspection, rate limits, and abuse throttles.
6. Add CSP and other appropriate security headers; pin or self-host production dependencies where practical; audit dependency updates.
7. Protect auth with verified email, secure reset, throttling, session revocation, and generic error messages where appropriate.
8. Add audit events for admin actions, membership changes, security settings, and entitlement changes.
9. Threat-model XSS, CSRF, IDOR, SQL injection, storage traversal, replay, brute force, spam, malicious uploads, webhook forgery, and privilege escalation.
10. E2EE must use a reviewed protocol/library, per-device identity keys, authenticated key exchange, forward secrecy, device verification, key rotation, and recovery design. Do not invent cryptography.
11. Publish a privacy policy, retention/deletion policy, report/appeal flow, and incident-response process.
12. Run dependency, static, authorization, and penetration tests before calling the service production-ready.

## 5. Delivery sequence

### Phase 0 — Preserve and inspect
- Snapshot schema, migrations, RLS policies, storage policies, current deployment, and user-data counts.
- Confirm backup/restore procedure and rollback commit.
- No destructive database reset.

### Phase 1 — Secure foundation
- Verify Auth redirects and recovery on the hosted domain.
- Test RLS and Storage with two real accounts and adversarial access attempts.
- Add CSP/security headers, server-side validation, rate limits, and operational logging.
- Resolve security warnings and document accepted limitations.

### Phase 2 — Reliable core messaging
- Refactor the single-file client into maintainable modules without changing production schema blindly.
- Add robust message pagination, edit/delete/reply/reactions, receipts, drafts, retry and reconnect.
- Verify direct chats and groups with two or more accounts.

### Phase 3 — Complete media and communities
- Complete private file pipeline, image/video/audio previews, groups/channels, roles, invite links, search, archive and folders.
- Add stories, polls, topics and moderation after authorization tests.

### Phase 4 — Calls, bots, AI and Premium
- Implement WebRTC/TURN calls, bot runtime, AI gateway, entitlements, gift redemption and payment verification as separate server-backed services.

### Phase 5 — Release quality
- Automated unit/integration/E2E tests, accessibility, mobile and desktop browser tests, performance budgets, backup restore drill, monitoring, incident response and staged rollout.

## 6. Required test matrix

- Auth: new account, duplicate account, verified/unverified email, wrong password, reset, expired session, logout, revoked session.
- Authorization: account A cannot read, write, download, edit, delete, or subscribe to account B's private data without explicit membership.
- Realtime: reconnect, duplicate events, ordering, unauthorized subscriptions, offline catch-up.
- Uploads: allowed and disallowed types, spoofed MIME, oversized file, interrupted upload, expired URL, cross-conversation path, orphan cleanup.
- Groups: owner/admin/member/removed member permissions; invite expiry; ban and unban.
- Abuse: login brute force, message spam, oversized payload, malicious HTML, malicious links, bot webhook replay.
- Compatibility: Android Chrome, desktop Chrome/Firefox/Safari, RTL, keyboard-only, reduced motion, narrow screens and slow networks.

## 7. Definition of done

A feature is complete only when its UI, backend authorization, persistence, error handling, accessibility, tests, and operational monitoring all work. A button or placeholder is not a completed feature. A successful Pages deployment proves only that the static site was deployed; it does not prove the messaging backend or security is production-ready.
