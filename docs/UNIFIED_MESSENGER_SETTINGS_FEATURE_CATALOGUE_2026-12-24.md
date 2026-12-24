# KROVEX — Unified Messenger Settings & Feature Catalogue

**Status:** PRODUCT SCOPE / DESIGN BASELINE — NOT A CLAIM OF IMPLEMENTATION  
**Date:** 2026-12-24  
**Applies to:** Account-wide settings, direct chats, groups, channels, communities, moderation and app preferences.  
**Current branch:** `feature/username-login-ui`

## Product commitment

KROVEX should provide one coherent settings system covering the useful capabilities users expect from a modern messenger. Group and channel settings are first-class areas, not secondary dialogs. The catalogue below is the intended product scope; it is not permission to expose unfinished controls. Every setting must have a defined owner, storage model, authorization rule, visible effect, audit behavior where relevant, and automated acceptance tests.

The product may learn from common messenger patterns, but KROVEX must keep its own identity, interaction design, security model and implementation.

## 1. Unified settings information architecture

### A. My account
- Profile photo, display name, username, bio/about, profile links and account status.
- Email and password management, verified contact methods and recovery options.
- Two-step verification, passkeys/biometric unlock where supported, login alerts.
- Active sessions and devices: inspect, rename where supported, revoke one session, revoke all other sessions.
- Account export, account deactivation and permanent deletion with confirmation and dependency handling.
- Language, region, time zone and date/time format.

### B. Privacy
- Last seen/online visibility with audience rules.
- Profile photo, bio/about, phone/email discovery and profile visibility.
- Read receipts, typing indicators and online status controls.
- Who can message, call, add to groups, mention or invite the account.
- Blocked accounts and unblock controls.
- Forwarding attribution/privacy controls where technically enforceable.
- Per-chat disappearing-message defaults and timers, with clear limits and warnings.
- Group member-list visibility and channel subscriber privacy.
- Privacy dashboard explaining what each control actually protects.

### C. Security
- Password update and secure recovery.
- Two-step verification / second factor and recovery codes.
- Session/device list, session revocation and suspicious-login alerts.
- Login attempt protections, rate limits and abuse monitoring.
- Trusted device management and app lock.
- Encryption status and key/device verification only if the underlying cryptographic protocol is actually implemented and independently reviewed.
- Security event history and account recovery status.

### D. Chats and organization
- Per-chat mute, custom notification level, mention/reply exceptions and quiet periods.
- Pin, archive, mark unread, hide/lock where safely supported, and conversation folders.
- Search messages, senders, dates, attachments, links and media.
- Saved messages / personal notes and bookmarks.
- Per-chat theme and wallpaper, font size, accessibility and RTL preferences.
- Message editing/deletion policy, reply/forward controls and pinned messages.
- Drafts, scheduled messages and silent send.
- Disappearing messages with clear timer behavior and user-facing limitations.
- Media auto-download by network type, storage usage, cache clearing and attachment management.
- Chat export and local data cleanup where supported.

### E. Notifications and sound
- Global notification enable/disable and per-chat overrides.
- Separate direct-message, group, channel, mention, reply and reaction notifications.
- Preview content visibility on lock screen.
- Sound, vibration, badge count and notification priority.
- Quiet hours / do-not-disturb schedule.
- Muted chats, keyword/mention exceptions and notification reset.
- Push delivery status and device registration management once a real push service exists.

### F. Appearance and accessibility
- Dark, light and system theme.
- KROVEX accent palette, custom accent where contrast-safe.
- Font family, scale and line spacing.
- RTL/LTR behavior and language selection.
- Reduced motion, contrast and focus visibility.
- Compact/comfortable density, message bubble style and chat background.
- Accessibility labels, keyboard navigation and screen-reader support.

### G. Data, storage and network
- Storage usage by chats and media categories.
- Cache cleanup without deleting server-side messages.
- Auto-download preferences for Wi-Fi/mobile data/roaming.
- Upload quality and media compression options.
- Attachment size/type limits shown before upload.
- Data export and account deletion status.
- Network diagnostics and connection state.

### H. Help, safety and legal
- Report user, group, channel, message and abuse.
- Block/mute and safety guidance.
- Help center, contact support, FAQ and service status.
- Terms, privacy notice, open-source notices and app version.
- Clear explanation of limits, retention and moderation processes.

## 2. Group settings — full target scope

### Group identity and membership
- Group name, avatar/cover, description, rules and category.
- Public/private visibility and discoverability.
- Member list with role badges and privacy-respecting profile summaries.
- Add members by safe exact username lookup, contact invitation or invite link.
- Join requests, approval/denial queue and pending invitations.
- Invite links with labels, expiry, usage cap, revoke/reset and admin approval.
- Member removal, temporary restriction, ban/unban and appeal/request flow.
- Owner transfer with explicit confirmation and protection against ownerless groups.
- Leave group and safe handling of the last owner.

### Roles and granular permissions
- Owner, administrator, moderator and member roles, with a clear role hierarchy.
- Per-admin grants: edit group info, manage members, approve requests, invite, pin, delete messages, restrict members, manage topics, manage links and manage other admins.
- Default member permissions: send text, media, files, links, polls, stickers/GIFs, voice messages and other supported content.
- Permission to edit group information and add members.
- Slow mode, posting cooldowns and new-member restrictions.
- Permission changes recorded in a recent-actions log.
- Prevent admins from granting permissions above their own authority.

### Conversation and content controls
- Pinned messages and pinned-message history.
- Topics/forums with separate history, media, notifications and moderators.
- Message history visibility for new members.
- Welcome message, group rules and new-member onboarding.
- Reactions: enable/disable and allowed reaction set.
- Polls, link previews, media controls and supported content types.
- Per-group notification overrides and mention/reply exceptions.
- Disappearing-message timer only with a documented, consistent policy.
- Search and filter by sender, date, content type and pinned state.
- Group media/files/links shared-media gallery.

### Moderation and safety
- Report queue, spam controls and configurable anti-abuse limits.
- Member restrictions and ban list.
- Join-request review and suspicious-link controls.
- Bulk message moderation with clear confirmation.
- Recent actions log: actor, action, target, time and result.
- Appeal path and moderator notes with strict access controls.
- Optional automated moderation only after a separately reviewed, transparent policy; never silently grant an automation account broad powers.

## 3. Channel settings — full target scope

### Channel identity and access
- Channel name, avatar/cover, description/about and rules.
- Public/private mode and unique public handle.
- Subscriber privacy: ordinary subscribers must not see the full subscriber list.
- Invite links with expiry, usage caps, revocation and optional join approval.
- Subscriber requests, approval/denial queue and blocked-subscriber list.
- Owner transfer, co-owner/admin management and safe owner departure.

### Publishing and editorial workflow
- Publish as channel identity; optional admin signatures with clear attribution.
- Draft posts, scheduled posts and silent publishing.
- Edit/delete posts with clear edit history policy.
- Pin/unpin posts and manage pinned-post history.
- Reactions with selectable allowed set.
- Comments through a linked discussion group, with moderation controls.
- Polls, media albums, link previews and supported post formats.
- Content labels, hashtags and searchable post archive.
- Optional post submission/suggestion queue with explicit review before publication.

### Channel administrators and analytics
- Granular admin rights: publish, edit/delete, pin, manage subscribers, approve requests, moderate comments, manage links, view statistics and manage other admins.
- Subscriber growth, reach/views and post engagement metrics when supported by trustworthy event data.
- Exportable channel statistics for authorized owners/admins.
- Recent actions/audit log.
- Channel notification controls and subscriber-facing quiet/silent post behavior.
- Linked discussion group and clear separation between channel publishing permissions and discussion-group permissions.

## 4. Community and cross-chat management
- Community/home that groups related channels and groups.
- Community-level admins and per-space visibility.
- Suggested spaces and approval rules.
- Shared announcement channel and linked discussion groups.
- Cross-space discovery, membership overview and leave controls.
- Community-level notification preferences and safety/reporting.

## 5. Message-level controls that must connect to settings
- Edit, delete for self/everyone, reply, quote, forward, copy and save.
- Pin/unpin where permitted.
- Reactions and polls.
- Scheduled/silent messages.
- Per-chat disappearing-message policy.
- Report message and block/report sender.
- Search and shared-media navigation.
- Message delivery/read state only where the product's privacy model allows it.

## 6. Permissions model

Every operation must be checked server-side. Hiding or disabling a browser button is not authorization.

| Actor | Intended scope |
|---|---|
| Account owner | Own account, own privacy, own sessions and own personal preferences |
| Space owner | All group/channel controls, ownership transfer and admin appointment |
| Admin | Only the explicit grants assigned by the owner |
| Moderator | Only moderation grants; no automatic access to ownership, privacy or billing |
| Member/subscriber | Read and interact within space rules |
| Non-member | Publicly exposed content only; private content denied |
| Anonymous | No private account, message, membership or settings access |

Rules:
- Default deny; grant the minimum required capability.
- Enforce role and resource membership on every server-side mutation and read.
- Prevent privilege escalation and owner lockout.
- Use auditable, atomic server-side operations for role, ownership and membership changes.
- Protect against username enumeration, invite abuse, replay and rate-limit evasion.
- Never expose private profile rows or internal user UUIDs as a side effect of discovery.
- Sensitive actions require confirmation and, where appropriate, recent authentication.

## 7. Implementation status against current KROVEX snapshot

### Present in the experimental branch
- Account display name and bio editing.
- Email-change request and password update flows.
- Theme, accent, font family and scale preferences.
- Notification preference storage (not push delivery).
- Group rename, member-role display, eligible removal and non-owner leave path.
- UI guard for username lookup until a secure server-side lookup exists.

### Partially present / requires real integration proof
- Preferences persistence and rehydration.
- Group member list and moderation authorization.
- Message permissions for channels.
- Email confirmation behavior under actual Auth settings.
- Attachment upload validation and size behavior.

### Not implemented or security-blocked
- Secure username lookup and member addition.
- Granular admin roles and ownership transfer.
- Mute/unmute persistence and authorization.
- Group avatar, description, rules, invite links and join-request workflow.
- Topics, welcome messages, slow mode, member restrictions, anti-spam and audit log.
- Channel admin grants, post scheduling, signatures, reactions configuration, comments and analytics.
- Community spaces.
- Full privacy controls, two-step verification/passkeys, session/device management.
- Push notification delivery, per-chat advanced notification rules.
- Complete data export and account deletion workflows.

## 8. Required data domains — design inventory only

These are logical domains for future schema/API design, not SQL instructions or approved migrations:
- `account_security_events`, `user_sessions_metadata`, `user_privacy_settings`
- `conversation_settings`, `conversation_role_grants`, `conversation_bans`
- `conversation_invite_links`, `conversation_join_requests`, `conversation_action_log`
- `conversation_topics`, `topic_settings`, `welcome_message_templates`
- `channel_post_settings`, `channel_post_schedule`, `channel_statistics_daily`
- `community_spaces`, `community_memberships`
- `device_push_tokens`, `notification_rules`
- `user_data_export_jobs`, `account_deletion_jobs`

Before any schema change, reconcile the repository migration history with the live database migration ledger. These proposed names do not imply that any table exists.

## 9. Delivery sequence and release gates

1. **Foundation:** reconcile migrations, document current policies/grants, establish real-JWT test harness, fix profile-directory exposure without breaking member-context display.
2. **Core account/settings:** prove preference persistence, profile/email/password behavior, notification preference semantics and responsive accessibility.
3. **Group governance:** secure username lookup, member addition, ownership transfer, granular roles, permission enforcement and audit log.
4. **Group experience:** invite links, join requests, group identity, history visibility, topics, welcome message, slow mode, moderation and member restrictions.
5. **Channel publishing:** channel roles, drafts, scheduled/silent posts, reactions, comments, signatures, subscriber privacy and statistics.
6. **Cross-chat capabilities:** folders, saved messages, richer search, per-chat settings, community spaces and push notifications.
7. **Account lifecycle:** sessions/devices, security controls, export, deletion, recovery and legal/support flows.

A feature is accepted only when:
- Its setting is persisted and reloaded correctly.
- Server-side authorization is tested for owner/admin/moderator/member/non-member/anonymous as applicable.
- UI state accurately reflects server state and failure states.
- Audit/event behavior is defined for sensitive operations.
- Mobile and desktop interaction/accessibility tests pass.
- No unresolved BLOCKER or ERROR remains in the feature's reviewed scope.

## 10. Current project safety boundary

This catalogue and the accompanying acceptance matrix are product/design documentation. No production database writes, schema migrations, policy/grant changes, Auth/Storage configuration changes, Edge Function deployments, production deployment, PR merge, spending or external disclosure are authorized or performed by this document.

## 11. Reference patterns reviewed

- Telegram groups and channels: granular administrator rights, group permissions, topics, invite links, channel reactions, comments and publishing workflows.
- WhatsApp groups: group-info and message permissions, member approval and administrator management.
- Signal groups: member invitations/requests, admin-only removal and disappearing-message controls.

These references inform feature coverage only. KROVEX must define its own privacy promises, security model, UI and technical implementation.
