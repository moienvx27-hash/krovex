# KROVEX Messenger — Authentication Acceptance Test Plan

## Status

This is a test plan only. It does not certify production authentication and does not authorize deployment, database changes, or account creation.

## Evidence already available

- The Playwright browser suite completed successfully on the Season 2 branch: 11 tests passed.
- The deployed `username-login` function's CORS preflight returned 204 for the configured GitHub Pages origin and 403 for an unapproved origin.
- The browser suite uses an in-memory Supabase test double. Its username-login mock returns synthetic session tokens and does not validate a real password, query real profiles, exercise the deployed Edge Function, or prove that Supabase Auth issued a valid session.
- Therefore, the successful browser suite is evidence for UI flow and client-side session handoff only. It is not evidence of real credential authentication.

## Required real-account checks

Use only owner-created, non-sensitive test accounts. Never put passwords, access tokens, refresh tokens, service-role keys, or recovery codes in issues, chat, screenshots, logs, or test reports.

1. Create two dedicated test accounts through the normal signup flow, using distinct test email addresses and unique usernames. The account owner should perform this step manually.
2. Confirm signup behavior in the project's current email-confirmation configuration; do not change Auth settings for this test.
3. For account A, sign in with email + password.
4. Sign out, then sign in with the same account using username + password.
5. Confirm both methods resolve to the same account identity without displaying or exposing the email mapping in the username-login response.
6. Repeat with account B to ensure the behavior is not accidentally tied to one account.
7. Submit an incorrect password for a known username and an unknown username. Confirm both produce the same public authentication failure response.
8. Verify the rate limit after the configured threshold using a test account, and confirm the function fails closed if the rate-limit RPC is unavailable. Do not run load or denial-of-service tests.
9. Refresh the page after successful sign-in and verify the session remains valid through the normal Supabase client flow.
10. Confirm sign-out clears the visible authenticated state and that protected messenger actions remain unavailable after sign-out.

## Evidence to record

Record only:
- test account labels such as `A` and `B` (not email addresses or usernames),
- pass/fail for each check,
- UTC date/time,
- relevant GitHub Actions run URL or non-sensitive function log reference,
- sanitized error category (never raw tokens or credentials).

## Release gates

- All applicable checks above pass.
- Any failure is investigated and fixed on the non-production branch.
- The exact deployed function version is reviewed before any deployment.
- Deployment, Auth configuration changes, database/RLS changes, and production release require separate explicit owner approval.
