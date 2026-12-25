import assert from 'node:assert/strict';

const endpoint = 'https://idptmiyntxcleikqtswp.supabase.co/functions/v1/krovex-site-intake';
const origin = 'https://moienvx27-hash.github.io';
const publicKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlkcHRtaXludHhjbGVpa3F0c3dwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MDE3ODUsImV4cCI6MjExMzA3Nzc4NX0.RoErIX_MjHPJOKJHJcgdx_gxpMs-Hhu7eKGkv5iuWaw';

// The honeypot path exercises the deployed function's origin, API-key,
// environment, JSON parsing and CORS checks without writing any user data.
const accepted = await fetch(endpoint, {
  method: 'POST',
  headers: { origin, apikey: publicKey, authorization: 'Bearer ' + publicKey, 'content-type': 'application/json' },
  body: JSON.stringify({ type: 'feedback', website: 'automated-smoke-test' })
});
assert.equal(accepted.status, 200, 'valid website origin should reach the intake function');
assert.equal(accepted.headers.get('access-control-allow-origin'), origin);
const acceptedBody = await accepted.json();
assert.equal(acceptedBody.ok, true);

const rejected = await fetch(endpoint, {
  method: 'POST',
  headers: { origin: 'https://example.invalid', apikey: publicKey, authorization: 'Bearer ' + publicKey, 'content-type': 'application/json' },
  body: JSON.stringify({ type: 'feedback', website: 'automated-smoke-test' })
});
assert.equal(rejected.status, 403, 'unapproved origins must be rejected');
console.log('KROVEX site intake edge-function smoke checks passed.');
