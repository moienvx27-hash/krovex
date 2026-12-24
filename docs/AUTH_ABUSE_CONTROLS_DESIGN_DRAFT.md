# Authentication Abuse Controls — Design Draft (No Production Changes)

Date: 2026-12-24
Status: DRAFT — security design only; no database, Edge Function, Auth, or provider configuration changes applied.

## 1. Verified baseline and scope

The reviewed username-login flow currently enforces an atomic limit of 8 attempts per 900-second window, keyed by an HMAC of the normalized username identifier. The database function that consumes an attempt is SECURITY DEFINER with an empty search_path, and its EXECUTE grants are limited to postgres and service_role. The backing private rate-limit table is not directly accessible to anon or authenticated roles.

This is a useful per-identifier control, but it does not bound attempts distributed across many different usernames. The current review also did not establish a verified expiry/cleanup mechanism for old rate-limit rows. These are open design gaps, not evidence that an account has been compromised.

## 2. Required layered model

### A. Per-identifier control
- Preserve atomic server-side counting keyed by a keyed digest of the normalized identifier.
- Do not store raw usernames, emails, passwords, or access tokens in rate-limit keys or logs.
- Keep the failure response generic so callers cannot distinguish unknown usernames from wrong passwords.
- Confirm the limit and window against usability and abuse evidence before changing either value.

### B. Network / source control
- Add a separate source-level control only if the Edge runtime provides a trustworthy client address or a provider-supported rate-limiting primitive.
- Never trust arbitrary client-supplied forwarding headers as identity; they can be spoofed.
- If a trustworthy source signal is unavailable, document that limitation rather than implementing a fake IP limiter.
- Consider a coarse global circuit breaker for abnormal aggregate traffic, with safeguards against one source denying service to everyone.

### C. Service-wide protection
- Establish bounded concurrency and request budgets at the edge/provider layer where supported.
- Protect the rate-limit store itself against unbounded row growth and expensive attacker-controlled key churn.
- Keep authentication checks and rate-limit consumption atomic where possible; failures of the limiter must fail closed for the protected login path without exposing internal errors.

### D. Retention and cleanup
- Define a maximum retention period for inactive identifier buckets based on the longest relevant window plus an operational safety margin.
- Prefer provider-supported scheduled cleanup or bounded lazy expiry with a reviewed index.
- Cleanup must be idempotent, bounded per run, and restricted to the private rate-limit data.
- Do not enable a cron extension or create a scheduler in production as part of this draft.
- Verify the actual cleanup mechanism and its execution identity before treating retention as solved.

## 3. Required tests in an isolated environment

1. Repeated attempts for one identifier are limited atomically under concurrent requests.
2. Requests across many distinct identifiers are still constrained by service/source controls.
3. Unknown-user and wrong-password responses remain indistinguishable to the client.
4. Malformed input, unsupported methods, and unexpected content types fail safely.
5. Limiter-store errors do not silently bypass protection.
6. Spoofed forwarding headers cannot reset or evade a trusted source limit.
7. Expired buckets are cleaned within the documented retention objective.
8. Cleanup cannot delete active buckets or unrelated private data.
9. No response or log contains raw passwords, bearer tokens, service-role keys, or raw identifiers.
10. Realistic anon/authenticated JWT contexts are used; service-role-only tests are insufficient for public endpoint behavior.

## 4. Operational signals

Collect only privacy-minimized counters: accepted/rejected totals, coarse failure categories, limiter backend health, and cleanup outcomes. Avoid raw identifiers and request-body logging. Define alert thresholds and a safe response playbook before enabling new controls.

## 5. Rollout and acceptance gate

- First validate the design against provider capabilities and the deployed Edge Function source.
- Resolve repository/deployment source parity before preparing a deployment candidate.
- Implement and test in an isolated disposable environment only.
- Review exact SQL, function source, grants, retention behavior, and rollback plan before any production change.
- Do not mark the issue resolved until identifier, source, service-wide, fail-closed, and retention tests pass and no open BLOCKER or ERROR remains in the reviewed scope.

## 6. Explicit non-actions

This document does not change the deployed username-login function, Supabase database, Auth settings, Edge Function configuration, scheduled jobs, or provider plan. No production deployment or database mutation is authorized by this draft.
