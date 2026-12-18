# KROVEX Phase 1 — Verification Report

Date: 2026-12-18
Repository: `moienvx27-hash/krovex`
Branch: `main`
Scope: read-only baseline verification; no production data or schema changes.

## Verified checks

| # | Check | Result | Evidence |
|---:|---|---|---|
| 1 | Supabase project availability | PASS | Project status `ACTIVE_HEALTHY` |
| 2 | PostgreSQL version | PASS | PostgreSQL 17.12 |
| 3 | Public base-table inventory | PASS | 24 tables found |
| 4 | RLS enabled on public base tables | PASS | 24/24 enabled |
| 5 | Public RLS policy inventory | PASS | 60 policies found across 24 tables |
| 6 | Private chat Storage bucket | PASS | `krovex-chat-files` exists and `public=false` |
| 7 | Storage per-object limit | OBSERVED | 50 MiB; this is the current configured limit, not a 200 MiB release |
| 8 | Security-definer function inventory | PASS | 14 functions inspected across `public` and `private` |
| 9 | Fixed search_path on security-definer functions | PASS | All 14 have an explicit safe setting (`search_path=''` or `pg_catalog`) |
| 10 | Anonymous execution of security-definer functions | PASS | `anon` has no EXECUTE privilege on all 14 |
| 11 | Authenticated execution scope | OBSERVED | Only the intended private conversation RPC and membership/admin helpers are executable by `authenticated` among the inspected functions |
| 12 | Migration history | PASS | 21 applied migrations inventoried; none replayed |
| 13 | Deployment workflow | PASS | GitHub Pages run [50313497148](https://github.com/moienvx27-hash/krovex/actions/runs/50313497148) completed successfully |
| 14 | Duplicate HTML IDs | PASS | No duplicate IDs in the inspected `index.html` |
| 15 | Client-side hardening baseline | FINDINGS | No CSP or Referrer-Policy was found; one inline event attribute remains |
| 16 | Password recovery UI | FINDING | Not present in the inspected page; scheduled for Phase 2 |
| 17 | Supabase security/performance issue scan | FINDINGS | Leaked-password protection is disabled (one warning); 25 unused-index notices are informational and must not be blindly deleted |

## Explicitly not certified in Phase 1

- Two-account end-to-end authorization tests were not run. The available connected access does not provide two independently controlled, verified test accounts and credentials. Do not use the owner's password in automated tests.
- A backup restore drill was not run; the available connected tools did not expose a safe independent restore workflow for this production project.
- Full browser/device visual, accessibility, network, and load tests were not run. The web page could not be visually opened by the available browser inspection service.
- The deployment success proves the Pages build/deploy workflow completed; it does not prove browser runtime or backend messaging works end-to-end.
- The leaked-password protection warning depends on the Supabase plan/configuration. Do not claim it was fixed.
- The 25 unused-index findings are observations only. Do not remove indexes without query-plan and workload evidence.

## Safety and change log

- No SQL migrations were applied.
- No table, RLS policy, function, trigger, bucket, auth user, conversation, message, or file was modified.
- Existing user data and migration history were preserved.
- The known malformed historical migration was not replayed.

## Phase 1 disposition

**Baseline inventory and read-only checks are complete. Production release certification is not complete.** The three external verification items (two-account E2E, independent backup/restore, and real browser/device accessibility) remain explicit blockers and must not be represented as passed. Phase 2 may be planned, but the project should not be described as fully tested or production-secure until these blockers and the Phase 2/3 work are resolved.
