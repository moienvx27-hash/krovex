# KROVEX free Gmail notification bridge

This Google Apps Script sends website waitlist and feedback notifications to
`krovex.official@gmail.com` using the Google account that deploys the script.
No custom domain or paid email provider is required.

## Important status

This is the Google-side receiver only. It does not become active until the
owner completes the Google authorization/deployment steps and the Supabase
Edge Function is configured with the resulting Web App URL and the same
random shared secret. Do not publish or merge a claim that email is active
until an end-to-end test message arrives.

## 1. Create the Google Apps Script

1. Sign in to the Google account that will send KROVEX notifications.
2. Open https://script.google.com/ and create a new standalone project.
3. Copy the complete contents of `google-apps-script/KROVEXEmailBridge.gs`
   into the editor and save.
4. Open **Project Settings** → **Script Properties** → **Add script property**.
5. Add `KROVEX_WEBHOOK_SECRET` as the property name and a long random value
   (at least 32 random characters) as its value. Do not send this value in chat,
   email, GitHub, or a screenshot. Keep it private.
6. Choose **Deploy** → **New deployment** → gear icon → **Web app**.
7. Set **Execute as** to **Me**. Set **Who has access** to **Anyone**.
   The shared secret in the POST body is what authorizes requests.
8. Deploy and complete Google's own authorization prompts. Copy the Web App URL
   ending in `/exec`. Do not share the secret.

If the Google account does not allow public Web App deployment, stop; do not
weaken account security or use another person's account without permission.

## 2. Configure Supabase securely

In the Supabase project for KROVEX, open **Edge Functions** → **Secrets** and
add these two secrets:

- `KROVEX_EMAIL_WEBHOOK_URL`: the Web App URL ending in `/exec`.
- `KROVEX_EMAIL_WEBHOOK_SECRET`: exactly the same random value stored in
  Apps Script Script Properties.

Never put either value in website JavaScript, HTML, or a public GitHub file.
The deployed Edge Function must send the notification only after
`submit_krovex_site_request` confirms the request was stored successfully.
Email failure must not undo the database insert or tell the visitor that the
saved request was lost.

## 3. Verification before enabling

1. Submit one clearly labelled test waitlist entry and one test feedback message.
2. Confirm both records are stored in Supabase.
3. Confirm both notification emails arrive at `krovex.official@gmail.com`.
4. Check that the event ID prevents duplicate email on a repeated delivery.
5. Only then mark the integration active.

## Privacy and limits

- Google Apps Script sends mail as the Google account that authorizes it.
- Google account daily sending quotas apply; they can change and are not a
  guaranteed delivery SLA.
- The email contains the submitted form fields. Keep access to the receiving
  inbox limited to the people authorized to handle KROVEX website submissions.
- This bridge does not send confirmation emails to visitors.
