# KROVEX Settings & Group Management Audit — 2026-12-24

## Scope
This document records the experimental-branch implementation and a read-only review of the live Supabase schema/policies. No live database, auth configuration, storage configuration, or production deployment was changed.

## Implemented in the experimental branch
- Account profile form: update own `full_name` and `bio`.
- Account preferences: theme (`light`, `dark`, `system`), accent (`emerald`, `blue`), font family preference, font scale (80–150%), and notification preference JSON.
- Password update through Supabase Auth `updateUser({ password })`.
- Email change request through Supabase Auth `updateUser({ email })`, with input validation and explicit confirmation-flow messaging. The app does not claim the address changed before the provider confirmation flow completes.
- Group/channel settings dialog: rename for owner/admin, list member roles, remove eligible non-owner members where RLS permits, and leave as a non-owner member.
- Responsive layout and light/system theme styles.
- Browser mock tests for settings persistence, profile update, email-change request messaging, group rename, and the intentional privacy gate for member lookup.

## Live schema evidence (read-only)
### `public.user_settings`
Observed columns:
- `user_id` UUID primary key, FK to `auth.users(id)`
- `locale`, `theme`, `accent_color`, `font_scale`, `font_family`
- `notification_preferences` JSONB, `privacy_preferences` JSONB
- `updated_at`

Observed checks permit theme `light|dark|system`, accent `emerald|blue|custom`, font scale 0.80–1.50, and JSON objects for both preference fields. RLS policy `user_settings_self_all` is scoped to `user_id = auth.uid()`. No schema mutation was performed.

### Group authorization
Observed policies:
- conversation SELECT is member-only.
- conversation UPDATE is admin-only.
- member INSERT is admin-only for non-direct conversations and forces role `member`.
- member DELETE allows self-leave or admin removal, but excludes the conversation creator.
- member SELECT is member-only.
- No `conversation_members` UPDATE policy was observed; therefore mute/role-promotion changes are not enabled in the UI.
- `muted_until` exists on `conversation_members`, but its existence alone does not grant safe update permission.

## Security gates — do not bypass
1. **Profile directory privacy ERROR remains open.** The current `profiles_authenticated_directory_read` SELECT policy has predicate `true`. No dedicated secure exact-username lookup RPC was found in the read-only routine search.
2. For that reason, group member lookup/add by username is deliberately disabled in the current UI. Member labels are generic rather than querying profile directory fields.
3. Direct-chat creation by username is temporarily disabled because the client previously queried the broadly readable profiles directory. Restore it only through a reviewed exact-match server-side lookup with anti-enumeration controls.
4. Owner transfer is not available; an owner cannot leave until a secure transfer flow exists.
5. Admin promotion/demotion is unavailable until an audited server-side authorization path and real-JWT tests exist.
6. Mute/unmute is unavailable until a scoped member-update policy or RPC is reviewed and tested.
7. Push notifications are not delivered by merely saving notification preferences. Push delivery, device registration, and permission lifecycle are separate work.
8. Session/device management, account deletion, privacy controls, and export are not represented as working controls yet.

## Required acceptance tests before calling settings/group management complete
- RLS tests using at least two real authenticated users: own settings read/write succeeds; cross-user settings read/write fails.
- Group owner/admin/member permission matrix using real JWT sessions.
- Non-member cannot read group, membership, or messages.
- Non-admin cannot rename/remove; admin cannot remove owner/creator; member can leave; owner transfer is tested before owner leave is enabled.
- Username lookup does not enumerate profiles and returns minimum necessary fields.
- Persistence across sign-out/sign-in and device/browser reload.
- Keyboard, screen-reader labels, RTL, mobile, desktop, light/dark/system visual checks.
- Push/device/session/account deletion features must remain marked unavailable until implemented end-to-end.

## Release status
Experimental branch only. No merge, production deployment, migration, SQL mutation, or live settings write was performed by this audit. Browser mock success is not proof of live Supabase authorization.
