# KROVEX Phase 1 — Verification Report

Date: 2026-12-18
Repository: `moienvx27-hash/krovex`
Branch: `main`
Scope: read-only production database verification plus static client hardening and CI validation.

## Production database and Storage checks

| # | Check | Result | Evidence |
|---:|---|---|---|
| 1 | Supabase project availability | PASS | `ACTIVE_HEALTHY`, PostgreSQL 17.12 |
| 2 | Public base-table inventory | PASS | 24 tables found |
| 3 | RLS enabled on public base tables | PASS | 24/24 enabled |
| 4 | Public RLS policy inventory | PASS | 60 policies |
| 5 | Anonymous table access | PASS | 0 public tables grant anon SELECT/INSERT/UPDATE/DELETE |
| 6 | Anonymous/public RLS policies | PASS | 0 of the 60 policies target anon/public |
| 7 | Security-definer functions | PASS | 14 inspected in `public` and `private` |
| 8 | Fixed search_path on security-definer functions | PASS | 14/14 have explicit fixed search_path |
| 9 | Anonymous execution of security-definer functions | PASS | 0/14 executable by `anon` |
| 10 | Private chat Storage bucket | PASS | `krovex-chat-files` exists with `public=false` |
| 11 | Storage object policies | PASS | 3 policies, all scoped to `authenticated`; 0 anon/public policies |
| 12 | Storage membership isolation | PASS by policy inspection | Reads require conversation membership; uploads also require uploader folder to match `auth.uid()`; deletion is limited to uploader and conversation member |
| 13 | Storage per-object limit | OBSERVED | 50 MiB current configured limit; not a 200 MiB release |
| 14 | Migration history | PASS | 21 applied migrations inventoried; none replayed |

## Client hardening and automated checks

The public client was hardened without changing Supabase data or auth configuration:

- Moved inline browser JavaScript into `boot.js` and `app.js`.
- Moved inline CSS into `styles.css`.
- Added a restrictive Content Security Policy: same-origin default, no plugins/objects, scripts limited to same-origin plus the two Supabase SDK CDNs, and network connections limited to the configured Supabase HTTPS/WSS origin.
- Added `strict-origin-when-cross-origin` Referrer-Policy.
- Removed inline script/style blocks and inline event/style attributes from the HTML.
- Kept the public publishable key only; no service-role or secret key appears in the public assets.
- Preserved private-bucket signed URL downloads, HTML escaping, and the 50 MiB upload cap.

Automated CI checks now verify:

1. Unique HTML IDs.
2. Required page anchors.
3. No inline event-handler attributes.
4. No inline style attributes.
5. No inline scripts.
6. External boot script reference.
7. External module script reference.
8. External stylesheet reference.
9. Content Security Policy presence.
10. Same-origin CSP defaults and object blocking.
11. Restricted script source allowlist.
12. No `unsafe-inline` in CSP.
13. Restricted Supabase HTTPS/WSS connect origins.
14. Referrer policy.
15. No server-side Supabase secrets in public assets.
16. Publishable key presence.
17. Private-bucket signed URL flow.
18. Upload size cap matches current 50 MiB bucket.
19. Message HTML escaping.
20. `noopener` for opened file windows.
21. Session restore and auth-state listener wiring.
22. Realtime message subscription wiring.
23. JavaScript syntax check for `boot.js`.
24. JavaScript module syntax check for `app.js`.

**CI: PASS.** The workflow step "Validate KROVEX page, security policy, and client scripts" passed. The full GitHub Pages deployment also passed in run [50314536921](https://github.com/moienvx27-hash/krovex/actions/runs/50314536921).

## Runtime RLS simulation (read-only transactions)

Two database-side checks were run inside explicit transactions and rolled back:

- A synthetic authenticated identity with no memberships saw 0 conversation memberships, 0 conversations, 0 messages, and 0 Premium entitlements.
- An authenticated identity selected from an existing conversation membership saw only its 2 memberships, 2 conversations, and 2 messages; it saw 0 Premium entitlements.

These checks validate row-level filtering inside PostgreSQL for those sampled identities. They are not a substitute for independent real-user API/JWT tests, realtime channel authorization, or file upload/download E2E tests.

## Remaining warnings and blockers — not marked as passed

- Supabase Auth leaked-password protection remains disabled. The current project plan does not expose this control for us to enable safely; this remains a security warning. See [Supabase password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
- 25 unused-index notices are informational only. No index was dropped because usage history and query plans are required before safe removal.
- Two-account end-to-end authorization tests were not run. No independent test account and credentials were available; the owner's password must not be used by automation.
- A backup restore drill was not run. Available connected tools do not expose an independent safe restore workflow.
- Full interactive browser/device visual and accessibility testing could not be completed. The deployment workflow proves build and deploy success, not live browser runtime correctness; the public page could not be opened by the available browser inspection service.
- Auth password recovery UI remains absent and is assigned to Phase 2.
- Followers/contacts-specific visibility behavior has not been validated with separate accounts. Current RLS expressions inspected for posts/statuses fail closed for non-public visibility, but the intended contacts/followers feature still needs end-to-end testing.
- The existing client still has known feature gaps: no full E2EE, complete calls, push notifications, bot runtime, or AI provider runtime. Phase 1 does not certify these features.

## Safety and change log

- No SQL migrations were applied.
- No table, RLS policy, function, trigger, bucket, auth user, conversation, message, or file was modified.
- Existing user data and migration history were preserved.
- The known malformed historical migration was not replayed.
- Client hardening changes are limited to public static assets and CI checks.

## Phase 1 disposition

**Baseline inventory, database permission checks, static client hardening, and automated CI/deployment checks are complete. Full release certification is not complete.** The independent two-account E2E test, backup/restore drill, live browser/device accessibility test, and leaked-password protection warning remain open. Do not describe the project as fully tested or production-secure until these are resolved.
