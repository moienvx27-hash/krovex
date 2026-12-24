# KROVEX Attachment Upload Policy — 100 MB Target (Draft)

Status: BLOCKED — infrastructure plan limit prevents implementation on the current Supabase Free plan.
Scope: Engineering requirement and verification plan only. This document does not change application code, Storage settings, database schema, or production infrastructure.

## Product requirement
- Maximum size per image or video: 100 MiB = 104,857,600 bytes.
- Apply the same per-file ceiling to all supported image/video formats unless a later product decision defines a lower type-specific ceiling.
- Do not silently downgrade, split around, or bypass the provider's global limit.
- Until the infrastructure supports 100 MiB, the product must report the actual current limit clearly and reject larger files before upload.

## Verified current constraints
- Supabase organization plan: Free.
- Current Storage bucket: `krovex-chat-files`.
- Current bucket file_size_limit: 50 MiB (recorded in the prior read-only audit).
- Supabase's current Storage upload-limits documentation states that Free projects cannot set the global file-size limit above 50 MB; bucket limits cannot exceed the global limit.
- Therefore, changing only the bucket setting or client-side validation cannot make 100 MiB uploads work.
- No plan upgrade or paid service is authorized by this draft.

References:
- https://supabase.com/docs/guides/storage/uploads/file-limits
- https://supabase.com/docs/guides/storage/uploads/resumable-uploads
- https://supabase.com/docs/guides/storage/security/access-control

## Implementation gate
Before enabling 100 MiB uploads:
1. Owner explicitly approves any required paid plan and recurring cost after seeing the exact quote.
2. Confirm global Storage limit >= 104857600 bytes and bucket limit = 104857600 bytes (or lower only if product changes).
3. Confirm the application uses resumable TUS uploads for files larger than 6 MB, with progress, cancellation, retry, and resume after connection loss.
4. Keep the bucket private. Preserve membership-based SELECT and INSERT authorization; verify path ownership and conversation membership on every operation.
5. Validate size and allowlisted MIME types on the client for UX and on a trusted server-side boundary for enforcement. Do not trust the browser-provided MIME type alone; verify file signatures/content where feasible.
6. Ensure metadata records exact byte size, content type, storage path, uploader, and conversation; reject mismatches.
7. Make upload/message/index creation idempotent. Recover ambiguous responses without duplicate messages or orphaned objects.
8. Add rate limits and per-user storage quotas; define retention and cleanup for abandoned uploads.
9. Never expose private objects through public URLs. Use authenticated reads or short-lived signed URLs after membership authorization.
10. Add observability for upload duration, failures, retries, rejected sizes, and quota events without logging file contents or secrets.

## Required test matrix
- Boundary sizes: 0 bytes, 1 byte, 6 MiB, 50 MiB, 50 MiB + 1 byte, 99 MiB, 100 MiB, 100 MiB + 1 byte.
- Types: valid JPEG/PNG/WebP/GIF and MP4/WebM; spoofed MIME, extension mismatch, malformed/corrupt files, unsupported types.
- Network: disconnect during chunk upload, reconnect/resume, lost success response, duplicate retry, cancellation, expired upload URL.
- Authorization: non-member read, non-member upload, wrong conversation path, user A reading/deleting user B's object, unauthenticated access.
- Abuse/resilience: rapid repeated uploads, quota exhaustion, oversized payload, concurrent uploads, storage/database partial failure, orphan cleanup.
- Regression: ensure ordinary messages, existing attachments, conversation switching, logout, and mobile layouts remain functional.

## Release criteria
- 0 open BLOCKER or ERROR findings in the reviewed upload scope.
- All boundary, security, recovery, and regression tests pass against a real isolated test environment.
- Storage global and bucket limits are independently verified from project settings/API.
- No production rollout until owner approval and rollback steps are documented.
