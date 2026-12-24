# KROVEX Test Isolation and Final Verification Policy

Status: DRAFT — documentation only.
This policy does not create infrastructure, modify Supabase, run tests, or change production behavior.

## Non-negotiable isolation boundary
- Production Supabase project and production GitHub deployment are read-only during development and verification.
- No load, stress, fuzz, destructive, malformed-payload, or upload-boundary tests may target production.
- No real user data, credentials, access tokens, or production storage objects may be copied into test environments.
- Test data must be synthetic and disposable.
- All test runs must identify their target environment and commit SHA in the report.

## Required environments
1. Local/static review: source inspection, lint, type checks, dependency and secret scanning.
2. CI test environment: unit, integration, browser, accessibility, and regression tests using mocks or isolated test services.
3. Dedicated isolated backend: only after owner-approved isolated Supabase branch/project and test credentials exist. It must have separate Auth, database, Storage, Edge Functions, and secrets from production.
4. Final verification: a clean, reproducible run against the isolated backend after implementation is frozen. No production stress testing.

## Test sequence
- Source and dependency review.
- Unit tests for validation, authorization helpers, message idempotency, and upload state transitions.
- Integration tests for Auth, RLS, Storage policies, Edge Functions, and database transactions.
- Browser tests for Persian/English, RTL/LTR, mobile/desktop layouts, attachment flows, and error states.
- Security tests: cross-user and non-member access denial, MIME spoofing, path traversal, oversized files, replay/duplicate requests, expired sessions, and rate-limit behavior.
- Resilience tests: network interruption, resumable upload, duplicate retry, partial failure, orphan cleanup, and reconnect behavior.
- Performance tests only in isolated infrastructure with explicit resource ceilings and synthetic traffic.
- Final regression run on the frozen candidate commit.

## 100 MiB image/video requirement
- Target per-file maximum: 104,857,600 bytes.
- Do not claim support until the provider global limit and bucket limit are both verified at or above the target.
- Use resumable uploads for large files, with progress, cancel, retry, and resume.
- Keep Storage private and authorize every upload/read/delete against conversation membership and object ownership.
- Enforce size/type limits at a trusted boundary; client checks are only for user experience.
- Verify actual content signatures where feasible; do not trust filename or browser MIME alone.
- Test exact boundaries: 0, 1 byte, 6 MiB, 50 MiB, 50 MiB+1, 99 MiB, 100 MiB, 100 MiB+1.
- Verify quota, rate limits, idempotency, cleanup, and no duplicate messages/orphan objects.

## Release gate
- 0 open BLOCKER and ERROR findings in the reviewed scope.
- Every test report includes commit SHA, environment, test data provenance, and logs with secrets redacted.
- Any warning or disabled control is documented with owner decision and mitigation.
- No production migration, deployment, plan upgrade, or destructive operation without explicit owner approval.
- UI redesign begins only after the backend/security acceptance criteria are met.

## Device impact
- Heavy tests must run in CI or isolated cloud infrastructure, never on the owner's phone.
- Mobile device use is limited to optional manual smoke checks after the test candidate is stable.
- The assistant cannot guarantee the ChatGPT app/device will never freeze, but it will not intentionally run workloads on the phone.
