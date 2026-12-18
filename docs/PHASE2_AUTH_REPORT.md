# KROVEX Phase 2 — Authentication Hardening Report

Date: 2026-12-18
Branch: `security/phase2-auth-hardening`
Scope: browser-side authentication flow improvements and static checks. This report does not certify live email delivery, dashboard configuration, or real-browser end-to-end behavior.

## Implemented on the isolated feature branch

- Explicit Supabase Auth PKCE flow with URL callback detection, persisted sessions, and automatic token refresh.
- Both CDN fallback imports pin the current stable Supabase JS SDK version 2.120.1.
- Explicit same-app redirect for signup confirmation and password recovery.
- Password confirmation on both signup and password reset.
- Password recovery does not require the user to re-enter the account email after opening the recovery link.
- Native browser email validation is retained.
- Persisted sessions are verified against Supabase Auth using `getUser()` before the app loads.
- Generic Auth error messages avoid disclosing whether an email is registered; raw Auth errors are not logged to the browser console.
- Password recovery request with a generic success message to reduce account enumeration.
- Recovery callback handling through the `PASSWORD_RECOVERY` event.
- New-password confirmation and a 10-character client-side minimum before update.
- Password update through Supabase Auth `updateUser`, followed by local-session sign-out.
- Explicit local sign-out for the current device, plus a separately confirmed global sign-out request using Supabase's global scope. Refresh tokens for other sessions are revoked; already-issued access JWTs can remain valid until their expiry.
- Accessible recovery status announcement and a dedicated static audit workflow.

## Security design notes

- The browser still uses only the Supabase publishable key. No service-role key or secret is added.
- User-editable user metadata is not used for authorization decisions.
- No database tables, policies, triggers, functions, users, passwords, or migration history were changed.
- No credentials were used in static tests.

## Required hosted-project configuration / external verification

1. Confirm `https://moienvx27-hash.github.io/krovex/` is present in Supabase Auth > URL Configuration > Redirect URLs. The connected tools do not expose this dashboard allowlist for verification.
2. Keep email confirmation enabled.
3. Review the configured email OTP/link expiry and choose a suitably short value without making legitimate confirmation and recovery links unusable.
4. Keep the existing minimum password length at 10 or higher.
5. Leaked Password Protection is currently reported disabled by Supabase security checks; this control is plan-gated and remains an open warning on the current plan.
6. Session lifetime/inactivity/single-session controls are plan-gated on Supabase Pro and above; no unsupported setting was assumed or changed.
7. Test actual signup confirmation, reset email delivery, callback, password update, old-password rejection, session refresh, and sign-out in a real browser before release.

## Validation status

- **Static authentication audit: PASS (22/22 checks), and JavaScript module syntax: PASS.** GitHub Actions run [50316681464](https://github.com/moienvx27-hash/krovex/actions/runs/50316681464) completed successfully on the latest authentication code and audit.
- Browser module syntax is checked by the dedicated GitHub Actions workflow.
- Live email delivery, redirect allowlist, browser callback behavior, and session revocation have not yet been certified. Supabase documents session lifetime and single-session limits as Pro-plan features; the current Free project cannot be configured with those controls.
- Do not claim Phase 2 complete until the hosted configuration and live flow checks pass.
