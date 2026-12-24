# KROVEX Group, Channel & App Settings — Acceptance Matrix

**Status:** EXPERIMENTAL / REVIEW DOCUMENT  
**Snapshot:** 2026-12-24  
**Live database access:** read-only inspection only. No SQL, schema, policy, grant, auth, storage, or deployment changes were made.

## 1. Verified data model

### conversations
- `id` UUID primary key
- `kind`: `direct | group | channel`
- `title`: nullable for direct; 1–120 characters when present
- `created_by`, `created_at`, `updated_at`, `last_message_at`, `is_archived`

### conversation_members
- `conversation_id`, `user_id`, `role`, `joined_at`, `muted_until`
- Primary key: (`conversation_id`, `user_id`)
- Roles constrained to `owner | admin | member`
- No UPDATE policy was observed. `muted_until` exists but is not currently writable by authenticated users through the inspected policies.

### user_settings
- `user_id`, `locale`, `theme`, `accent_color`, `font_scale`, `font_family`
- `notification_preferences` JSONB object, `privacy_preferences` JSONB object, `updated_at`
- RLS is scoped to `user_id = auth.uid()`.
- Supported theme values: `light | dark | system`; accent values: `emerald | blue | custom`; font scale: 0.80–1.50.

## 2. Current implementation and acceptance state

| Area | Current behavior | Acceptance status | Remaining proof/work |
|---|---|---|---|
| Account display name / bio | Own profile update | Implemented in experimental branch | Real JWT self-only and cross-user tests |
| Email change | Supabase Auth email-change request | Implemented in experimental branch | Verify confirmation behavior under actual project Auth settings |
| Password change | Supabase Auth updateUser | Implemented in experimental branch | Real Auth integration test; reauthentication policy review |
| Theme / accent / font / scale | Stored in own user_settings row | Implemented in experimental branch | Reload + sign-in persistence test; contrast/accessibility review |
| Notification preferences | JSON preferences saved | Preference storage only | No push delivery/device token pipeline proven |
| Privacy preferences | JSON field exists | No complete privacy UI/behavior proven | Define each setting and enforce server-side |
| Group/channel rename | Owner/admin UI path; conversations UPDATE is admin-scoped | Implemented with mock test | Real JWT owner/admin/member tests; confirm channel labels and policy |
| Member list | Member-only list of user IDs/roles; generic labels in UI | Partially implemented | Real JWT non-member denial; avoid profile directory disclosure |
| Remove member | Owner/admin UI; excludes owner/self; DB DELETE policy permits admin removal except creator | Partially implemented | Real JWT owner/admin/member and creator protection tests |
| Leave group/channel | Non-owner self-delete path | Partially implemented | Real JWT test for member/admin; confirm conversation UI refresh |
| Owner leave / transfer | Owner leave blocked in UI | Not implemented | Secure atomic transfer RPC, last-owner invariants, JWT tests |
| Add member by username | Disabled in settings and sidebar | Security-gated | Exact-match server-side lookup, anti-enumeration, rate limits, JWT tests |
| Direct chat by username | Disabled; old client-side profile query removed | Security-gated | Same secure lookup gate; preserve existing conversations |
| Promote/demote admin | No member UPDATE policy | Not implemented | Server-side role-management RPC/policy and audit trail |
| Mute/unmute | `muted_until` column exists, no member UPDATE policy | Not implemented | Scoped self-update or RPC, expiry semantics, notification behavior |
| Group/channel image | No verified storage path/UI | Not implemented | Private media policy, ownership, file validation, limits |
| Description/about | No verified backing column | Not implemented | Product spec and schema approval |
| Invite links | No verified invite-token table/RPC | Not implemented | High-entropy single-use/expiry/revocation design and abuse controls |
| Archive | `is_archived` column exists; no complete user-specific archive semantics verified | Not implemented | Determine per-user vs global meaning before UI; never globally archive for one user by accident |
| Search/filter | Existing client-side conversation filter | Implemented baseline | Search behavior, accessibility and performance tests |
| Push notifications | No delivery pipeline proven | Not implemented | Device registration, consent, provider, revocation and delivery receipts |
| Sessions/devices | No verified session management UI | Not implemented | Auth-provider capability and secure revoke flow |
| Export/delete account | No complete end-to-end flow verified | Not implemented | Export scope, deletion dependencies, confirmation and recovery policy |

## 3. Authorization matrix — required real-JWT tests

Roles: owner, admin, member, non-member, anonymous. These are expected tests, not claims that all cases have been executed.

| Action | Owner | Admin | Member | Non-member / anonymous |
|---|---|---|---|---|
| Read conversation and member rows | Allow | Allow | Allow | Deny |
| Rename group/channel | Allow (subject to admin-scoped DB policy) | Allow | Deny | Deny |
| Add another member as role=member | Admin/owner path requires exact reviewed authorization | Allow only non-direct conversation | Deny | Deny |
| Remove non-owner member | Allow if policy predicate passes | Allow if policy predicate passes | Deny | Deny |
| Leave own membership | Currently blocked in UI for owner | Allow if not creator | Allow if not creator | Deny |
| Promote/demote role | Not available | Not available | Not available | Deny |
| Change own mute preference | Not available | Not available | Not available | Deny |
| Send message in group | Allow | Allow | Allow | Deny |
| Send message in channel | Admin-only according to observed message INSERT policy | Allow | Deny | Deny |

**Important policy nuance:** conversation UPDATE is enforced by `private.is_conversation_admin(id)`; do not infer owner access from the UI label alone. The membership DELETE policy protects `conversations.created_by`, not an abstract future owner role. Any ownership transfer design must reconcile both conditions.

## 4. Security and release gates

1. **BLOCKER — migration history mismatch:** repo migration files do not reproduce the observed live migration ledger. No migration or policy change until reconciliation.
2. **ERROR — profile directory privacy:** authenticated SELECT policy `profiles_authenticated_directory_read` has predicate `true`. Remove exposure only through an approved, reconciled migration after dependent queries are inventoried.
3. **ERROR — username lookup unavailable:** do not restore browser-side profile directory queries. The secure lookup design draft is separate and not applied.
4. **WARNING — settings are not all product features:** saving notification preferences is not push delivery; a JSON privacy object is not proof of enforced privacy controls.
5. **WARNING — mock tests are not authorization proof:** real JWT integration tests are required for all RLS-sensitive paths.
6. **WARNING — account/session features:** no session revocation, export, deletion, or push lifecycle should be represented as operational until end-to-end implementation and tests exist.

## 5. Required regression suites

### Browser mock suite
- Mobile (390×844) and desktop settings navigation.
- Theme, accent, font family, font scale, notification preference changes.
- Profile save and email-change request confirmation messaging.
- Group create, rename, member rendering, owner leave gate.
- All username-based lookup entry points remain disabled while secure lookup is unavailable.
- Reload and rehydrate settings from mock state.

### Real Supabase/Auth integration suite
- Two authenticated users plus anonymous session.
- Own settings/profile access succeeds; cross-user access fails.
- Group owner/admin/member/non-member RLS matrix.
- Creator cannot be removed or leave before ownership transfer.
- Channel posting permissions.
- Username lookup exact-match only, no prefix/wildcard enumeration, rate limits and generic failures.
- EXECUTE grants, SECURITY DEFINER search_path, and PUBLIC/anon revocation verified.
- Email confirmation and password change tested with actual Auth project settings.

## 6. Safe implementation order

1. Repair and rerun browser tests; keep branch experimental.
2. Inventory every remaining profile query and distinguish self-profile, existing conversation peer display, and username discovery.
3. Reconcile migration history and create a reviewed migration plan; do not apply.
4. Implement profile privacy and exact username lookup in an isolated non-production environment only after explicit approval.
5. Add real-JWT RLS tests before restoring member add or direct chat by username.
6. Design owner transfer, admin roles, mute, invite links, archive semantics, and group media as separate reviewed features.
7. Only then enable corresponding UI controls.

## 7. Change boundary

This matrix is documentation and acceptance criteria only. It does not authorize or perform database writes, schema migrations, production deployment, merge, spending, or external disclosure.
