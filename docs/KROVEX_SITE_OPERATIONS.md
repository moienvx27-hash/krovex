# KROVEX Official Website — Operations

## Public site
- GitHub Pages project URL: https://moienvx27-hash.github.io/krovex/
- Main website is the introduction site; the experimental messenger interface is preserved separately at /messenger/ and is not linked as the public product.

## Private request inbox
- Admin UI: https://moienvx27-hash.github.io/krovex/admin.html
- Feedback and waitlist data are stored in the private schema tables:
  - private.krovex_site_waitlist
  - private.krovex_site_feedback
- Public visitors cannot read these tables. Public submissions pass through the krovex-site-intake Edge Function, which checks the allowed origin, public API key, payload limits, honeypot and per-IP HMAC rate limit.
- Admin list/update RPCs require an authenticated Supabase user who has the site_admin operator key.

### Grant site admin to the project owner's existing Supabase Auth account
Run this in the Supabase SQL editor after replacing the placeholder with the email address of the owner's existing Supabase Auth account:

```sql
insert into public.official_operators (user_id, operator_key, display_label)
select id, 'site_admin', 'KROVEX Site Admin'
from auth.users
where lower(email) = lower('OWNER_AUTH_EMAIL_HERE')
on conflict (user_id) do update
set operator_key = excluded.operator_key,
    display_label = excluded.display_label;
```

Then sign in at /admin.html with that account's Supabase Auth email and password. If the account has no password, configure a secure password through Supabase Auth first. Do not publish this SQL with a real email address.

## Launch email delivery
The waitlist stores consented email addresses, but automated outbound launch email is not active yet. Configure a verified sender and a transactional email provider (for example Resend) and store its API key only as a Supabase Edge Function secret. Never place provider credentials in GitHub Pages, HTML, or JavaScript. Then implement and test the authenticated launch-notification worker before sending messages.

## Custom domain
The repository is currently configured for GitHub Pages. A custom domain cannot be attached until the owner supplies a domain they control and DNS access is available. Do not guess a domain or purchase one without a separate budget approval.

## Giveaways / Premium
Public results are read from public.krovex_campaign_results, where only rows with published=true are visible. Do not run a giveaway until the rules, eligibility, dates, prize details and legal review are published. Never collect payment or sensitive personal data through the website for a giveaway.
