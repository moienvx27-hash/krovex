# Profile Directory Privacy — Design Draft (No SQL Applied)

Date: 2026-12-24
Status: DRAFT — design only; not approved for database changes.

## 1. Problem statement

The live `public.profiles` table currently has an authenticated SELECT policy with an unconditional predicate. Authenticated users can therefore read all profile rows and the columns granted on the table. The reviewed columns include identifiers, username, full name, avatar URL, verification/account labels, bio, and timestamps.

The client uses profile data for three distinct purposes:
1. Read the current user's own profile during startup.
2. Resolve an exact username to a user ID when creating a direct conversation or adding a group member.
3. Display the other participant's name/avatar in conversations where the current user is already a member.

These use cases do not require unrestricted directory-wide access to every profile field.

## 2. Proposed access model

### A. Self profile
- A signed-in user can read and update only their own profile, subject to the existing reviewed column-level rules and server-side validation.
- Never expose service-role credentials to the browser.

### B. Exact username lookup
- Replace browser reads against the full `profiles` table with a narrowly scoped RPC such as `lookup_profile_by_username(p_username)`.
- Normalize and validate the handle server-side; exact match only, no prefix/wildcard enumeration.
- Return only the minimum fields required for the next operation: `id`, `username`, and a deliberately public display label/avatar only if product policy explicitly approves them.
- Require `auth.uid()` to be non-null.
- Use a fixed `search_path`, fully qualified object names, explicit output columns, and explicit EXECUTE grants to `authenticated` only. Revoke EXECUTE from `PUBLIC` and `anon`.
- Apply a per-user lookup rate limit or another reviewed anti-enumeration control before launch. Avoid trusting caller-supplied identity.

### C. Conversation participant display
- Use a separate narrowly scoped RPC (or a reviewed invoker-safe view) that returns profile display fields only for users who share a conversation with the caller.
- The function must verify the caller is a current member of the requested conversation and must never return all profiles or arbitrary IDs.
- Direct conversations must return only the other participant; group/channel output must be limited to members of that same conversation.
- Consider whether blocked users, hidden profiles, deleted accounts, and private display settings should suppress or redact results.

## 3. Client migration

Replace the three broad client access patterns currently found in `app.js`:
- Exact username lookup in `createChat()`.
- Exact username lookup in the add-member handler.
- Peer profile lookup in `loadConversations()`.

The startup self-profile lookup can remain only if the existing RLS policy is confirmed to restrict it to `id = auth.uid()`; otherwise route it through a self-profile RPC as well.

No client query should select directly from the full profiles table after the migration is complete.

## 4. Security and correctness tests required before approval

Run only in an isolated disposable backend:
1. Anonymous caller cannot execute either RPC.
2. Authenticated caller can look up an existing exact username and receives only approved fields.
3. Unknown, malformed, mixed-case, and whitespace-padded handles behave consistently without revealing whether an email exists.
4. Caller cannot enumerate by prefix, wildcard, or repeated pagination.
5. Caller cannot obtain profiles for a conversation they do not belong to.
6. Group participant list contains only members of that group.
7. Direct conversation lookup exposes only the other participant.
8. User A cannot read User B's private bio/account metadata or private profile settings.
9. Revoked/deleted/blocked/hidden profiles follow documented behavior.
10. RLS and function EXECUTE grants are verified under real `anon` and `authenticated` JWT contexts, not service-role-only tests.

## 5. Migration and rollback controls

- This draft is not executable SQL and has not been applied.
- Before implementation, reconcile the live 21-entry migration ledger with the three checked-in migration files and establish the authoritative schema baseline.
- Create a new ordered migration only after the owner reviews its exact SQL, privileges, RLS behavior, tests, and rollback.
- Prefer additive rollout: add RPCs, test them, update client, verify no broad profile reads remain, then remove broad directory SELECT only after all supported clients have migrated.
- Rollback must restore the prior client behavior only in an isolated test environment; production rollback requires a separate owner-approved plan and must not silently restore broad profile visibility.

## 6. Acceptance gate

Do not mark this issue resolved until:
- The source migration chain is reproducible.
- All tests above pass under real JWT roles.
- A code search finds no unintended full-table profile reads.
- The exact granted columns and RPC execution privileges are independently audited.
- No open BLOCKER or ERROR remains in the reviewed profile-privacy scope.

## 7. Explicit non-actions

No production RLS, table grants, functions, migrations, Edge Functions, Auth settings, or Storage settings were changed while preparing this design.

## Client source verification (2026-12-24)

The current `app.js` was re-read to verify the exact profile access paths and required response fields:

1. `createChat()`: exact username query selects `id,username,full_name`, then calls `create_direct_conversation(p_other_user_id)`.
2. The add-member handler: exact username query selects `id,username`, then inserts a `conversation_members` row. Server-side membership/role checks must remain authoritative; profile lookup must not grant membership.
3. `loadConversations()`: for each direct conversation, reads the other member ID and then selects `username,full_name` by profile ID to display the peer.

These reads support a minimal directory response containing `id`, `username`, and optionally `full_name` if product policy confirms it is public. The add-member workflow does not need bio, account_type, verification state, or timestamps. The direct-chat display does not need the email address or private metadata.

The UI currently derives peer display text from `full_name` then `username`; the migration must preserve that fallback behavior. A narrowly scoped RPC should return no more fields than the relevant caller flow needs.
