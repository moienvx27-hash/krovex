# KROVEX Phase 14 — UI Design Brief

Status: **Approved direction for design exploration; implementation requires its own review.**
Branch: `design/phase14-ui-system`
Relationship to Phase 1 M5: independent workstream. M5 remains the delivery priority. Do not edit M5 implementation files from this branch or merge either PR without project-owner approval.

## 1. Product direction

Build a polished, colorful, premium-feeling messaging interface for KROVEX. Telegram may inform familiar interaction patterns and information architecture, but KROVEX must have its own visual identity, icons, components, spacing, illustrations, and composition. Do not copy Telegram branding, proprietary assets, or exact screen designs.

## 2. Approved visual decisions

- Primary: `#6C5CE7` (indigo-violet).
- Secondary: `#00CEC9` (turquoise).
- Accent: `#FDCB6E` (soft amber; use sparingly for highlights/unread states).
- Light surface: `#F8F9FA`.
- Dark surface: `#1A1A2E`.
- Primary dark text: `#2D3436`.
- Light text on dark surfaces: `#DFE6E9`.
- Persian font: Vazirmatn.
- Latin font: Inter.
- Themes: Light, Dark, and System/Automatic.
- Chat wallpaper: subtle geometric SVG pattern using circles and curved lines, approximately 2–5% opacity; must preserve text contrast and offer a plain-background/reduced-decoration fallback.
- Message bubbles: rounded, distinct incoming/outgoing surfaces, restrained shadow, optional tail; do not make tails mandatory on compact/group layouts.
- Header: translucent/glass treatment only where contrast, scroll behavior, and device performance remain sound.
- Composer: rounded, clear affordances, accessible focus states; gradient send action may use approved primary/secondary palette.

## 3. Settings information architecture

1. Account: profile photo, display name, username, email, bio.
2. Privacy and Security: last seen/online visibility, read receipts, blocked users, active sessions, account security.
3. Notifications: private chats, groups, channels, sounds, vibration, previews.
4. Data and Storage: automatic downloads, media quality, cache usage/clear cache, data-saving mode.
5. Appearance: Light/Dark/System, font size, accent color, chat wallpaper, bubble density.
6. Language: Persian, English, Arabic; correct RTL/LTR behavior per language.
7. Devices and Sessions: active sessions, device details, revoke session.
8. Advanced: KROVEX AI, bots, accessibility, diagnostics where appropriate.

Do not display controls as functional until the corresponding backend behavior exists. Clearly label unavailable/future settings rather than presenting fake toggles.

## 4. Core layout patterns

- Responsive conversation list with avatar, title, preview, timestamp, unread count, mute/pin indicators.
- Chat header with conversation identity and contextual actions.
- Message timeline with incoming/outgoing bubbles, dates, unread separator, delivery/read state only when backed by actual data.
- Composer with attachment/action affordances that are enabled only for implemented features.
- Mobile bottom navigation: Chats, Contacts, KROVEX AI, Settings; hide or adapt when it conflicts with active chat navigation.
- Desktop/tablet: adaptive multi-pane layout, not a stretched mobile column.
- Settings pages: category navigation and clear account/security grouping.

## 5. Accessibility and quality requirements

- WCAG AA contrast target for text and interactive controls.
- Keyboard navigation and visible focus indicators.
- Touch targets suitable for mobile.
- Respect reduced-motion preference.
- RTL layout must be native, not a visual afterthought; mixed Persian/Latin strings and timestamps must remain legible.
- Font loading must include robust local/system fallbacks and avoid blocking first paint.
- Pattern and glass effects must not reduce readability or cause noticeable performance regressions.
- Provide empty, loading, error, disabled, and offline states.
- Do not use color alone to convey unread, selected, sent, or failed states.

## 6. Delivery plan

P0:
- Design tokens, typography, spacing, radii, elevation, icon rules.
- Responsive app shell and navigation.
- Chat wallpaper and message bubble visual system.
- Login and authentication screen polish, without changing authentication semantics.

P1:
- Conversation list, chat header, composer and empty/loading/error states.

P2:
- Settings information architecture and page layouts.
- Theme switching and user-selectable accent/wallpaper preferences.
- Language/RTL refinements and accessibility pass.

The first deliverable is a design-system specification and component inventory. UI implementation should follow in isolated, reviewable commits and a separate Draft PR. Avoid touching `app.js` while M5 changes are underway; prefer isolated stylesheet/token/component files, then integrate only after M5 stabilizes.

## 7. Scope boundaries

- This workstream does not authorize changes to database schema, RLS, auth, storage, message semantics, or M5 behavior.
- Do not claim that settings are persisted until persistence is implemented and tested.
- Do not claim calls, bots, AI, notifications, or device-session revocation are functional unless their backend integrations exist.
- PR #9 remains Draft and Unmerged. No PR is to be merged without explicit project-owner approval.
