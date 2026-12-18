# M4 — Idempotent text sending and REST/Realtime convergence

Status: Started — implementation and tests pending.
Parent: KROVEX Phase 1, PR #9. Keep PR #9 Draft and Unmerged.

## Verified production schema facts (read-only Supabase inspection, 2026-12-18)

- `public.messages.client_message_id` is UUID, NOT NULL, with default `gen_random_uuid()`.
- Valid unique index `messages_sender_client_id_unique` exists on `(sender_id, client_message_id)`.
- Valid unique index `messages_client_idempotency_uidx` exists on `(sender_id, conversation_id, client_message_id)`.
- Both indexes were reported valid and ready by PostgreSQL.
- The current text composer insert in `app.js` does not send an explicit `client_message_id`; PostgreSQL therefore generates a new UUID for every insert. This satisfies NOT NULL but does not make retries idempotent.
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
