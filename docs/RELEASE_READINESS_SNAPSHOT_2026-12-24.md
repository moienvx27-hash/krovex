# KROVEX Messenger — Release Readiness Snapshot

**Snapshot date:** 2026-12-24  
**Status:** Internal engineering note; not a release approval.

## Target checkpoints for 2026-12-24

These are planning targets, not verified completion percentages:
- Mainline release candidate readiness: target 40%.
- Limited beta readiness: target 60%.

Do not report either target as achieved until the acceptance evidence below is recorded.

## Verified evidence

| Area | Evidence | Status |
|---|---|---|
| Mobile drawer navigation | Playwright run 51563038197: 11/11 browser tests passed | PASS — mocked browser |
| Username sign-in UI path | Playwright run 51563049934: 12/12 browser tests passed | PASS — mocked browser |
| PR 12 auth initialization guard | Open draft PR #12; not merged | REVIEW REQUIRED |
| PR 13 username sign-in | Open draft PR #13; not merged | REVIEW REQUIRED |
| Real Supabase email login | No end-to-end live-account evidence recorded | NOT VERIFIED |
| Real Supabase username login | Function integration exercised only through browser mock; live token/session flow not proven in this CI | NOT VERIFIED |
| Direct and group messaging against live backend | Mock browser coverage exists; live multi-user verification not recorded | NOT VERIFIED |

## Release blockers and warnings

### BLOCKER — migration history reconciliation
The repository migration files and the live Supabase migration ledger were previously found to disagree. Do not apply migrations or ship schema-dependent changes until a reviewed reconciliation plan is approved.

### ERROR — profile directory privacy
The previously audited authenticated profile-directory read policy exposed all table-granted profile columns to authenticated users. A least-privilege policy/RPC design and real JWT role tests are required before public release. No policy change is applied by this note.

### ERROR — deployed/source parity for username-login
The deployed Edge Function source and repository candidate source were previously found to differ. Verify and reconcile exact source parity before treating username login as release-ready. Do not redeploy the function without explicit owner approval.

### WARNING — authentication abuse controls
The existing per-username limiter does not establish a verified IP/global abuse limit. Password leak protection was also previously reported disabled. Reassess with current provider settings before public launch.

### BLOCKED — 100 MB attachments
The current Supabase Free project limit was previously observed at 50 MiB. The 100 MB target is not met. Do not upgrade or change storage configuration without owner approval.

## Acceptance checklist before public release

- [ ] PR #12 reviewed, all required CI green, diff approved, then separately authorized merge.
- [ ] PR #13 reviewed, all required CI green, diff approved, then separately authorized merge.
- [ ] Real email signup/login and recovery flow verified with controlled test accounts.
- [ ] Real username login verified end-to-end against the deployed Edge Function and Supabase Auth session.
- [ ] Direct chat verified with two distinct test users.
- [ ] Group creation, membership, permissions, and messaging verified with multiple test users.
- [ ] Profile visibility and username lookup pass negative and positive JWT/RLS tests.
- [ ] Migration ledger reconciled without destructive operations.
- [ ] Attachment size/type enforcement and retry behavior verified against actual storage limits.
- [ ] Mobile RTL layout, keyboard, navigation, and accessibility smoke checks pass.
- [ ] No unresolved BLOCKER or ERROR remains for the release scope.
- [ ] Release build, rollback plan, and deployment verification are documented.

## Safety boundary

This document changes no Supabase data, policies, Auth settings, Edge Functions, Storage configuration, production branch, or deployment. It records evidence and outstanding work only.


## 2026-12-24 follow-up — M5 evidence

- Mock browser suite on commit `c823149525670fb6486a72e3be3f411d6ce20089`: **13/13 passed**, including M5 group creation and creator-owner assignment.
- Live catalog review found a SECURITY DEFINER group-creation RPC with empty search_path and authenticated-only EXECUTE ACL; the live membership INSERT policy requires owner/admin for non-direct conversations.
- This does not close the live group verification gate: multi-user JWT tests, member-add authorization tests, Realtime, and message-isolation tests remain outstanding.
- The profile-directory privacy ERROR, migration-history BLOCKER, and deployed/source parity ERROR remain open. No production or database changes were made.
