# KROVEX — Product UI & Interaction Design

## Product direction
A premium, calm, high-trust messenger. Avoid toy-like gradients, oversized emoji, noisy borders, and decorative controls that do nothing. Use a restrained emerald identity with deep ink surfaces, clear typography, generous spacing, and accessible contrast.

## Design tokens
- Primary emerald: #087B69; deep emerald: #09252B; mint highlight: #65C8B2.
- Light canvas: #F4F8F8; elevated surface: #FFFFFF; text: #17343D; secondary text: #82949A; border: #DFEAE7.
- Dark canvas: #07171C; elevated surface: #10252B; primary text: #EAF4F2; secondary text: #9CB2B3; border: #254148.
- Status colors are semantic only: success #168568, warning #B7791F, error #B94B50, live #D74E55.
- Rounded surfaces: 12–18 px; hero surfaces up to 22 px. Use 1 px borders; shadows only for modal elevation.
- Typography: system sans-serif with Persian RTL alignment. Titles 20–24, section headings 16–18, body 14–16, metadata 11–12. Respect system font scaling.

## Core navigation
Keep the four primary destinations: Chats, Contacts, Calls, Stories. KROVEX AI is a separate destination and must not be disguised as a fifth core tab. Settings remain accessible from the profile/menu surface.

## Screen specifications

### 1. Sign in / account creation
- Dark deep-ink background with a compact K monogram and restrained emerald accent.
- One clear identity field (username or email only after the secure username/email authentication route is implemented), password field, reveal control, primary action, and secondary create-account action.
- Inline validation; no user enumeration. Recovery flow must be explicit and secure.
- Do not display a synthetic email address to users.

### 2. Chats
- Header with brand, search, profile/settings access.
- Conversation rows: avatar, title, last message, timestamp, unread badge, muted/pinned state.
- Composer actions: text first; attachment, camera, voice, and poll controls appear only when their underlying feature is implemented.
- Message bubbles distinguish sender and recipient with subtle surface contrast; message status and retry state are visible.
- Conversation lock is a local biometric gate; never claim server-side encryption from a UI lock.

### 3. Contacts
- Search by exact public username.
- Profile preview: avatar, display name, @username, verification state, mutual context when available.
- Clear start-chat action; do not expose email or phone details.
- Contact sync must be opt-in and request OS contacts permission only after the user selects “Find contacts”.

### 4. Calls
- Separate recent, missed, and outgoing call history states.
- Contact row with voice/video actions and clear call status.
- Request microphone/camera permission only after user initiates a call; explain why before the OS prompt.
- Current implementation is a placeholder; do not show active-call controls until WebRTC signaling and media transport are implemented and tested.

### 5. Stories and social hub
- Horizontal story rail with unseen/seen ring states and 24-hour expiry.
- Composer distinguishes a public post from a 24-hour status.
- Feed cards have author, timestamp, text/media, reactions and comments only when APIs are ready.
- Live cards are marked LIVE only when a server-authoritative live state exists. The current screen labels live streaming as metadata-only until WebRTC media is delivered.
- Respect audience policies: public, contacts, followers, private must never be treated as interchangeable.

### 6. Groups and channels
- Group profile: title, image, description, member count, roles and permissions.
- Channel profile: one-way publishing controls and subscriber count.
- Admin actions must be checked server-side, not merely hidden in the client.
- Invite links require revocation and expiry controls.

### 7. KROVEX AI
- Independent conversation screen with clear assistant identity, chat history, quota meter, and graceful offline/error state.
- Do not call a paid external model. First release may use a simple self-hosted/rule-based operator only if it is actually deployed and load-tested.
- Premium quota is enforced server-side, never trusted from client state.

### 8. Settings and profile
- Sections: account/security, appearance, notifications, privacy, storage/data, language, help/about.
- Theme and accent previews should update the whole app, not just save a preference.
- Notification and privacy controls must map to implemented behavior before being exposed as active toggles.
- Add export/delete account workflows only after server-side confirmation and recovery safeguards.

### 9. Premium and gifts
- Transparent monthly/yearly entitlement details, trial conditions, renewal/cancellation terms and quota.
- Do not show purchase buttons until payment provider and legal terms are configured.
- 15 permanent one-use gift codes are a launch requirement; issue them only after entitlement enforcement and redemption tests pass.

## Interaction and accessibility rules
- Every visible control must work or be visibly marked “در حال توسعه”; no fake buttons.
- RTL layout and Persian copy are first-class; timestamps and counters use locale-aware formatting.
- Minimum touch target 44×44 dp; support screen readers and large text.
- Loading, empty, offline, permission-denied, and retry states are designed explicitly.
- Avoid asking for any permission on first launch unless essential to account creation.

## Implementation boundary
The Social Hub currently uses existing public-feed, active-status, and public-live metadata APIs. It supports text-only publishing. Media upload, reactions, comments, private/follower feeds, contacts audience resolution, and actual audio/video streaming are not implemented by this screen.
