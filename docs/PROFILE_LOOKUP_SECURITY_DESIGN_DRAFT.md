# KROVEX Username Lookup & Profile Privacy — Design Draft

**Status:** DRAFT / NOT APPROVED / NOT APPLIED  
**Date:** 2026-12-24  
**Scope:** Security design only. No SQL, migration, policy, grant, RPC, Edge Function, or live configuration was changed.

## 1. Verified read-only findings

- `public.profiles` has an authenticated SELECT policy named `profiles_authenticated_directory_read` with predicate `true`.
- Authenticated currently has SELECT privileges on profile columns including `id`, `username`, `full_name`, `avatar_url`, `is_verified`, `account_type`, `bio`, `created_at`, and `updated_at`.
- The observed profile INSERT and UPDATE policies are scoped to `auth.uid() = id`.
- No existing public/private function with a profile-lookup or username-lookup name was found in the inspected routine list.
- Existing direct-conversation RPCs accept a target user UUID. The browser currently resolved usernames by querying `profiles` first; that client-side directory lookup is now disabled in the experimental branch.
- Group member lookup/add by username is also disabled. The older sidebar add-member path that queried `profiles` directly has been replaced with a non-querying guard.
- Existing direct-conversation rendering still fetches the peer's `username,full_name` by the peer UUID obtained from the current user's own `conversation_members` rows. This is a member-context UI query, but the broad SELECT policy does not enforce that context. Replace it with a reviewed member-scoped peer-profile RPC/view before removing the broad policy; otherwise existing direct-chat display may lose peer names or fail.

These are a read-only snapshot, not proof of the complete schema history or a substitute for JWT testing.

## 2. Security objective

Allow a signed-in user to start a direct conversation or add an eligible member using an exact username, without exposing a searchable profile directory, returning arbitrary profile IDs, or permitting prefix/wildcard enumeration.

## 3. Proposed server-side contract (design only)

### A. Direct conversation request

Proposed RPC concept: `public.request_direct_conversation_by_username(p_username text)`.

- Require `auth.uid()` and reject anonymous callers.
- Normalize and validate username using the single canonical username rule already used by registration/login; do not silently invent a second normalization rule.
- Exact equality only. No LIKE, ILIKE, prefix, substring, fuzzy, or list search.
- Resolve the target inside the server-side function; do not return the target profile row or target UUID to the client.
- Delegate to the existing direct-conversation creation path only after reviewing its complete definition, grants, RLS behavior, and duplicate-conversation semantics.
- Return only the conversation identifier (or a generic non-success result); never return email, bio, account type, verification status, or arbitrary profile fields.
- Prevent self-chat and apply rate limits per authenticated actor, with additional abuse controls for repeated distinct usernames.
- Avoid response differences that reveal whether a username exists. Error text and response shape should be generic for absent, blocked, or otherwise ineligible targets where practical.

### B. Group/channel member request

Proposed RPC concept: `public.add_conversation_member_by_username(p_conversation_id uuid, p_username text)`.

- Require `auth.uid()`; verify caller is an owner/admin using the canonical server-side authorization helper.
- Verify the conversation exists, is a group/channel (never a direct conversation), and caller has permission to add a member.
- Resolve the username server-side and insert only role `member`; clients cannot choose owner/admin roles.
- Prevent adding the creator/owner as a duplicate, self-add if unsupported, and duplicate membership.
- Apply actor/conversation rate limits and anti-enumeration behavior.
- Return only a generic operation outcome; do not return a profile row or disclose unrelated profile fields.

The two RPCs may share a private lookup helper, but the helper must not be executable by clients.

## 4. Required hardening before implementation

- Remove the broad authenticated directory SELECT policy only as part of a reconciled, reviewed migration.
- Reconcile the repo migration chain with the live Supabase migration ledger first; the known history mismatch remains a release BLOCKER.
- Define a self-only profile read path and a separate member-scoped peer-profile display path. Do not assume a conversation member may read every profile column.
- Review table-level and column-level grants together; revoking a policy alone is not enough if grants or alternate views/functions still expose rows.
- Any SECURITY DEFINER function must use an empty/fixed search_path, fully qualified object names, explicit input validation, and an audited owner.
- Revoke EXECUTE from PUBLIC/anon; grant only to authenticated as needed. Verify effective grants, including inherited/default privileges.
- Do not trust caller-supplied actor IDs, role names, profile IDs, or client-side permission checks.
- Add database-side rate limits keyed to authenticated actor and target hash; do not rely solely on IP headers supplied by clients.
- Review username uniqueness, case normalization, collation, and index behavior before selecting the exact-match query.
- Keep secrets and raw lookup telemetry out of client-visible errors and logs.

## 5. Real-JWT acceptance matrix (required)

Use at least two real test accounts (A and B), plus unauthenticated/anonymous:

1. Anonymous caller cannot execute either RPC.
2. A can request B by exact username and receives only the allowed operation result.
3. A cannot obtain B's profile UUID or unrelated profile fields from the lookup.
4. Prefix, wildcard, substring, malformed, and repeated lookup attempts do not enumerate users.
5. A non-member/non-admin cannot add anyone to a group.
6. A group admin can add an eligible target only as role `member`.
7. A normal member cannot add a target.
8. No caller can promote themselves or another user to owner/admin through these RPCs.
9. Duplicate membership and self-add cases return safe generic outcomes.
10. A user outside a conversation cannot read its member list or peer profile details.
11. Profile self-read/update remains functional for the owner only.
12. Execute privileges are checked for PUBLIC, anon, authenticated, and service_role explicitly.

Mock-browser tests may verify that gated controls stay disabled, but cannot satisfy these database authorization tests.

## 6. Current product behavior until approval

- Direct chat by username: disabled in the experimental branch.
- Group/channel add by username: disabled in the experimental branch.
- Existing conversations and messaging remain separate from this lookup gate.
- No live database change or production deployment is authorized by this draft.

## 7. Approval gates

Do not write or apply SQL until:
1. migration history is reconciled and reproducible;
2. full existing function definitions, grants, triggers, and dependent app queries are reviewed;
3. a rollback plan and backup/restore verification exist;
4. the owner explicitly approves the specific migration and rollout;
5. the real-JWT test plan is executable in a non-production environment.
