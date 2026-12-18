# KROVEX Phase 1 — M5 Interactions Design (Review Required)

Status: **Proposed design — NOT approved for implementation**
Branch: `feature/phase1-message-core`
Scope: Reply, Edit, Soft Delete, Forward, Message Reactions.
This document is design-only. It does not authorize or contain an applied migration, RLS change, grant change, trigger replacement, or client implementation.

## 1. Verified baseline (live database + current branch)

The following were inspected directly in Supabase project `idptmiyntxcleikqtswp` and GitHub branch `feature/phase1-message-core`:

### Existing `public.messages` columns
`id`, `conversation_id`, `sender_id`, `body`, `kind`, `metadata`, `created_at`, `client_message_id`, **`reply_to_id`**, **`edited_at`**, **`deleted_at`**.

### Existing constraints/indexes
- `messages_reply_same_conversation_fk`: composite FK `(reply_to_id, conversation_id) -> messages(id, conversation_id)`, with `ON DELETE SET NULL (reply_to_id)`. This already prevents cross-conversation reply references at the database level.
- `messages_id_conversation_unique`: unique `(id, conversation_id)`, supporting the composite FK.
- Existing M4 unique constraints/indexes for client idempotency remain unchanged.
- `messages_body_length`: body length <= 20,000.
- `messages_reply_to_fk_idx` exists.

### Existing RLS policies on `messages`
- SELECT: `messages_member_select`, conversation members only.
- INSERT: `messages_member_insert`, sender must equal `auth.uid()`, must be a member, deleted_at must be null, system messages prohibited, and channel posting requires conversation admin.
- UPDATE: `messages_sender_edit`, current row must belong to auth.uid(), be within 15 minutes of created_at, and user must remain a conversation member. WITH CHECK preserves sender ownership and membership.
- **No DELETE policy was returned by pg_policies.**

### Existing table grants
The live role grants currently show `authenticated` has SELECT and INSERT on `public.messages`; no UPDATE or DELETE table grant was returned. A policy alone does not grant SQL privilege. Thus Edit and soft-delete are not currently exposed as usable authenticated client operations, even though the UPDATE policy exists.

### Existing triggers
- `messages_protect_identity` calls `private.protect_message_identity()`. It prevents changes to id, conversation_id, sender_id, client_message_id, created_at, and kind. It currently stamps edited_at only when body changes AND supplied edited_at is null.
- `messages_stamp` stamps sender_id from auth.uid() on insert and clears edited_at/deleted_at on insert.
- `messages_private_broadcast` invokes the private broadcast trigger for INSERT/UPDATE/DELETE.

### Existing reactions
There is a `public.post_reactions` table for social posts, not messages. It must not be repurposed or have its semantics weakened. No `public.message_reactions` table was found.

### Current client gaps
- `loadMessages()` filters `deleted_at IS NULL`, but selects neither `reply_to_id` nor `edited_at`.
- Current message Realtime subscription listens to INSERT only.
- Message rendering currently displays body/time only; no reply/edit/delete/forward/reaction controls.
- Existing UI does not provide any M5 behavior.

## 2. Design decisions proposed

### 2.1 Reply — reuse existing schema; no new column
- Reuse `messages.reply_to_id` and its composite same-conversation FK. Do not add a duplicate reply column/table.
- Reply must reference a message in the same conversation. The composite FK enforces this even if a hostile client bypasses UI validation.
- Add a database-side INSERT validation (prefer a narrowly scoped trigger or constraint-compatible mechanism) that rejects a reply whose referenced message is soft-deleted. It must not trust a client-side check.
- A reply to a message that becomes deleted later remains linked; render a neutral “پیام حذف شده” reference without exposing the deleted body.
- Client query must fetch `reply_to_id`; referenced message snippets must be fetched only through membership-protected rows in the same conversation. Avoid an unbounded N+1 query; batch-load referenced IDs.
- The current insert policy already derives sender identity from auth.uid() through the stamp trigger and checks destination membership/channel posting rules. Preserve it.

### 2.2 Edit — reuse edited_at; preserve 15-minute limit
- Reuse `edited_at`; no edit-history table in M5 initial scope.
- Preserve the existing 15-minute edit window. Do not widen it in this phase.
- Only the original sender may edit their own non-deleted text message. Do not allow editing file/media/system/bot messages in this slice.
- Preserve the existing UPDATE policy's ownership, membership, and 15-minute USING checks; add/retain a WITH CHECK that prevents changing identity/ownership/conversation.
- After explicit approval, grant only the required UPDATE table privilege to authenticated; do not infer that the existing policy alone is sufficient.
- Harden the identity trigger: when body changes, database must unconditionally set `edited_at = now()` (never trust a client-supplied timestamp). Reject attempts to alter edited_at without an allowed body edit. Prevent editing deleted rows. The trigger must not permit sender_id, conversation_id, id, created_at, client_message_id, or kind mutation.
- Client must handle zero-row updates as a failed/not-authorized edit, not display optimistic success. Fetch/merge the server-returned row and render “ویرایش‌شده”.
- No edit history/audit log is promised in M5; if required later, design it separately with retention/privacy rules.

### 2.3 Delete — soft delete only; no hard DELETE
- Reuse `deleted_at`; do not physically DELETE message rows in M5.
- Proposed initial behavior: sender-only soft delete within the same 15-minute window; no group-admin deletion of another user's message in this phase.
- Soft delete is an UPDATE setting `deleted_at = now()` and clearing `body` to an empty string in the same atomic update. Preserve id, sender, conversation, timestamps, client_message_id, kind and reply links. The UI renders a tombstone “این پیام حذف شده است”.
- Do not use a DELETE policy or DELETE grant for this feature.
- Add a dedicated database guard so deleted rows cannot be edited, undeleted by clients, or have deleted_at forged/reset. The operation must set timestamp server-side. Consider a separate narrowly-scoped RPC only if ordinary UPDATE cannot safely distinguish edit from delete; any SECURITY DEFINER function must be avoided unless demonstrably necessary, placed in private schema, explicitly granted, and auth.uid()/membership/ownership checked.
- Ensure replies referencing this row render the tombstone. Existing client filter `deleted_at IS NULL` must be changed so tombstones can be rendered in conversation history; otherwise references and message timeline semantics become inconsistent.
- File cleanup is explicitly out of scope: attachments/storage deletion requires a later dedicated retention/authorization design.

### 2.4 Forward — one additive source reference column
- Add `forwarded_from_id UUID NULL REFERENCES public.messages(id)` only after approval. It identifies the original source message; it is not an authorization token.
- A forward is a new message in the destination conversation with a fresh id/client_message_id, `sender_id` stamped from auth.uid(), destination conversation set explicitly, and `forwarded_from_id` set to source id.
- Destination membership and channel admin restrictions remain enforced by the existing INSERT policy.
- Add database-side validation that the caller is a member of the source conversation and that the source row is not deleted. Destination authorization remains the existing INSERT policy. Reject self-reference and deleted source.
- Do not copy source sender_id, source id, created_at, or client_message_id into the forwarded row. Copy only an approved content snapshot (text only in this phase); render a “فوروارد شده” attribution without leaking private source conversation metadata.
- Initial scope: text-only forwarding. Files/media, protected/ephemeral messages, bot/system messages, and forwarding restrictions are out of scope until separate review.
- Decide whether the source author name should be shown; proposed safe default is no author identity, only “فوروارد شده”. This avoids cross-conversation profile disclosure.

### 2.5 Message reactions — new dedicated table
Proposed additive table `public.message_reactions`:
- `message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE`
- `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `emoji TEXT NOT NULL` with a strict length/allowlist validation (initial approved set, not arbitrary markup)
- `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- primary/unique key `(message_id, user_id, emoji)`; one user may select multiple different allowed reactions on one message, but cannot duplicate the same reaction.
- index by `message_id` for timeline aggregation.
- Enable RLS. SELECT only if the caller is a member of the message's conversation. INSERT only if `user_id = auth.uid()`, caller is a member, and message is not deleted. DELETE only own reaction and only while still a member. No client UPDATE policy.
- Grant authenticated only SELECT, INSERT, DELETE after approval; do not grant UPDATE.
- Do not reuse `post_reactions`: it is keyed to posts and has different visibility rules.
- Realtime: after approval, add this table to `supabase_realtime` publication and subscribe only to the active conversation's reactions; RLS must protect both SELECT and event visibility. If publication/Realtime authorization is not validated in tests, use explicit refresh after mutation rather than claiming live convergence.
- UI aggregates counts by emoji and indicates the current user's selection. Validate the emoji against the server-side allowlist, not only the UI.

## 3. RLS / privilege matrix proposed

| Operation | Database authorization |
|---|---|
| Read messages/tombstones/reply refs | Existing conversation-member SELECT policy |
| Insert ordinary/reply/forward message | Existing INSERT policy + same-conversation reply FK + reply/forward validation |
| Edit body | UPDATE privilege after approval + existing sender/15-minute USING + WITH CHECK + trigger |
| Soft delete | UPDATE privilege after approval + sender/15-minute authorization + server-side transition guard |
| Hard delete | Not supported; no DELETE policy/grant |
| Read reactions | Membership through parent message |
| Add reaction | authenticated INSERT + auth.uid ownership + membership + non-deleted parent |
| Remove reaction | authenticated DELETE + own user_id + membership |

Do not create a broad authenticated UPDATE/DELETE policy. Do not trust sender_id/user_id or timestamps supplied by browser code. Do not introduce service_role credentials into the browser.

## 4. Client and Realtime design

- Extend message selection to include `reply_to_id`, `edited_at`, `deleted_at`, and `forwarded_from_id` (when migration exists).
- Message UPDATE events must update the existing message in place, not create duplicate bubbles. Soft-deleted rows remain in state as tombstones.
- Reply preview must be escaped with the existing `escapeHtml` helper. Never inject message bodies/emoji into HTML unsafely.
- Use server-returned rows as source of truth; on zero rows or authorization failure, show a generic failure and retain editor text.
- Avoid optimistic state that cannot be rolled back.
- Keep M4 client_message_id semantics for all newly inserted forwarded messages. Reactions are separate rows and should be idempotent through the unique key.
- Realtime subscriptions must be scoped to the active conversation and cleaned up on conversation switch/sign-out.

## 5. Mock Browser test plan (required before acceptance)

Each scenario must assert both database mock state and visible DOM. Include unauthorized attempts that call the same client operation path, not only static source assertions.

1. M5.1 Reply same conversation: persisted reply_to_id and visible quoted preview.
2. M5.2 Reply cross-conversation: DB rejects; no row and no DOM bubble.
3. M5.3 Reply to deleted source: DB rejects; no row.
4. M5.4 Edit own message within 15 minutes: body changes, edited_at is server-stamped, DOM label appears.
5. M5.5 Edit after 15 minutes / another sender: rejected, row and DOM unchanged.
6. M5.6 Client-supplied forged edited_at: server mock/trigger contract overwrites or rejects; never accepted as supplied.
7. M5.7 Delete own message within 15 minutes: deleted_at stamped, body cleared, tombstone shown, reply preview shows tombstone.
8. M5.8 Delete another sender's message / after limit: rejected, state unchanged.
9. M5.9 Hard delete attempt: no client action; no DELETE grant/policy.
10. M5.10 Forward to a conversation where caller is member: new row has caller as sender, fresh client_message_id, forwarded_from_id points to source, DOM attribution appears.
11. M5.11 Forward from source conversation caller cannot access / deleted source: rejected, no destination row.
12. M5.12 Reaction add/remove: unique state and DOM counts/selection converge.
13. M5.13 Duplicate reaction: uniqueness prevents duplicate; UI does not double-count.
14. M5.14 Reaction on deleted or inaccessible message: rejected.
15. M5.15 Realtime UPDATE and reaction event: existing DOM node updated without duplication; stale conversation event ignored.
16. M5.16 Sign-out/conversation switch: no stale editor/reaction state leaks across users or conversations.

Mock tests are necessary but do not certify real Supabase RLS, real Realtime, JWT behavior, or two-account E2E; those remain in Stage 15.

## 6. Migration sequencing (proposal only; NOT executed)

1. Migration A: add `forwarded_from_id`, add FK/index, add narrowly scoped reply/forward validation, harden message trigger. Do not alter existing reply_to_id/edited_at/deleted_at definitions.
2. Migration B: add `message_reactions`, RLS, exact grants/policies, indexes, publication membership.
3. Migration C only if required after policy review: grant UPDATE on messages to authenticated and replace/update policies/triggers for edit/soft-delete. Prefer one reviewed atomic migration; do not add DELETE grant/policy.
4. Verify catalog state, RLS enabled, grants, policies, trigger definitions, foreign keys, indexes, publication membership, and Supabase security advisors after implementation.
5. Each migration must be reviewed independently before applying. Rollback plan required.

## 7. Explicit open decisions for independent reviewer / project owner

- Confirm sender-only 15-minute soft-delete policy; no admin delete in M5.
- Confirm deleted messages become tombstones and body is cleared.
- Confirm text-only forwarding and no original author identity displayed.
- Confirm fixed initial reaction allowlist and whether multiple reactions per user are allowed (proposal: yes, one per emoji).
- Confirm no edit history in M5.
- Confirm whether message reaction realtime is required in M5 acceptance or may be a tested refresh fallback.
- Confirm whether reply-to-deleted is rejected on creation but retained as tombstone if source is deleted later.

## 8. Non-goals / release boundary

No E2EE claim. No file/media forwarding or deletion cleanup. No admin moderation tools. No merge authorization. PR #9 remains Draft and Unmerged. This document is a proposal only and must receive independent review and explicit project-owner approval before any migration, RLS/grant/trigger change, or implementation.
