# M4 — Idempotent text sending and REST/Realtime convergence

Status: Approved — M4 text-message idempotency slice. Approval is limited to the documented scope and does not certify production E2E.
Parent: KROVEX Phase 1, PR #9. Keep PR #9 Draft and Unmerged.

## Verified production schema facts (read-only Supabase inspection, 2026-12-18)

- `public.messages.client_message_id` is UUID, NOT NULL, with default `gen_random_uuid()`.
- Valid unique index `messages_sender_client_id_unique` exists on `(sender_id, client_message_id)`.
- Valid unique index `messages_client_idempotency_uidx` exists on `(sender_id, conversation_id, client_message_id)`.
- Both indexes were reported valid and ready by PostgreSQL.
- The text composer now generates and sends an explicit `client_message_id` for each logical text send. PostgreSQL's `gen_random_uuid()` default remains a fallback for inserts that omit the field; the client-generated ID is what allows an uncertain retry to reuse the same idempotency key.
- The current Realtime INSERT callback and subsequent message reload converge through `upsertActiveMessage`, keyed by server message ID. M2 verifies the shared upsert behavior, but the REST-response/Realtime overlap has not yet been exercised as an end-to-end race.

## M4 scope

1. Give each logical text-message send a client-generated UUID and retain it across an uncertain network retry of the same unchanged draft.
2. If a retry receives unique-violation `23505`, fetch the existing row using the authenticated sender, conversation, and client message ID; treat it as success only when that exact row is found.
3. Do not silently treat unrelated unique violations or a missing matching row as success.
4. Preserve the existing RLS boundary; do not use service-role credentials or broaden policies.
5. Extend the browser mock to enforce the existing client-message uniqueness rule.
6. Add tests for first send, retry after a simulated lost response, changed draft obtaining a new ID, wrong-conversation/wrong-sender non-matches, and REST/Realtime delivery of the same server message ID without duplicate DOM rows.
7. Keep existing M2 and M3 assertions intact.

## Explicit non-goals

- No database migration or index/policy changes are planned; the required unique indexes already exist and are valid.
- No automatic Realtime Replay adoption; the current database-change subscription is sufficient for the first M4 convergence tests.
- No file/media upload retry changes in this milestone. File upload has a separate upload/attachment/cleanup lifecycle and must not be mixed into text-message idempotency.
- No claim of full two-account or production network E2E from browser-mock tests alone. Real Supabase verification remains a separate release track.

## Acceptance gates

- The same client ID can never create two messages for the same sender (and the stronger sender/client-ID unique index remains respected).
- A retry after the first insert committed but its response was lost resolves to the original message row.
- A changed message body does not reuse an old pending client ID.
- REST/load and Realtime paths render one bubble for one server message ID.
- No raw database details are exposed to the UI.
- All four GitHub workflows pass on one final head SHA.
- Independent review must inspect the exact code and tests before M4 is marked complete.


## Implementation progress — 2026-12-18

Implemented in the current branch:

- Text sends now generate a client UUID and include it as `client_message_id`.
- Pending keys are held in a per-page Map keyed by sender, conversation, and exact draft body. This keeps retries for an unchanged draft stable across conversation switches while ensuring the same body in a different conversation receives a different key.
- A successful send removes its pending key. Sign-out clears all pending keys.
- A `23505` response is treated as a successful retry only after a matching row is fetched using sender, conversation, and client message ID.
- Other insert errors and duplicate conflicts without a matching row remain failures; the composer draft is preserved with a generic user-facing error.
- The mock now enforces sender/client-message-ID uniqueness and can simulate a committed insert whose HTTP response is lost.
- The M4 Playwright scenario verifies response-loss retry, Realtime delivery before REST retry resolution, one visible bubble, separate keys for the same body in different conversations, and a fresh key for a new body.

Verified CI on SHA `3c50758b5234f25c5331402eef3d21b7e1ab6899`:

- Message Core Push: SUCCESS (50349440054)
- Message Core Pull Request: SUCCESS (50349447988)
- Playwright Push: SUCCESS (50349440017)
- Playwright Pull Request: SUCCESS (50349447984)

## Remaining M4 work

- T23 now directly tests a `23505` where the same sender and client ID exist in a different conversation; the exact three-field lookup returns no row and the helper preserves the unique-violation error.
- Pending retry IDs remain in-memory for the active page session. This is accepted for the current M4 scope because the composer draft itself is not persisted across reload; a reload discards the unsent draft, so there is no supported post-reload retry of that draft to recover. If draft persistence is introduced later, the idempotency key must be persisted atomically with that draft before enabling post-reload retry.
- Add a real Supabase integration verification path when a separate test account and safe test environment are available. Mock CI is not production E2E.
- Review file/media retry separately; this M4 slice covers text messages only.

## Review clarification — global sender/client-ID uniqueness (2026-12-18)

- `messages_sender_client_id_unique` on `(sender_id, client_message_id)` makes each client message ID globally unique across **all conversations belonging to one sender**. This is the effective database-wide idempotency namespace for a sender.
- The three-column unique index `(sender_id, conversation_id, client_message_id)` is also present, but its uniqueness rule is logically subsumed by the two-column index while both remain valid. No index change is part of this M4 clarification.
- The client deliberately scopes its pending-ID map by sender, conversation, and exact draft body, and generates a fresh UUID for a new logical send. It therefore does not intentionally reuse one ID across conversations.
- If a request nevertheless reuses the same sender/client ID in another conversation, the two-column index raises `23505`. The recovery lookup intentionally still requires the exact `(sender_id, conversation_id, client_message_id)` tuple. It finds no row in the requested conversation and returns the original unique-violation as a failure. This is the expected fail-closed behavior, not a successful replay: a row from another conversation must never be reported as the requested conversation's sent message.
- T23 exercises this exact case: same sender and client ID, different stored conversation, `23505`, no exact tuple match, and `replayed:false` with the error preserved. It is not a missing-recovery defect.
- Do not broaden recovery to sender/client ID alone. Doing so could return a message belonging to another conversation and incorrectly claim the current send succeeded.

## Manager approval and scope boundary — 2026-12-18

M4 is approved for the text-message idempotency and Mock-based REST/Realtime convergence scope after review of the implementation, T23, the complete document, and four successful GitHub workflows on one final head SHA.

Accepted limitations and boundaries:

- Pending IDs are page-memory only. This is acceptable while composer drafts are not persisted; a reload loses the unsent draft too. If draft persistence is added, persist its idempotency key together with the draft before supporting retry after reload.
- File/media sending is explicitly outside M4 and must receive its own idempotency and cleanup design in the file/media stage.
- Browser Mock tests are not real Supabase E2E. Real JWT, two-account, production Realtime and network verification remain release-validation work (planned for the comprehensive validation stage); this approval must not be described as production E2E certification.

This approval authorizes progression to M5 implementation, but does not authorize merging PR #9. Keep PR #9 Draft and Unmerged until the project manager explicitly approves merge.
