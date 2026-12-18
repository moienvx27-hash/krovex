# KROVEX Messaging Core — Architecture Notes

## Research and design decisions

This design borrows established engineering ideas, not proprietary source code or undocumented internals.

### Signal: key evolution and forward secrecy

Signal's published Double Ratchet derives a unique message key for each message and evolves sending/receiving chains. Its documentation describes forward security and break-in recovery. KROVEX will not implement cryptography itself. End-to-end encryption is a separate, security-critical milestone and must use a reviewed implementation/protocol with multi-device key management and recovery design.

Reference: https://signal.org/docs/specifications/doubleratchet/
Initial key agreement reference: https://signal.org/docs/specifications/pqxdh/

### Telegram: transport and message reliability

Telegram's public MTProto documentation separates API, cryptographic and transport layers and describes acknowledgements, message identifiers, sequence numbers and status queries. KROVEX adopts the general engineering lessons of explicit message identity, acknowledgement/read state and retry-safe client message IDs. It does not copy MTProto or claim protocol compatibility.

Reference: https://core.telegram.org/mtproto/
Detailed protocol reference: https://core.telegram.org/mtproto/description

### Matrix: rooms, membership and extensible events

Matrix provides explicit room membership, power levels, event-based state and optional end-to-end encryption. KROVEX adopts conversation membership and owner/admin/member roles, with channels restricted to admin posting in the first schema. Federation and Matrix protocol compatibility are not part of this release.

Reference: https://spec.matrix.org/latest/
Client-server API: https://spec.matrix.org/latest/client-server-api/

### Supabase Realtime: persistence versus live delivery

Postgres remains the source of truth. Realtime events are notifications that clients reconcile with persisted rows; they are not the only copy of a message. The first release uses filtered Postgres Changes for message rows. Presence and Broadcast are reserved for online state, typing and high-fanout ephemeral events. Supabase notes that Postgres Changes authorizes each subscriber and processes changes serially; for high fan-out, Broadcast should be evaluated and load-tested.

Reference: https://supabase.com/docs/guides/realtime
Postgres Changes scaling notes: https://supabase.com/docs/guides/realtime/postgres-changes

### Expo: one client codebase

Expo is used for the Android and web client with TypeScript. Stable SDK 58 targets React Native 0.88 and React 19.3.0. SDK 59 is currently beta and is intentionally not used as the production baseline.

Reference: https://docs.expo.dev/versions/latest/
SDK 58 release: https://expo.dev/changelog/sdk-58

## Current core contracts

- Postgres is authoritative for conversations, membership, messages, receipts and attachment metadata.
- Every exposed application table has RLS enabled and explicit grants.
- A user can only read conversations where they are a member.
- A message sender must be the authenticated user and a current conversation member.
- Channel message creation is limited to owners/admins.
- Direct conversations cannot be expanded by adding a third participant through the membership insert policy.
- Message identity fields are immutable; message edits are time-limited.
- Attachments live in a private bucket and use `conversation_id/user_id/file_id` object paths.
- Native session persistence uses Expo SecureStore; web uses browser storage.
- Client-generated `client_message_id` values provide a basis for retry deduplication and optimistic reconciliation.

## Explicit non-goals / unfinished work

- No end-to-end encryption is active. The database currently stores message bodies as plaintext.
- Username/password sign-up and sign-in are not wired; Supabase Auth providers remain disabled.
- Direct-chat deduplication and safe membership lifecycle RPCs are still required.
- The current client has no persistent offline outbox, push notifications, calls, stories or AI feature.
- No production load test or authenticated RLS integration test has been completed.
- The Supabase schema was applied directly and verified; the source migration is in this repository, but migration history reconciliation is pending.
