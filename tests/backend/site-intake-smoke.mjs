import assert from 'node:assert/strict';

const endpoint = 'https://idptmiyntxcleikqtswp.supabase.co/functions/v1/krovex-site-intake';
const origin = 'https://moienvx27-hash.github.io';
const publicKey = 'sb_publishable_rJavpeh3GhCHeCSIkeJDVg_swXynLhd';

// Use the same publishable key as the public website. The honeypot path exercises origin, API-key,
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
