# KROVEX Messenger — Attachment Acceptance Test Plan

Status: test plan only. No production or database changes are made by this document.

## Verified implementation baseline

- The browser accepts these MIME types: JPEG, PNG, WebP, GIF, PDF, plain text, MPEG audio, MP4 audio, OGG audio, WebM audio, MP4 video, and WebM video.
- The client rejects files larger than 50 MiB before upload.
- The `krovex-chat-files` Storage bucket is private, has a 50 MiB limit, and lists the same MIME allowlist.
- The client stores objects under `<conversation_id>/<user_id>/<random-id>-<sanitized-name>`.
- The client uploads the object, inserts a `messages` row with storage metadata, then inserts a `message_attachments` row.
- A failure inserting `message_attachments` is currently logged but does not fail the send flow.
- The current catch path attempts to remove the uploaded object whenever an error occurs after a path has been assigned. This needs special care when the message insert may have committed but its response was lost.
- The client currently does not supply a stable `client_message_id` for file messages. The database has a unique idempotency index for text-message identity, but the file path does not currently use that mechanism.
- File downloads request a signed URL with a 60-second lifetime.

## Automated browser tests

- [ ] Unsupported MIME is rejected before any Storage upload attempt.
- [ ] A file larger than 50 MiB is rejected before any Storage upload attempt.
- [ ] A file at the exact 50 MiB limit passes the client-side size check.
- [ ] Every listed MIME type is accepted by the client-side allowlist.
- [ ] A valid file selection clears the input after the flow finishes.
- [ ] A failed upload does not create a message or attachment-index row.
- [ ] A simulated lost response after message commit does not delete the already-referenced object.
- [ ] Retrying the same file send does not create duplicate message rows or duplicate visible bubbles.
- [ ] An attachment-index insert failure is surfaced or recovered, rather than silently leaving inconsistent state.

Mock browser tests do not prove Supabase Storage, database RLS, or real-account behavior.

## Supabase acceptance tests (owner-managed test accounts only)

- [ ] A conversation member can upload a file to a path scoped to that conversation and their own user ID.
- [ ] A non-member cannot upload to that conversation.
- [ ] A user cannot upload into another user's path segment.
- [ ] A conversation member can read an authorized file; a non-member cannot read it.
- [ ] The bucket remains private; file access is through an authorized signed URL.
- [ ] The signed URL works for the configured short lifetime and is no longer usable after expiry.
- [ ] The database message metadata and `message_attachments` row agree on message ID, conversation ID, storage path, MIME type, file name, and byte size.
- [ ] Database limits reject a file metadata row with a byte size over 50 MiB.
- [ ] A failed attachment-index insert is recoverable without leaving an untracked or inaccessible file.
- [ ] A simulated ambiguous network outcome after message commit is recoverable without deleting the referenced object or creating duplicate messages.

Do not use production conversations or other users' files for acceptance testing. Use only owner-controlled test accounts and disposable test conversations.

## Release blockers

- The ambiguous message-insert outcome and cleanup behavior must be fixed and covered by tests.
- File-message idempotency must be designed and verified against the existing database constraints before implementation.
- Attachment-index consistency must have an explicit recovery policy.
- Real Supabase Storage and RLS acceptance tests remain outstanding.

## Evidence boundary

The current database structure and policies were inspected read-only. This document does not assert that the real-account acceptance tests have passed. No migration, RLS policy, Storage configuration, or production data was changed.
