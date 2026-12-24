# Attachment Upload Reliability — Design Draft (No Storage Changes Applied)

Date: 2026-12-24
Status: DRAFT — no code rollout or infrastructure changes approved.

## Current verified client behavior

The experimental client currently:
- Rejects zero-byte files.
- Allows a defined MIME list and enforces a 50 MiB client-side size ceiling.
- Uses a private Storage bucket.
- Builds a deterministic bounded-memory fingerprint from 1 MiB chunks to retain retry identity.
- Uploads the object before creating the message and attachment index.
- Attempts to recover after ambiguous upload/insert responses by checking the exact object/index.
- Retains retry identity in an in-memory map only; reloads, tab closure, or device restart lose that map.
- Uses ordinary Storage `upload()`, not resumable TUS.

Client-side MIME and size checks are usability controls, not security boundaries. A client can be modified. Server-side policy and trusted file inspection remain required.

## Important platform limit

The currently inspected Supabase plan has a 50 MB maximum object-size setting. TUS improves interruption recovery and upload progress; it does not override the project's configured maximum object size. A 100 MB target is blocked until the provider plan/configuration supports it. No paid upgrade or limit change is assumed or authorized.

## Proposed staged design

### Stage A — safe resumability within the current 50 MB cap
1. Keep the existing private bucket and conversation/user-scoped object paths.
2. Adopt the supported Supabase Storage TUS upload flow for eligible files, with resumable upload URLs, progress, pause/cancel, and retry.
3. Bind each upload attempt to the authenticated user, conversation, client-generated attachment ID, expected size, and content fingerprint.
4. Keep object names opaque; never place email addresses, usernames, or user-supplied raw paths in object keys.
5. On completion, create the message and attachment index idempotently; if the response is ambiguous, verify the exact object/index before retrying.
6. Do not delete an object when message/index commit status is ambiguous. Use a reviewed reconciliation process.

### Stage B — trusted validation and reconciliation
1. Add server-side validation of file size, declared MIME, file signature, and permitted file classes before making an attachment available to other members.
2. Treat client filename and MIME as untrusted metadata; sanitize display names and set safe download headers.
3. Use a short-lived, authenticated upload authorization mechanism with least privilege.
4. Add a scheduled reconciliation process only after its permissions and deletion rules are reviewed. It must identify orphan candidates, require a safe age threshold, and never delete objects referenced by messages or attachment rows.
5. Log non-sensitive lifecycle events and opaque IDs only; never log tokens or file contents.

### Stage C — 100 MB target
- Only after owner approval of provider capacity and cost, verify the new maximum object size and any required network/time limits.
- Update server-side and client-side limits together.
- Add isolated tests at boundary sizes (including 50 MB and 100 MB) using synthetic disposable files.
- Do not use the user's phone for load or large-file stress tests.

## Required isolated tests

- Unauthorized user cannot upload to another user's or conversation's path.
- Non-member cannot read, resume, replace, or delete an attachment.
- Upload interruption followed by resume completes exactly one object.
- Duplicate completion requests create one message and one attachment index.
- A lost response after object commit or message commit is recoverable without duplication.
- Zero-byte, oversized, malformed, disallowed, and MIME-spoofed test files are rejected by trusted validation.
- A file from another conversation cannot be indexed against this conversation.
- Expired upload authorization cannot be reused.
- Orphan reconciliation never deletes a referenced object.
- Storage object and attachment metadata remain private to authorized conversation members.

## Rollout / rollback

- First implement behind a feature flag in the experimental branch only.
- Preserve the current upload path as a controlled fallback until the isolated test suite passes.
- Do not change production bucket limits, policies, or Edge Functions before migration parity is resolved and exact changes are owner-reviewed.
- Rollback disables the resumable client path and restores the current upload path; it must not delete existing objects or attachment rows.

## Acceptance gate

No completion claim until TUS resume/retry, authorization boundaries, trusted validation, idempotency, and reconciliation all pass against an isolated Supabase environment. The 100 MB goal remains blocked while the provider maximum is 50 MB.

## Explicit non-actions

No production Storage configuration, policies, buckets, Edge Functions, database migrations, or plan upgrades were changed.
