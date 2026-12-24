# KROVEX — Complete Drawer & Settings Information Architecture

**Status:** Product/UI specification; not a claim that every control is implemented.
**Date:** 2026-12-24
**Branch:** feature/username-login-ui

## Product requirement

The mobile side drawer must become a complete, dismissible navigation and account hub, not only a conversation list. It must open from the top-bar menu button, close from an explicit close/back control, the scrim, Escape, and after selecting a destination. It must preserve scroll position where sensible, trap focus while modal, expose correct accessible labels/states, and never obscure its own close control.

## Drawer layout (mobile and desktop)

1. Brand row: KROVEX mark, app label, drawer close control on mobile.
2. Account identity card: avatar, display name, @username, verified/status indicator only when verified by backend, account shortcut.
3. Quick actions: new group, new channel, saved messages (only when supported), contacts/search (only when secure lookup exists).
4. Main navigation: chats, groups, channels, saved items, archive, folders.
5. Account & settings: My profile, account information, privacy, security, devices/sessions, notifications, appearance/accessibility, data/storage, language.
6. Help & legal: help center, report a problem, safety, terms, privacy notice, app version.
7. Footer: connection state, refresh, sign out.

Do not show actions as enabled if their backing flow is absent. Unsupported destinations must be omitted or shown as clearly disabled with a reason; no inert clickable controls.

## Account information page

- Display name, username, avatar, bio/about, account creation date only if available and accurate.
- Email address with verified/pending state from Auth metadata; masked display option.
- Change email request with provider confirmation; change password.
- Account recovery and verified contact methods only when implemented.
- Export/deactivation/deletion only after a safe, tested workflow and explicit confirmation.
- Do not expose internal user UUIDs or another user's private profile fields.

## Global settings taxonomy

### Privacy
Last seen/online, profile visibility, read receipts, typing state, who can message/add/invite, blocked accounts, group/member-list privacy, forwarding attribution and disappearing-message defaults. Each option requires a documented server-side enforcement point; client preferences alone are not privacy controls.

### Security
Password and recovery, two-step verification, passkeys/biometric unlock where supported, active sessions, device list, revoke sessions, login alerts, security history, trusted devices, app lock. Do not label transport encryption as end-to-end encryption. Encryption/key verification UI remains absent until a reviewed cryptographic protocol exists.

### Notifications
Separate direct/group/channel/mention/reply/reaction notifications, previews, sound, vibration, badges, quiet hours, per-chat overrides, push registration and delivery status. Distinguish locally saved preferences from actual push delivery.

### Appearance & accessibility
Theme (light/dark/system), accent, font family/scale, line spacing, density, bubble style, wallpaper, reduced motion, contrast, RTL/language, screen-reader labels and keyboard focus.

### Chats & organization
Folders, archive, pin, mark unread, saved messages, drafts, scheduled send, silent send, search filters, media galleries, per-chat theme, mute, notification exceptions and disappearing-message timer.

### Data & storage
Storage by media category, cache clear, auto-download by network, upload quality, attachment limits, network diagnostics, export and retention information. Cache clearing must not imply server message deletion.

### Help, safety & legal
Help/FAQ, contact support, report account/group/channel/message, block/mute, safety center, terms, privacy notice, open-source notices and app version.

## Group settings target

- Identity: name, avatar/cover, description, rules, category, visibility.
- Membership: safe username lookup, invite links with expiry/caps/revocation, join requests, pending invites, remove/restrict/ban/unban, appeal, member privacy.
- Roles: owner/admin/moderator/member; granular rights for info, members, requests, messages, pins, topics, links and admin management.
- Content: topics/forums, history visibility, welcome, reactions, polls, link previews, media controls, pinned history, scheduled posts where applicable.
- Safety: slow mode, anti-spam, suspicious links, report queue, recent actions/audit log.
- Notifications: group-level mute, mentions/replies exceptions, quiet periods.
- Lifecycle: ownership transfer, safe owner exit, leave group, archive/delete only with explicit ownership checks.

## Channel settings target

- Identity/access: name, avatar/cover, about/rules, public handle, public/private mode, subscriber privacy.
- Membership: invite links, expiry/caps/revocation, join approval, pending requests, block/remove subscribers.
- Publishing: publish as channel, admin signatures, drafts, scheduled/silent posts, edit/delete, pinned posts, media albums, polls, reactions, hashtags/archive.
- Discussion: linked discussion group, comment moderation, submission queue.
- Admins: granular publishing, moderation, membership, links, analytics and admin-management rights.
- Analytics: reach/views/growth/engagement only from reliable event data, export for authorized roles.
- Safety: action log, report handling, subscriber privacy and ownership transfer.

## Implementation and safety gates

- Every setting must map to: owner, UI state, persistence schema, server authorization, audit event (when relevant), error state, and automated acceptance tests.
- A saved preference is not proof of server-side enforcement.
- Never add a toggle whose behavior does not exist.
- Do not add schema or policies until the live migration ledger is reconciled with repository migrations and the owner explicitly approves the migration.
- Current known blockers remain: profile directory SELECT policy is too broad; migration history is not reproducible; group role/mute updates lack verified secure server paths; group avatar/description/invite fields are absent from the inspected schema; push notifications and device management are not verified.
- Current app code still contains a direct-chat peer profile lookup in `loadConversations()`; this is a privacy review item and must be addressed before claiming profile privacy is fixed.
- The current Playwright suite is mock-backed. It validates client behavior only, not live RLS, JWT, RPC or push delivery.

## Acceptance criteria

1. Drawer opens and closes with button, scrim, Escape and navigation; no overlay blocks the close affordance.
2. Drawer is keyboard accessible and announces expanded/collapsed state.
3. Account identity is populated only from the signed-in user's authorized data.
4. Every settings page has a clear title, back path, loading/error/empty states and responsive RTL layout.
5. Group and channel settings are distinct and render only for the correct conversation kind and authorized role.
6. Every enabled control has a verified persistence and authorization path.
7. Unsupported features are not presented as working.
8. Mobile widths 320–430px and desktop widths are covered by browser tests.
9. Real Supabase integration tests are separately required for RLS/RPC behavior.
