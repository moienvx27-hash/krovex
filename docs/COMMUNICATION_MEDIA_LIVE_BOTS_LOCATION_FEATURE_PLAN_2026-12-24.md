# KROVEX — Communications, Media, Live, Polls, Stories, Bots & Location Feature Plan

**Date:** 2026-12-24  
**Branch:** feature/username-login-ui  
**Status:** Product/technical design only. No database, storage, auth, infrastructure, provider, or production changes are made by this document.

## Product goal

KROVEX is intended to become a full-featured messenger. The following capabilities are product requirements for private chats, groups and channels where relevant. A feature is not complete merely because its button or screen exists: each capability needs its data model, authorization, privacy controls, operational service, accessibility, failure states, and automated tests.

## Current baseline observed in the experimental app

- The app currently has one generic attachment picker with an allowlist for JPEG, PNG, WebP, GIF, PDF, text, MP3/MP4/OGG/WebM audio and MP4/WebM video.
- The current client uploads through Supabase Storage bucket `krovex-chat-files`, then inserts a `messages` row and a `message_attachments` row.
- The observed app currently enforces a 50 MiB client-side maximum. This is not a security boundary and does not prove that the backend validates file signatures or that media playback/rendering is complete.
- The current generic attachment path classifies image MIME as image and other types as file. It is not evidence of complete audio/video player UX.
- No verified WebRTC call/signaling service, group voice/video room, live streaming/SFU, GIF search provider integration, polls subsystem, stories/status subsystem, bot runtime, mini-app sandbox, or location-sharing subsystem has been established in the inspected app.
- Live storage plan limits and existing private-bucket policies must be respected. The requested 100 MB target is not currently supported by the known Free-tier 50 MiB object cap.

## Feature catalogue and acceptance requirements

### 1. One-to-one voice and video calls

- Start voice or video call from an eligible direct conversation.
- Incoming call screen: caller identity from authorized profile data, accept/decline, timeout, missed-call record.
- In-call controls: mute microphone, camera on/off, switch camera, speaker/audio route where supported, hang up, connection quality.
- Permission prompts only after a user starts a call; explain microphone/camera access.
- Call states: ringing, connecting, active, reconnecting, ended, declined, busy, failed.
- WebRTC media; authenticated signaling; short-lived call room credentials; TURN relay for restrictive networks; no public room IDs as authorization.
- Do not persist call media by default. Recording, if ever considered, needs explicit consent from every participant and a separate policy.
- Tests: unauthorized room join denied; call invitation expiry; permission denied; reconnect; two-client browser/device test; no media leakage after hang-up.

### 2. Group voice/video rooms ("voice chat" and group video call)

- Start a scheduled or instant voice room in a group; eligible group admins may manage who can start rooms.
- Join/leave, mute/unmute self, raise hand, speaker queue, host/moderator controls, invite members, room title, participant count.
- Optional group video stage with camera controls and explicit camera permission.
- Moderation: host mute/remove, report participant, prevent non-members from joining, moderator handoff.
- Scalable SFU media architecture rather than peer-to-peer mesh for larger rooms; capacity and bandwidth limits must be tested.
- Room lifecycle and audit events; no hidden microphone/camera activation.
- Voice rooms and video calls are separate capabilities with distinct permission and network requirements.

### 3. Live broadcasts

- Authorized channel admins can schedule/start/end a live broadcast.
- Audience join, live viewer count, reactions/chat if enabled, moderator controls, report stream, reconnect and ended state.
- Optional guest speakers only after explicit invitation and role approval.
- Ingest and distribution service (WebRTC SFU for interactive low-latency, or managed HLS/LL-HLS for large audiences); CDN/egress costs and regional availability must be assessed before selection.
- Stream keys and credentials are secret, scoped, rotatable and never embedded in public client code.
- Recording/replay is opt-in, clearly indicated, retention-limited, and requires rights to broadcast the media.
- Safety controls: admin/moderator roles, block/report, slow mode, audience restrictions and emergency end-stream.
- Not available until a real media infrastructure, budget and abuse response process are approved.

### 4. GIFs and animated media

- GIF picker in composer with search, categories, recent/favorites and accessible previews.
- Integrate a licensed/approved GIF provider or a curated first-party library; review provider terms, privacy and content moderation.
- Send GIF as a media message with a safe preview and fallback link/file.
- Enforce size/type limits, malware scanning where applicable, content policy, and reduced-motion accessibility.
- Do not treat arbitrary remote URLs as trusted media.

### 5. Polls and quizzes

- Create poll with question, 2–10 options initially, single/multiple choice, optional anonymous voting, optional quiz/correct answer, optional close time.
- Vote once per eligible account unless multiple-choice is enabled; server enforces eligibility and duplicate prevention.
- Creator/admin may close or delete poll under policy; results visibility configured as public-after-vote or after-close.
- Support poll in direct chat, group and channel with destination-specific permissions.
- Tests: duplicate votes, concurrent voting, closed poll, removed member, channel subscriber vs admin, anonymous results privacy.

### 6. Posts and status/stories

- Separate channel posts from temporary personal status/stories.
- Channel posts: text, media albums, captions, links, polls, scheduled publication, edit/delete, pin, reactions, view metrics.
- Personal status: photo/video/text status, selected audience (contacts/selected users/hidden list) only if a verified contacts/privacy model exists; expiry default 24 hours; view list visible only to owner.
- Status privacy must be enforced server-side. Do not expose a status to all authenticated users by default.
- Upload progress, retry, delete, expiry cleanup and storage quota.
- Do not label ephemeral status as end-to-end encrypted unless the protocol is actually implemented and independently reviewed.

### 7. Media and file sharing in direct chats, groups and channels

- Supported types: photos, GIFs, video, audio/music, voice messages, documents and other explicitly allowlisted file types.
- Context rules: direct and group members may send according to membership; channels allow only authorized publishers/admins to post unless a separate submission feature is approved.
- UX: camera/gallery/file picker, preview, caption, upload progress, cancel/retry, download/open, media gallery, file details, playback controls, video scrubber, image zoom, audio waveform/seek.
- Security: server-side MIME and file-signature checks, generated storage names, size quotas, private bucket, short-lived signed URLs, membership check on download, abuse scanning, cleanup of orphaned objects, rate limits and audit events.
- Resumable/TUS uploads for large media after confirming platform object-size limits; resumable upload does not override the provider's maximum object size.
- Current 50 MiB limit is the baseline; larger limits require a plan/infrastructure decision and backend validation, not just changing the HTML input.
- Audio/video transcoding, thumbnails and metadata extraction should run in isolated background workers with resource limits.

### 8. Bots

- Bot directory with verified publisher, description, permissions, privacy summary, support/report links and last-updated date.
- Bot creation flow: bot identity, token issuance/rotation/revocation, webhook or event subscription, allowed commands, scopes and rate limits.
- Bot tokens are shown once, stored hashed/encrypted where appropriate, and never exposed in logs or client bundles.
- Permission model: read commands, receive mentions, send messages, manage polls, moderate content, publish to a channel — each scope independently granted by an owner/admin.
- Bots cannot read all private messages by default; only explicitly addressed commands/events are delivered.
- Admin audit log, revoke button, abuse reporting, quotas, sandboxing and developer terms.
- Initial bot platform should be limited to a documented API/webhook model; arbitrary user code execution is not in the first release.

### 9. Mini-apps / in-app programs

- Curated mini-app catalogue with publisher verification, permissions manifest, privacy disclosures, versioning and review status.
- Run in a sandboxed webview/iframe with strict CSP, origin isolation, no direct access to auth tokens, storage secrets, arbitrary local files, camera/microphone/location unless separately consented.
- Narrow capability bridge with per-action permission prompts and revocation.
- Payment, purchases and external account linking are excluded until legal, provider and age-appropriate requirements are reviewed.
- No arbitrary plugin installation or unrestricted JavaScript execution in the host app.
- Provide report, disable, uninstall, update and revoke permissions.

### 10. Location sharing

- One-time location message and optionally time-limited live location sharing.
- User selects the recipient/chat and duration explicitly; clear preview before sending; stop-sharing control always visible.
- Live sharing is off by default, expires automatically, and can be stopped immediately.
- No background location collection by default; request OS location permission only after a clear user action and explain approximate vs precise location.
- Share only with selected conversation members; server checks membership on every read; short retention and deletion on expiry.
- Do not show a user's location in a public channel by default. Channel location posts must be deliberate public content with a separate confirmation.
- Tests: denied permission, approximate-only permission, expired share, revoked share, removed member, non-member access denied, location data not present in logs/analytics.

## Cross-cutting settings required

- Per-chat permissions for calls, voice rooms, live sessions, media, GIFs, polls, posts and location.
- Notification controls per direct chat, group, channel, call, live session and mention.
- Data saver, auto-download by media type/network, upload quality, playback autoplay and reduced-motion settings.
- Privacy defaults for presence, read receipts, typing indicators, story audience, call invitations and location sharing.
- Accessibility: keyboard/screen-reader labels, captions where available, reduced motion, large text, RTL layouts.
- Safety: block/report, content controls, invite abuse prevention, moderator tools, rate limits and admin action logs.

## Suggested delivery order

1. **Foundation / security gates:** migration history reconciliation; profile privacy fix design; private media authorization; server-side file validation; membership/role authorization; event and audit model.
2. **Media sharing baseline:** correct image/video/audio/document rendering and upload states in direct/group/channel contexts; private download authorization; media gallery.
3. **Polls:** schema/RPC, voting rules and real-JWT tests.
4. **GIF picker:** provider/terms/privacy decision, moderation and UI.
5. **Stories/status:** audience/privacy model, expiry worker and storage lifecycle.
6. **One-to-one calls:** signaling, STUN/TURN, call UX and device/browser tests.
7. **Group voice/video rooms:** SFU, host roles, moderation and load tests.
8. **Channel live broadcasts:** streaming pipeline, moderation, replay policy and cost review.
9. **Bots:** scoped bot API, tokens, webhooks, audit and quotas.
10. **Mini-apps:** curated catalogue and isolated runtime after security review.
11. **Location:** one-time sharing first; live location only after privacy/retention tests.

## Release gates / no false completion

- This document is a specification, not implementation evidence.
- No migrations, RLS changes, storage policy changes, Auth changes, edge-function deployments, new paid providers, media infrastructure, or production releases are authorized by this feature request alone.
- Before any paid media/TURN/SFU/CDN/GIF provider is selected, present expected recurring costs and obtain explicit owner approval.
- Each feature needs design review, implementation, automated tests, real JWT authorization tests, abuse/security review, accessibility check, and operational monitoring.
- Mock browser tests cannot prove media transport, real storage policies, RLS, call privacy or live broadcast behavior.
