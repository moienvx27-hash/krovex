# KROVEX Media Storage Security Audit — 2026-12-24

## Scope and method
Read-only inspection of the configured Supabase project and the experimental branch. No SQL writes, migrations, Storage changes, Auth changes, deployment, or production release were performed.

## Verified live configuration

### Bucket
- Bucket: `krovex-chat-files`
- Public: `false` (private bucket)
- Maximum object size: `52,428,800` bytes (50 MiB)
- Allowed MIME types: JPEG, PNG, WebP, GIF, PDF, plain text, MPEG/MP4/OGG/WebM audio, MP4/WebM video.

### Storage object policies
The current `storage.objects` policies inspected are:
- SELECT: authenticated users; bucket must be `krovex-chat-files`; object path must have at least two folders; first folder is cast to conversation UUID and must pass `private.is_conversation_member(...)`.
- INSERT: authenticated users; same bucket and folder shape; second folder must equal `auth.uid()`; first folder must pass the conversation-member check.
- DELETE: authenticated users; same bucket/folder checks; second folder must equal `auth.uid()`; first folder must pass the conversation-member check.
- No UPDATE policy was present in the returned policy set.

### Attachment and message policies
- `message_attachments` SELECT is member-only.
- Attachment INSERT requires `uploaded_by = auth.uid()`, conversation membership, and a matching message authored by the current user in the same conversation.
- `messages` INSERT requires sender identity and conversation membership; channel message insertion is restricted to conversation admins.
- These policy expressions provide useful authorization controls; they do not prove file-content safety or complete application-level correctness.

## Client behavior verified in branch
- Files are uploaded to the private bucket under `{conversation UUID}/{user UUID}/{random UUID}-{safe filename}`.
- The UI requests a 60-second signed URL only after the user presses the attachment action.
- Image/GIF preview uses an image element; audio/video use native media controls; other files become links opened in a new tab with `noopener noreferrer`.
- Client upload allowlist and 50 MiB check match the currently inspected bucket configuration.
- Client-side checks are usability controls, not security boundaries.

## Remaining risks / limitations

1. **BLOCKER — file-content validation not verified.** No server-side file signature / magic-byte validation or safe media processing was evidenced in this audit. MIME type is client-supplied and cannot be trusted alone.
2. **WARNING — signed URL revocation window.** A signed URL remains usable until expiry even if a member is removed after the URL was issued. Current client requests 60 seconds; this is a short but non-zero access window.
3. **WARNING — storage path parsing.** Policies cast the first folder name to UUID. Malformed path segments may cause a database cast error; this should be tested safely before changing policy logic.
4. **WARNING — orphan cleanup.** Upload succeeds before message and attachment metadata inserts. Client attempts to remove the object if the message insert fails, but cleanup reliability for interrupted clients and attachment-index insert failures has not been demonstrated.
5. **WARNING — browser mock is not a security test.** Mock tests validate UI behavior only; they do not exercise Supabase JWT, Storage RLS, signed URL authorization, or membership removal.
6. **INFO — size limit.** The current bucket maximum is 50 MiB. A 100 MB target is not supported by this configuration.

## Reliability correction applied in experimental branch
A code-path review found that the upload handler previously removed the uploaded object from its catch block even when the message row had already been persisted. A later message refresh failure could therefore leave a persisted message pointing at a deleted object. Commit `2099ff3f4639108973968af16c8dcdd16b6d28be` adds a `messagePersisted` guard: object cleanup is now attempted only before the message insert succeeds; if refresh fails after persistence, the UI reports that the file was sent and asks the user to reopen the conversation instead of deleting the object. This correction is in the experimental branch and is awaiting the browser CI run. It does not solve interrupted-client orphan cleanup or the attachment-index failure case.

## Browser test evidence
- Run: https://github.com/moienvx27-hash/krovex/actions/runs/51570089470
- Commit tested: `e4cea0fef25be36177044db1ac6d460a7ed46a1d`
- Result: 20 passed.
- Covered: image/GIF preview, audio/video controls, document link safety attributes, and retryable UI after a signed-URL error.
- Not covered: real Supabase authorization or actual media bytes/playback.

## Gate before release
- Add server-side content validation and a safe media handling plan.
- Add authenticated integration tests against an isolated test project for member/non-member access, upload path ownership, signed URL denial, and access after membership removal.
- Decide acceptable signed URL lifetime and document revocation semantics.
- Add reliable cleanup for orphaned objects and attachment metadata.
- Reconcile the existing migration-history drift before any schema or policy migration.
- Keep production changes blocked until reviewed and explicitly approved by the owner.

## Change control
This document records observations only. It does not authorize or apply production changes.
