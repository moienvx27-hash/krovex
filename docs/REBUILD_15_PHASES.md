# KROVEX 15-Phase Rebuild Program

This plan is the execution tracker for the KROVEX rebuild. Each phase must produce committed work and evidence. A feature is not complete because its button or screen exists; it must work end-to-end and pass authorization, persistence, error, and regression tests.

## Phase sequence

1. **Preserve and baseline audit** — inspect repository, deployed build, database schema, migration history, RLS, Storage, functions, workflows, and current defects. Preserve user data and establish rollback references. (Current phase.)
2. **Authentication and account security** — hosted-domain signup/login/recovery, session handling, rate limits, device/session controls, and safe profile editing.
3. **Authorization and database hardening** — review every RLS policy, grants, RPC, trigger, function privilege, Realtime channel, and Storage policy with two-account adversarial tests.
4. **Core messaging reliability** — pagination, idempotency, ordering, optimistic updates, reconnect/retry, drafts, delivery/read state.
5. **Messaging interaction features** — reply, edit, delete, forward, reactions, pin, saved messages, archive, folders, scheduled messages.
6. **Media and file pipeline** — private uploads/downloads, server-side size/type validation, previews, resumable transfer, quotas and cleanup.
7. **Groups and channels** — roles, admin permissions, invites, join requests, moderation, topics, channel discussions and polls.
8. **Search, contacts and discovery** — global search, user discovery, contacts, public profiles, privacy-aware indexing.
9. **Stories and social** — 24-hour stories, audience controls, feed, comments, reactions, reporting and moderation.
10. **Notifications and presence** — push delivery, notification preferences, typing/presence privacy and offline sync.
11. **Calls and live communication** — WebRTC, TURN fallback, authenticated signaling, call history and device controls.
12. **Bots and KROVEX AI** — secure bot runtime, webhook verification, sandboxing, AI gateway, quotas and provider secrets.
13. **Performance, storage scale and operations** — caching, observability, backups/restore drills, capacity, CDN and R2 only after separate provisioning and tests.
14. **Premium, subscriptions and visual polish** — owner permanent entitlement, 15 permanent single-use gifts, 1/2/3/12/24/36-month plans, server-authoritative redemption and payments; finish all screens, responsive design, themes, accessibility and motion.
15. **Release certification and 100-pass test campaign** — 100 documented test passes across functional, security, regression, browser/device, load, recovery and accessibility suites; fix and rerun failures before release. One hundred passes do not replace independent security review or prove the system unhackable.

## Execution rules

- Do not wipe production users, messages, files, auth records, or migration history.
- Do not run destructive migrations or blindly replay historical migrations.
- Do not merge unrelated draft pull requests without review.
- Keep service-role/secret keys out of browser code and Git history.
- Never claim E2EE, calls, bots, Premium, or a feature is operational until independently tested.
- Every phase records commit IDs, tests, known limitations, and rollback notes.
- A successful GitHub Pages deployment verifies static deployment only, not backend correctness.

## Phase 1 — Preserve and baseline audit

### Repository and deployment
- Main branch page: `index.html`, single-file HTML/JavaScript client.
- Pages workflow: `.github/workflows/deploy-pages.yml`.
- Last inspected HTML blob: `4de97e5ea25b43ff34e4edd93d27e136080c5fcc`.
- Deployment workflow commit for the blueprint was confirmed successful: run `50312787405`.
- Workflow currently checks required DOM IDs, duplicate IDs, presence of the Supabase SDK fallback and absence of obvious server secrets, then runs `node --check`. It does not run browser E2E, authorization, accessibility, or load tests.
- Static scan found no CSP meta/header or Referrer-Policy in the current HTML. Password recovery UI was not found. The client uses inline JavaScript event handling. These are follow-up items, not silently patched in this baseline phase.
- HTML has two script tags and one inline event attribute; no duplicate IDs were detected in the inspected build.

### Supabase baseline (read-only inspection)
- Project status: `ACTIVE_HEALTHY`; PostgreSQL 17.12; region `eu-north-1`.
- Public schema: 24 tables; all 24 currently report RLS enabled.
- Migration history: 21 applied migrations. Historical migration records were inspected; no migrations were replayed.
- Current user data footprint at audit time: 1 profile, 2 conversations, 2 messages; most other feature tables empty. Counts are an audit snapshot and may change.
- Storage bucket: `krovex-chat-files`, private, 50 MiB configured per-object limit.
- One active Edge Function: `swift-task`, JWT verification enabled. Its implementation still needs a dedicated code review before use is trusted.
- The current Supabase issue scan reports leaked-password protection disabled (security warning) and 25 unused-index informational findings. Unused-index notices are not proof those indexes should be removed.
- RLS policies and function inventory were read. Several SECURITY DEFINER functions exist in public/private schemas; they require targeted privilege/search_path/execute-grant review in Phase 3. No blanket privilege changes were made in this phase.
- No live data, policies, functions, storage buckets, auth users, or migrations were modified during Phase 1.

### Phase 1 exit status
- [x] Repository and deployment workflow inspected.
- [x] Database tables, RLS status, migration history, Storage bucket, functions, and issue scan inventoried.
- [x] No destructive changes made; existing data preserved.
- [x] Risks and missing tests recorded for subsequent phases.
- [ ] Independent backup/restore drill: not available through the current connected tools in this phase; must be verified before any production schema change.
- [ ] Two-account E2E authorization tests: not yet performed.
- [ ] Full browser/device visual and accessibility audit: not yet performed.

**Phase 1 result:** baseline inventory completed and committed. This is not a production security certification.