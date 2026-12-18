# KROVEX Phase 1 browser testing

## Mock browser suite

Run locally with Node 20+, Python 3, and npm:

```sh
npm install --no-package-lock --ignore-scripts --no-audit --no-fund
npx playwright install --with-deps chromium
npm run test:browser
```

The GitHub Actions workflow `.github/workflows/phase1-playwright-mock.yml` runs the same Chromium tests using Python's static HTTP server. It is independent of Cloudflare Pages/Preview.

The test suite intercepts the Supabase JavaScript CDN module and supplies a deterministic in-memory test double. It exercises the real KROVEX HTML, CSS, boot script, app module, and browser DOM. It currently covers Persian login/signup UI, mocked sign-in, and visible sign-out cleanup.

## Explicit limitations

A passing mock suite does **not** prove:
- real Supabase Auth/JWT behavior;
- PostgreSQL RLS or database writes;
- Supabase Realtime / `postgres_changes` delivery;
- two-account isolation;
- Storage uploads or signed URLs;
- Cloudflare deployment or Preview health.

The mock is test-only and is never imported by production application code.

## Real Supabase E2E

A separate future workflow may use two dedicated test users and repository Actions secrets. Do not put service-role keys, test passwords, or other credentials in source files or logs. The real workflow must be opt-in until dedicated test users, cleanup policy, and secret configuration are verified. It must use separate browser contexts and must never target ordinary user data.
