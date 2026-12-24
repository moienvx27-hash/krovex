# KROVEX Messenger — Username Login and Messaging Audit

**Date:** 2026-12-24  
**Branch:** feature/username-login-ui  
**Purpose:** Read-only implementation review; no production changes.

## Verified CI evidence

- Run 51563613831 completed successfully; job `mock-browser` concluded `success`.
- Earlier mock-browser runs: 51563038197 (11/11) and 51563049934 (12/12).
- These runs validate browser behavior against a Supabase mock. They do not prove live Supabase authentication, RLS behavior, Realtime delivery, or multi-user messaging.

## Deployed username-login Edge Function

The live Supabase function `username-login` was retrieved read-only.

- Status: ACTIVE; version: 1.
- `verify_jwt=false`.
- Deployed source SHA-256: `193cf0205ac34d9f703253ab2f76a72c2bbe0d61d94a29403703d64c38d878ce`.
- The handler requires an allowed Origin, POST, JSON, validates username syntax and password bounds, applies a fail-closed per-username rate limit (8 attempts / 900 seconds), resolves the profile's auth user server-side, performs password authentication, and returns session tokens without returning the email mapping.
- Unknown usernames and incorrect passwords share a generic authentication failure.
- CORS Origin validation is not a substitute for authentication or abuse controls.
- No live sign-in was attempted; no test account credentials were used.

## Source parity status

The deployed function source was retrieved, but the expected repository path `supabase/functions/username-login/index.ts` was not found on `feature/username-login-ui`. Exact deployed/repository source parity therefore remains **UNVERIFIED / ERROR**. Do not redeploy or alter the function as part of this audit. Locate the authoritative source path and compare byte-for-byte before any release decision.

## Messaging coverage found in repository tests

- M2 mock-browser coverage: chronological ordering, deleted/foreign-conversation filtering, and 100-message limit.
- M3 mock-browser coverage: sending and reloading a message in seeded mock state.
- M4 mock-browser coverage: idempotent retry behavior and simulated lost response.
- The inspected tests use a local Supabase mock and seeded users/conversations.
- The inspected scenarios cover a direct conversation. No live two-user direct-chat test or live group creation/membership/authorization test was evidenced by these files.

## Outstanding release gates

1. Locate and compare the authoritative Edge Function source with the deployed SHA.
2. Run controlled live email and username authentication tests with dedicated test accounts.
3. Verify direct messaging with two distinct test users.
4. Verify group creation, membership, role enforcement, and message isolation with multiple test users.
5. Resolve the previously recorded profile privacy ERROR and migration-history BLOCKER before public release.
6. Reassess rate limiting beyond per-username controls and current storage attachment limits.

## Safety boundary

This audit is documentation only. No Supabase SQL, RLS policy, Auth configuration, Edge Function, Storage configuration, user data, production branch, merge, or deployment was changed.
