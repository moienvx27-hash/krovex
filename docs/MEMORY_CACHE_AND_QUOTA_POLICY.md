# KROVEX memory, cache, and storage policy

This document distinguishes three different resources so product limits are not confused.

## 1. Cloud file storage
- Initial user-facing attachment limit: 200 MiB per file after the R2 multipart flow is live and tested.
- Total account storage quota must be a separate product setting; do not imply that 200 MiB per file means unlimited total storage.
- Store binary objects in private object storage. Store only metadata and references in Postgres.
- Track bytes used, upload state, owner, conversation, MIME type, and timestamps.
- Define retention and deletion behavior before launch. User deletion should remove metadata and schedule object deletion safely.

## 2. Device RAM
- RAM is not cloud storage and cannot be increased by this app.
- Avoid base64 conversion and whole-file buffering.
- Stream or slice uploads, cap concurrency, lazy-load media, and release preview resources.
- Under memory pressure, pause optional prefetching and evict disposable caches first.

## 3. Local cache and offline data
- Cache is temporary and may be evicted by the operating system.
- Messages remain authoritative in the backend; local cache must be reconciled with server state.
- Any future offline outbox must encrypt locally stored content, enforce a size quota, retry idempotently, and expose clear sync status.
- Never store access tokens or private message content in unprotected logs.

## 4. Operational safeguards
- Show storage usage and quota clearly; warn before quota exhaustion.
- Provide cleanup controls for downloaded media and cache without deleting server messages.
- Monitor upload failures, orphan objects, latency, and storage usage without logging secrets.
- Establish backup/restore and retention policies before describing the service as backed up.

## Release gate
No new 200 MiB UI limit or claim of expanded storage until private multipart uploads, authorization, cleanup, and low-memory Android tests pass.
