# KROVEX file storage and cache foundation

Status: design and deployment preparation only. No Cloudflare bucket, credentials, Worker, or production storage migration is confirmed by this repository change.

## Product target
- Initial maximum attachment size: 200 MiB per file.
- Private object storage; never enable public bucket access for chat attachments.
- Supabase remains the identity, conversation-membership, message, and attachment-metadata authority.
- Cloudflare R2 is the proposed object store, subject to account/bucket setup and successful integration tests.
- Keep the existing Supabase Storage path and its 50 MiB validation unchanged until the replacement is deployed and verified.

## Required upload architecture
1. Browser obtains the current Supabase access token.
2. A server-side Cloudflare Worker validates the token against the Supabase Auth user endpoint and checks conversation membership.
3. Worker creates an R2 multipart upload for a server-generated object key. Never accept arbitrary bucket names or object keys from clients.
4. Worker returns short-lived presigned UploadPart URLs and upload identifiers; client uploads bounded chunks (recommended 8–16 MiB) with retry and progress reporting.
5. Worker validates ownership and upload state, completes the multipart upload, and verifies final object size with HeadObject before returning success.
6. Client writes message and attachment metadata through Supabase under the user's JWT and existing RLS policies.
7. Downloads are authorized by the Worker after membership checks and use short-lived signed URLs or streamed private responses.
8. Abort abandoned multipart uploads; configure an R2 lifecycle rule to clean up incomplete multipart uploads after one day.

## Security requirements
- R2 bucket remains private.
- R2 secret access key and Supabase service-role key are Worker secrets only. Never commit them, put them in browser code, or paste them into chat.
- Use exact allowed web origins in CORS; do not use * with credentials.
- Validate file size (200 MiB maximum), MIME type, filename length, conversation membership, and object-key ownership server-side.
- Apply request rate limits and short URL expiry.
- Do not trust client-supplied user IDs, conversation IDs, byte sizes, or completion manifests without server validation.
- Ensure failed metadata writes trigger object cleanup or an orphan-file reconciliation process.
- Keep audit logs free of access tokens, signed URLs, and secret values.

## Browser memory and device performance
- Never read a full large file into an ArrayBuffer or base64 string.
- Slice files into bounded chunks and upload sequentially or with low bounded concurrency (2 parts).
- Release references to completed chunks and revoke temporary object URLs when no longer needed.
- Keep attachment previews lazy-loaded and limit image/video preview memory.
- Use a bounded cache with a documented eviction policy; cache is disposable and never the source of truth.
- Do not promise offline delivery until an encrypted, quota-aware outbox and conflict/retry behavior are implemented.

## Acceptance checks before enabling 200 MiB
- Upload, resume/retry, complete, abort, and download a 200 MiB test file.
- Verify rejection at 200 MiB + 1 byte and for disallowed MIME types.
- Verify a non-member cannot initialize, complete, or download another conversation's object.
- Verify expired presigned URLs fail.
- Verify interrupted uploads can be resumed safely and abandoned multipart uploads are cleaned up.
- Verify no R2 secret appears in built web assets, Git history, logs, or browser network responses.
- Test on a low-memory Android device and constrained network.
- Only after all checks pass, update UI limits and remove the old 50 MiB path.

## Current blockers
- Confirm the R2 bucket exists and is named krovex-files.
- Create least-privilege R2 S3 API credentials and store them as Worker secrets.
- Deploy and configure the Worker, R2 binding, CORS, and lifecycle cleanup.
- Confirm the actual production web origin(s).
- Implement and test the Worker and browser multipart client; this document does not claim that upload integration is live.
