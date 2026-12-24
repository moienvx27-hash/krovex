# KROVEX Messenger — File Send Recovery Test Matrix

Status: test specification only. No production code, database, Storage, or account data is changed by this document.

## Purpose

Prove that a file send can recover from ambiguous network outcomes without deleting an object referenced by a committed message, creating duplicate messages, or silently losing the attachment index.

## Test fixtures

- Use the browser-only Supabase mock and disposable in-memory state.
- One mock authenticated user and one mock group conversation membership.
- Keep Storage objects, message rows, and attachment-index rows as separate collections.
- Give each simulated operation a deterministic failure switch so each failure boundary can be exercised independently.
- Never use real user files or production conversations in these tests.

## Required scenarios

| ID | Failure boundary | Expected invariant |
|---|---|---|
| FS-01 | Unsupported MIME | No Storage object, message, or attachment row is created. |
| FS-02 | File exceeds 50 MiB | No Storage object, message, or attachment row is created. |
| FS-03 | Storage upload fails before commit | No message or attachment row exists; no unrelated object is removed. |
| FS-04 | Storage upload commits but response is lost | Retry reuses the same attempt identity and path; it verifies the existing object before continuing. |
| FS-05 | Message insert fails before commit | Uploaded object remains associated with the pending attempt and can be retried safely. |
| FS-06 | Message insert commits but response is lost | Retry finds the message by sender, conversation, and client message UUID; it does not delete the referenced object or create a second message. |
| FS-07 | Attachment-index insert fails | The committed message and object remain intact; retry repairs or reports the missing index row. |
| FS-08 | Attachment-index insert commits but response is lost | Retry finds the existing index row and does not create a duplicate. |
| FS-09 | User switches conversations during upload | Completion may finish for the original conversation, but it must not render or attach the file to the newly selected conversation. |
| FS-10 | User signs out during upload | No subsequent UI update may expose the prior user's file state; cleanup must not delete an object referenced by a committed message. |
| FS-11 | Retry uses same file attempt | Same sender/conversation/client UUID and same Storage path are reused. |
| FS-12 | User intentionally sends the same file again after a confirmed success | A new attempt identity is generated; the new intentional send is not mistaken for a retry. |

## Assertions

For every scenario, inspect all three independent stores:

1. Storage object set.
2. Message rows, including `client_message_id` and `metadata.storage_path`.
3. Attachment-index rows, including `message_id`, `conversation_id`, and `storage_path`.

Required consistency invariant for a completed send:

- Exactly one message exists for the attempt identity.
- Exactly one Storage object exists at the attempt path.
- Exactly one attachment-index row references that message and path.
- The message and attachment row agree on conversation, path, MIME type, file name, and byte size.

For any ambiguous outcome, preserve potentially referenced objects. Delete an object only after a successful authoritative check proves that no committed message references that exact path.

## Implementation gate

Do not change the production file-send flow until:

- The mock can simulate independent Storage upload, message insert, and attachment-index failures.
- FS-04 through FS-08 pass.
- Retry identity survives a lost response and a user reselecting the same pending file.
- A confirmed successful send clears its pending attempt so a later intentional send receives a new identity.
- Real Supabase behavior is subsequently checked with owner-controlled test accounts before release.

## Evidence boundary

This matrix is a specification, not a report of completed tests. Mock results cannot prove Supabase Storage behavior, RLS enforcement, or real network recovery. No database migration or policy change is proposed here.
