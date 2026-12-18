# M3 browser-mock scope and known limitations

## What M3 verifies

M3 verifies the browser UI send path against the repository's in-memory Supabase test double. The mock is test-only and is not used by production builds.

The M3 tests verify that:

- Sending through the message composer inserts a message row into `mockState.messages`.
- A generated `mock-message-N` ID skips IDs already present in the seeded message rows.
- Explicit duplicate message primary keys are rejected with a PostgreSQL-style `23505` error, without partially inserting the batch.
- `.insert(row)` persists the row but returns `{ data: null, error: null }` when `.select()` is omitted.
- `.insert(row).select()` returns an array of inserted rows.
- `.insert(row).select().single()` returns one row as an object.
- `.single()` returns `PGRST116` when the result does not contain exactly one row.
- The UI displays the sent message, clears the composer, and reloads the message after switching conversations.
- M2 display/filter/order/limit assertions remain in place and unchanged.

## Explicitly out of scope

The browser mock is not a real PostgREST, PostgreSQL, Auth, RLS, or Realtime emulator. Passing these tests does not establish production Supabase behavior.

In particular, M3 does **not** implement or verify:

- A unique constraint or idempotency guarantee for `client_message_id` and repeated client retries.
- Automatic Realtime event delivery.
- Deduplication when the same message is received once from the REST insert response and again from Realtime.
- Multi-device delivery, real network failures, JWT enforcement, or two-account integration behavior.

The existing M2 UI deduplication coverage concerns repeated message IDs in the message-loading/rendering path; it must not be interpreted as proof of end-to-end send idempotency or REST/Realtime race handling.

These limitations must remain visible in the M3 review. Realtime/REST overlap and retry idempotency require dedicated later-stage tests against the relevant behavior; they must not be claimed as completed by M3.


## M3 review disposition

Independent review approved M3 on 2026-12-18. The four required CI workflows passed on the reviewed SHA `5ae4112da207251733534a14dc0798aa1fa45944`:

- Message Core Push: SUCCESS (50347877565)
- Message Core Pull Request: SUCCESS (50347889278)
- Playwright Push: SUCCESS (50347877695)
- Playwright Pull Request: SUCCESS (50347889269)

The browser test uses Playwright `toHaveValue('')` to verify that the message input is cleared. This approval is limited to the M3 browser-mock scope above; it is not real-Supabase end-to-end certification.
