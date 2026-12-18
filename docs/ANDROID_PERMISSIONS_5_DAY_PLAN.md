# KROVEX — Android Permissions & 5-Day Readiness Plan

## Permission policy
Ask only at the moment a user invokes the feature. Show a short in-app explanation first. Handle denial and “don't ask again” without blocking unrelated messaging features. Never request permissions merely to make the app appear complete.

## Permission inventory
| Capability | Android permission / system API | Request moment | Current status |
|---|---|---|---|
| Push notifications | POST_NOTIFICATIONS (Android 13+) | After user enables notifications or completes onboarding | Not integrated |
| Camera | CAMERA | When taking a photo/video or starting a video call | Not integrated |
| Microphone | RECORD_AUDIO | When recording voice or starting an audio/video call | Not integrated |
| Photos/media | Android Photo Picker preferred; media permissions only if required by chosen picker | When attaching media | Not integrated |
| Contacts | READ_CONTACTS only if direct contact matching is implemented | User taps “Find contacts” | Not integrated |
| Biometric lock | BiometricPrompt / Expo LocalAuthentication | When user enables chat lock, then when opening a locked chat | Not integrated |
| Location | ACCESS_COARSE_LOCATION / ACCESS_FINE_LOCATION | Only if location sharing is implemented and user selects it | Not currently needed |
| Bluetooth | Only if a future call accessory flow requires it | At that feature's point of use | Not currently needed |

## Five-day execution plan
### Day 1 — Product design and baseline
- Finalize screen inventory and visual tokens.
- Integrate the first social hub screen.
- Run typecheck and review all visible controls for truthful states.
- Record known gaps and freeze scope for the first beta.

### Day 2 — Core navigation and settings
- Refine chats, contacts, calls, stories, profile and settings layouts.
- Ensure theme preference is applied consistently, or mark it as stored-only until wired.
- Add loading, empty, offline and error states.

### Day 3 — Permission-ready implementation
- Add only the Expo modules required by the first beta.
- Add Android permission declarations only for implemented features.
- Implement pre-permission rationale, grant/deny handling, and no-permission fallback.
- Test on at least one Android 13+ device/emulator.

### Day 4 — Security and end-to-end checks
- Verify auth and RLS with two real test accounts.
- Verify private conversations, profile visibility, status audience, and storage access.
- Test permission denial, app restart, and session expiry.
- No production rollout if any critical security check is unresolved.

### Day 5 — Release readiness review
- Produce Android development/preview build, inspect manifest and requested permissions.
- Verify app icon, package ID, privacy disclosures, support/contact details and store assets.
- Separate OS permissions from store/developer account approvals. Store submission may require account registration, identity verification, privacy declarations and review time; it cannot be guaranteed in five days.
- Publish only after the owner reviews the build and explicitly approves release.

## Hard constraints
- Free-tier only; no paid services, upgrades, subscriptions, or API usage that can incur charges.
- Do not request contacts, location, camera, or microphone permission until the corresponding feature is implemented and user-triggered.
- No production-ready claim until Android build, two-account E2E, security checks and release review pass.
