# KROVEX Core Security & Stability Audit — 2026-12-24

Status: READ-ONLY AUDIT — findings are not a production approval.
Target backend: Supabase project idptmiyntxcleikqtswp.
Code reviewed: branch season2/playwright-mobile-regression.
No database, Auth, Storage, Edge Function, deployment, or production source changes were made.

## Executive summary
The backend has several good foundations: RLS is enabled on the reviewed public tables; conversation/message access is membership-scoped; the chat Storage bucket is private; Storage object paths are scoped to conversation and uploader; message IDs have a sender/client-message uniqueness constraint; attachment metadata is linked to its message and conversation by a composite foreign key.

The core is not yet security/stability accepted. Static review found one Supabase security warning and several unverified or incomplete controls. No isolated adversarial integration test was run during this audit.

## Findings

### WARN-01 — Leaked-password protection is disabled
- Evidence: Supabase Security Issues reports `auth_leaked_password_protection` as a warning.
- Impact: Auth does not currently reject passwords known to be compromised through the configured leaked-password check.
- Required action: enable the provider's leaked-password protection after reviewing the Auth setting and user impact.
- Boundary: no Auth setting was changed. This is an operational change and requires explicit owner approval.

### WARN-02 — Username login rate limiting is username-keyed only
- Evidence: `username-login` invokes `consume_krovex_auth_attempt` with an HMAC of `username:<username>`, limit 8, window 900 seconds. The SQL function stores a counter keyed by identifier hash and action.
- Positive controls: unknown usernames follow the same password-auth path and generic failure response; rate-limit errors fail closed; the service-role function is not executable by anon/authenticated according to the privilege check.
- Remaining risk: the observed control does not independently limit by source network/device or provide adaptive friction. Distributed attempts against many accounts need a separate abuse-control design.
- Required action: design privacy-conscious layered rate limiting and test bypass resistance in the isolated environment. Do not log raw usernames, passwords, emails, or tokens.

### WARN-03 — Authenticated profile directory is broadly readable
- Evidence: `profiles_authenticated_directory_read` has SELECT policy `USING (true)` for authenticated users. The profile table includes username, full_name, avatar_url, is_verified, account_type, and bio.
- Impact: any authenticated user can query all exposed profile columns, not just the fields currently used by the UI. This may exceed the intended directory/privacy model.
- Required action: owner must define which profile fields are discoverable. Consider a deliberately limited directory view/API and keep private account attributes out of broadly readable tables. Verify PostgREST grants and view security before implementing.

### ERROR-01 — File fingerprinting reads the entire file into memory
- Evidence: `getFileAttemptKey` calls `file.arrayBuffer()` before SHA-256. This allocates a full-file buffer in the browser.
- Impact: selecting large files can cause memory spikes and UI stalls on lower-memory phones; this becomes more significant as file sizes grow.
- Required action: replace with a reviewed chunked fingerprint strategy that hashes bounded chunks and combines chunk digests, then add deterministic, memory-bounded tests. Do not replace with a weak metadata-only fingerprint.

### ERROR-02 — Upload path is not resumable and orphan cleanup is not implemented
- Evidence: upload uses Storage `.upload()`; attempt identity is held only in an in-memory Map; object upload precedes message and attachment-index creation. On ambiguous failures the code deliberately retains the object, but no verified cleanup/reconciliation worker was found in the reviewed functions.
- Impact: interrupted large uploads cannot resume through TUS; refresh can lose the attempt key; failed later steps can leave orphan objects.
- Required action: implement resumable upload and a safe reconciliation/cleanup design in an isolated environment. Cleanup must prove that no committed message or attachment index references an object before deletion.

### WARN-04 — Client MIME validation is not trusted content validation
- Evidence: the browser checks `file.type`; Storage bucket allows a MIME list; attachment metadata stores the client-reported MIME. No dedicated file-inspection Edge Function was found in the reviewed deployed functions.
- Impact: MIME metadata can be spoofed by a custom client. Provider allow-lists do not prove the bytes match the declared format.
- Required action: define server-side validation/content-signature checks and safe download headers/behavior; test malformed and spoofed files in isolation.

### INFO-01 — Supabase reports 24 unused-index notices
- Evidence: performance issues list 24 unused indexes, severity info.
- Impact: not evidence of a defect by itself; low traffic or reset statistics can produce this signal.
- Required action: do not drop indexes automatically. Compare query plans and production-like isolated workload before any index change.

## Verified positive controls
- RLS enabled on the reviewed public tables.
- Conversation and message reads are membership-scoped.
- Message insert requires sender identity and conversation membership; channel posting requires conversation admin.
- Conversation member insert is restricted to admins for non-direct conversations or the direct-conversation creator.
- Storage bucket `krovex-chat-files` is private.
- Storage SELECT requires conversation membership; INSERT/DELETE require membership and uploader path ownership.
- Attachment row policy checks uploader identity, conversation membership, and a message sent by that user in the same conversation.
- Attachment path constraint binds path prefix to conversation_id and uploaded_by.
- Message uniqueness constraint on (sender_id, client_message_id) supports idempotent retry.
- Attachment composite foreign key binds message_id and conversation_id.
- `consume_krovex_auth_attempt` is SECURITY DEFINER but privilege inspection showed EXECUTE only for service_role, not anon or authenticated.

## Test status
- This was a read-only static/configuration audit.
- No production tests, load tests, destructive tests, or user-data exports were run.
- No isolated backend adversarial test run is claimed.
- The previous CI pass, if any, does not cover these new findings and was not rerun by this audit.

## Required next sequence
1. Define profile directory privacy requirements.
2. Approve and enable leaked-password protection (Auth configuration change).
3. Implement bounded-memory file fingerprinting in the isolated branch.
4. Implement TUS resumable uploads, progress/cancel/retry, and orphan reconciliation in isolation.
5. Add server-trusted file validation and layered rate-limit tests.
6. Run cross-user RLS/Storage tests, malformed-file tests, retry/reconnect tests, and regression CI against a dedicated isolated backend.
7. Re-audit and require zero open BLOCKER/ERROR findings before any release decision.

## Change boundary
This report is documentation only. No production migration, Auth setting, Storage setting, Edge Function, schema, branch deployment, or paid plan was changed.

## Follow-up verification — CI run 124
- Workflow run: https://github.com/moienvx27-hash/krovex/actions/runs/51550197762
- Commit: `e41e4bea1b95050e457a3b04b347651f5435c34c`
- Result: `19 passed (11.0s)` in the mock-browser Playwright suite; job completed successfully.
- The runner used a local test web server and the test harness; the workflow no longer contains the production Supabase username-login CORS smoke request.
- This is evidence for browser behavior against mocks only. It is not a Supabase integration, RLS adversarial, Storage TUS, 100 MiB, load, or production test.
- CI emitted a Node.js 20 deprecation warning for GitHub Actions runtime compatibility. Track workflow/action runtime upgrades separately; do not hide the warning.
- TDD limitation: the current run proves the added tests pass on the resulting code, but no recorded pre-fix failing run was captured. Therefore the red-green regression proof is incomplete.

## Environment and migration parity finding
- Read-only Supabase migration inventory reports 21 applied migrations (latest version `20261218140132`).
- The reviewed Git branch contains only 3 files under `supabase/migrations/`.
- Therefore the repository does not currently contain a complete reproducible migration history for the live schema. A local Supabase stack cannot be treated as a faithful copy merely by applying the checked-in migrations.
- Supabase development branch inventory is empty. A new Supabase branch quote was checked: **$0.01344 per hour**. No branch was created and no charge incurred.
- Before isolated Supabase integration tests, restore and reconcile the complete migration history or create a schema-only test fixture from an approved, reviewed snapshot. Never copy production user data into tests.

## Additional CI/process notes
- GitHub Actions run 124 passed 19/19 mock-browser tests, but its suite is not the full project or backend integration suite.
- A separate workflow named `phase1-message-core-tests.yml` runs syntax checks and Node regression assertions only on `feature/phase1-message-core` and `launch/web-monday` pushes, and PRs targeting `main`; it was not triggered by this experimental branch push.
- The CI workflow warning about Node.js 20 deprecation remains open.

## Migration-history reconciliation — strengthened finding
- The live Supabase migration inventory contains exactly 21 applied versions, from `20261218085151` through `20261218140132`.
- The GitHub repository migration directory contains exactly 3 files: `20261218134500_secure_poll_results_and_entitlements.sql`, `20261218135000_isolate_bot_tokens_and_poll_permissions.sql`, and `20261218143000_add_atomic_poll_creation_rpc.sql`.
- None of those three repository filenames/versions appears in the live applied migration inventory.
- This is not merely an incomplete history count: the checked-in migration chain and live migration ledger are demonstrably divergent. The latest checked-in migration timestamp (`20261218143000`) is later than the latest live applied version (`20261218140132`).
- Classification: **BLOCKER for any schema-changing integration test or deployment planning** until the owner-approved source of truth is established and a complete, ordered migration chain is reconciled. Do not apply any of the three checked-in migrations to production or assume they represent current production state.
- Safe next action: obtain an approved schema-only snapshot or reconstruct migration files from verified source-control history, compare schema/functions/policies/triggers against the live read-only catalog, then review the resulting baseline. Do not export production rows or secrets.

## CI run 125 — flaky test correction
- Workflow run: https://github.com/moienvx27-hash/krovex/actions/runs/51550894617
- Job conclusion: success after Playwright retry behavior.
- Raw Playwright summary: `18 passed (14.3s), 1 flaky`. The test `mock login opens messenger and sign-out clears the visible session` timed out waiting for `#appView` to become visible on its first attempt.
- Therefore the earlier shorthand “19/19 passed” is not an accurate stability claim. Correct status: 19 tests completed successfully after retry, with 1 flaky test; clean first-attempt stability is not established.
- The flaky test currently clicks the login button and immediately waits for the app view. The mock auth event and startup/profile/conversation initialization are asynchronous. This requires deterministic synchronization and repeat-run verification before marking stable.
- CI also reports Node.js 20 deprecation for `actions/checkout@v4` and `actions/setup-node@v4` (forced to Node 24 by runner), plus a Node `punycode` deprecation warning. Keep both visible as warnings until resolved.

## Auth initialization race — correction and verification
- Finding: startup could perform an initial `getSession()` while a sign-in event started a second initialization. A slower stale initial lookup could resolve afterward and hide the signed-in UI.
- Code fix on the experimental branch: added an auth-state generation counter. Each auth event advances the generation; stale startup/profile reads return without overwriting newer auth state. Stale initialization errors are also ignored.
- Regression test: the browser mock can deliberately delay the first `getSession()` response by 250 ms, allowing sign-in to complete first. The test waits for the delayed stale response and verifies the app remains visible.
- Verification: GitHub Actions run 131, commit `e48cc43965adb66254cecd179afb796a93e0c337`, completed successfully; Playwright reported `19 passed (11.9s)`, with no flaky test in this run.
- Remaining caveat: this is one clean run of the mock-browser suite. Repeat-run stability and real Supabase Auth/Realtime behavior remain unverified. The fix is on the experimental branch only; no production deployment occurred.

## Deployed Edge Function source parity — corrected comparison
- Supabase reports `username-login` ACTIVE at version 1 with `verify_jwt=false`. The deployed function is intentionally callable before a user session exists; this makes origin allowlisting, validation, generic failures, rate limiting, and secret handling especially important.
- Correction to the previous audit note: the experimental branch **does contain** `supabase/functions/username-login/index.ts`. The earlier statement that the source file was absent was incorrect.
- A line-by-line comparison found the checked-in candidate differs from the deployed source. The candidate uses a cryptographically random dummy password when the username lookup fails; the deployed version uses the supplied password with the reserved `unknown-account@krovex.invalid` email. This is a hardening difference, not proof of an exploitable live bypass.
- The deployed source SHA-256 is `193cf0205ac34d9f703253ab2f76a72c2bbe0d61d94a29403703d64c38d878ce`; the checked-in file is a newer candidate and must not be overwritten blindly with deployed code.
- Classification: **ERROR for source/deployment parity**. Keep the candidate on the experimental branch, add focused tests for known/unknown username paths and rate-limit failures, review environment variable requirements, and compare the exact deployed configuration before any owner-approved deployment. No Edge Function was deployed or changed.

## Profiles directory visibility — current live policy
- Read-only catalog inspection confirms `profiles_authenticated_directory_read` is a SELECT policy for the `authenticated` role with `USING (true)`. The table grants authenticated users SELECT on the table.
- The exposed table currently includes `id`, `created_at`, `username`, `full_name`, `avatar_url`, `is_verified`, `account_type`, `bio`, and `updated_at`.
- This permits any signed-in user to read every profile row and all columns covered by the table-level SELECT grant. The application currently relies on profile lookups by username and id for direct chats and member display, but that does not establish that unrestricted access to every profile field is necessary.
- Classification: **ERROR — profile privacy scope is broader than demonstrated application need**. Define which directory fields are intentionally public, then design a narrow directory view/RPC or column-grant policy with safe search semantics. Do not change production grants or RLS until the migration history is reconciled and an owner-reviewed migration is approved.

## Username login isolated CI verification
- Workflow run `51552115746` completed successfully on experimental commit `dcf251e3ba008ad77a615283874fdbe08adeb4dc`.
- The CI job explicitly completed the `Run isolated unit tests` step successfully and then completed the mock-browser suite with `19 passed (11.7s)`.
- The new isolated Node test file covers username normalization, format and password bounds, preservation of the supplied password for resolved usernames, and unpredictable dummy-password generation for unresolved usernames.
- Scope remains limited: helper-level unit tests and mocked browser tests do not prove deployed Edge Function behavior, real Supabase Auth behavior, distributed rate-limit resistance, or RLS isolation. Those require isolated backend integration infrastructure.
- Workflow warnings remain: Node 20 action-runtime deprecation and Node `punycode` deprecation. No production service or database was changed.

## Latest read-only Supabase verification (2026-12-24)

### CI
- Workflow run `51552586700` completed with conclusion `success` on commit `d9eff241b20ef7da21411dd161082eab9c9be04a`.
- Logs confirm `# tests 4` for isolated unit tests and `20 passed (12.8s)` for the mock-browser suite.
- This is mocked/client-side verification only; it does not establish live Auth, RLS, Storage, or Edge Function security.
- Remaining CI warnings include Node.js 20 action-runtime deprecation and Node `punycode` deprecation.

### Profile directory policy — confirmed
- Fresh `pg_policies` read confirms `profiles_authenticated_directory_read`: command SELECT, role authenticated, predicate `true`.
- Fresh `information_schema.role_table_grants` read confirms `authenticated` has table-level SELECT on `public.profiles`.
- This combination allows any authenticated user to select all profile rows and all columns available through that table grant. RLS does not narrow the row set for this policy.
- Separate self-only INSERT and UPDATE policies exist, but they do not constrain the broad SELECT policy.
- Severity remains ERROR for privacy scope. No policy or grant was changed.

### Conversation and attachment policy spot-check
- `conversation_members_member_select` and `conversations_member_select` require `private.is_conversation_member(...)`.
- `attachments_member_select` requires conversation membership.
- `attachments_sender_insert` requires uploader = auth.uid(), conversation membership, and a message in that conversation sent by the caller.
- `attachments_owner_delete` requires uploader = auth.uid() and current conversation membership.
- These policy expressions are encouraging but are not a substitute for cross-user tests using real JWT roles and Storage object policies.

### Migration history drift — reconfirmed
- Live migration ledger currently contains 21 versions (from `20261218085151` through `20261218140132`).
- Experimental branch contains only three checked-in SQL migration files under `supabase/migrations/`.
- Therefore the repository migration chain cannot reproduce the live schema as currently checked in. This remains a BLOCKER for safe schema integration, migrations, and any production rollout.
- Do not create/apply a profile privacy migration until the complete authoritative history is recovered and reconciled.

### Supabase security advisor
- Current security issue scan is complete and reports one warning: `auth_leaked_password_protection` — leaked-password protection is disabled.
- This is an outstanding security warning, not evidence that a specific account password is compromised. Remediation depends on the available Auth plan/features; do not change plan or incur cost without owner approval.

### Non-actions
- All database reads above were read-only.
- No production policies, grants, Auth settings, Storage settings, Edge Functions, migrations, or project configuration were modified.

## Username login abuse-control review — latest read-only inspection

- `public.consume_krovex_auth_attempt(text,text,integer,integer)` is `SECURITY DEFINER` with an empty `search_path`; its body validates the identifier hash/action/limit/window and atomically increments a per-identifier counter.
- Its EXECUTE grants currently show only `postgres` and `service_role`; no `PUBLIC`, `anon`, or `authenticated` grant was returned.
- The private rate-limit table has RLS enabled, a service-role-only ALL policy, and no table grants to `anon` or `authenticated` in the inspected grant results.
- Username-login currently applies 8 attempts per 900-second window per HMAC(username) key. The HMAC uses `KROVEX_AUTH_RATE_LIMIT_SECRET` when configured, otherwise the service-role key.
- This is a per-username limiter, not a network-wide/IP/global abuse limiter. A caller can submit many distinct usernames and create distinct keys; the rate-limit table has no expiry/created-at column in the inspected schema. Current row count was 0 at inspection time.
- The expected `cron.job` relation was unavailable in this database, so a database cron cleanup job could not be verified. Do not infer that no external cleanup exists.
- Classify missing multi-dimensional abuse controls and unverified key-retention cleanup as WARNING for the authentication service. Before launch, design bounded retention/cleanup and an additional abuse-control layer that does not trust spoofable client headers. No production changes were made.

## CI action runtime update
- Updated the experimental browser workflow to `actions/checkout@v7` and `actions/setup-node@v7.2.0`.
- Run `51552990537` completed successfully: 4 isolated unit tests and 20 mock-browser tests passed (10.5s). The earlier Node.js 20 action-runtime and Node `punycode` deprecation warnings were absent from the filtered log output for this run.
- Artifact upload remains conditional on failure; its action version is reviewed separately.

## Final CI and advisory snapshot
- The workflow now pins `actions/checkout@v7`, `actions/setup-node@v7.2.0`, and `actions/upload-artifact@v7.0.2`.
- Latest full run `51553225917` completed successfully: 4 isolated unit tests and 20 mock-browser tests passed (11.7s).
- The latest run log contains no Node.js 20 action-runtime or `punycode` deprecation warnings. A Git author-identity hint remains informational only.
- Supabase's all-category advisor scan reported 24 unused-index INFO findings in addition to the single leaked-password-protection WARNING. These are not automatic deletion recommendations; do not remove indexes without query-plan and workload evidence.
