# KROVEX

KROVEX is being rebuilt as a shared Android + Web messaging application.

## Architecture

- **Client:** Expo SDK 58 + React Native 0.88 + TypeScript.
- **Backend:** Supabase Postgres, Auth, Realtime and private Storage.
- **Authorization:** Row Level Security on every exposed application table.
- **Messaging:** durable Postgres messages, per-conversation membership, read/delivery receipts and realtime inserts.
- **Files:** private `krovex-chat-files` bucket. Object paths follow `conversation_id/user_id/file_id`.
- **AI:** planned as a separate server-side feature with server-enforced quotas.

## Database foundation

The messaging schema source is `supabase/migrations/20261218123000_krovex_messaging_core_v1.sql`.
The corresponding schema has been applied directly to the connected Supabase project and verified. The direct SQL execution has not yet been registered in Supabase's migration history; the source migration is kept in this repository for version control and future migration reconciliation.

Tables:
- `conversations`
- `conversation_members`
- `messages`
- `message_receipts`
- `message_attachments`

## Local setup

1. Use Node.js 22.13 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Add the Supabase project URL and **publishable** key only.
5. Run `npm run start` or `npm run web`.

Never place a Supabase secret/service-role key in the client or commit it to Git.

## Important implementation status

This is a backend and client foundation, not a production-ready messenger yet. The username/password authentication adapter is still pending. The current Supabase Auth configuration has email and phone providers disabled, so end-user sign-in has not been validated.

End-to-end encryption is not enabled. Message bodies are currently stored as ordinary database text and must not be described as end-to-end encrypted. A future E2EE release must use a reviewed protocol/library such as Signal's published specifications; KROVEX must not invent its own cryptography.

Before public release, complete authenticated integration tests, direct-chat deduplication, membership lifecycle, push notifications, rate limits, abuse controls, backups/restore tests, dependency lockfile, and an independent security review.
