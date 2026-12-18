# KROVEX branch reconciliation report

Date: 2026-12-18

## Branch topology
- `core-v1-foundation` and `core/v1-foundation` are diverged, not a simple ahead/behind pair.
- Comparison reports 27 commits unique to each side from their merge base.
- Directly merging either branch into the other is intentionally avoided until conflicts and database migration history are reconciled.
- `main` remains unchanged.
- Working integration branch: `integration/core-chat-reconciliation`, based on `core-v1-foundation`.

## Selected code carried forward
The newer development branch already contains the Expo app shell, chat UI, Supabase Broadcast API, poll API, social API and settings UI. The older branch contains a separate repository/hook implementation and a Postgres Changes realtime client. These were not copied wholesale because they duplicate the newer APIs and would switch the transport model away from private Broadcast.

The following compatible improvements were integrated into the newer chat API:
- Deterministic two-column cursor pagination using `created_at` and `id`, avoiding skipped messages with identical timestamps.
- Message sender identity is now read from `supabase.auth.getUser()`; callers no longer supply a sender UUID to the send API.
- Poll vote identity is likewise derived from the authenticated session; callers no longer supply a voter UUID.
- Retry lookup for a message idempotency key is scoped to the authenticated user.

## Known migration issue
The older branch's `20261218123000_krovex_messaging_core_v1.sql` source contains malformed dollar-quote delimiters in several PL/pgSQL function bodies (for example `AS $` / `$;` instead of a matching `AS $$` / `$$;`). Do not execute this file as-is. The currently applied database migration history remains authoritative; do not replay schema SQL just to reconcile filenames.

## Verification still required
- CI typecheck for this integration branch.
- Compare the applied Supabase migration versions with tracked migration filenames and resolve naming/history differences without reapplying existing schema.
- Re-run Supabase Advisor and RLS coverage checks.
- Two-account end-to-end messaging tests require working signup/login; no test accounts currently exist.
- Do not merge this branch into `main` until these checks pass.
