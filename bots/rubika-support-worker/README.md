# KROVEX Rubika Support Bot

Cloudflare Worker source for a minimal Rubika support bot.

## Features
- Responds to `/start` and `/help`.
- Forwards incoming text messages to the configured admin.
- Supports admin replies with `/reply CHAT_ID reply text`.
- Labels messages beginning with `پیشنهاد:` or `گزارش مشکل:`.
- Uses no database; the originating chat ID is included in the admin notification.

## Required Cloudflare Worker secrets

Create all three as Worker secrets. Never commit their values to GitHub.

- `RUBIKA_TOKEN`: token issued for the Rubika bot.
- `ADMIN_CHAT_ID`: private chat ID of the admin in Rubika (not a username).
- `WEBHOOK_PATH_SECRET`: a long random secret used in the setup and webhook paths.

## Setup

1. Deploy `worker.js` as a Cloudflare Worker.
2. Add the three secrets above.
3. Open this URL once in a browser, replacing the placeholders:

   `https://YOUR-WORKER.workers.dev/setup/YOUR_WEBHOOK_PATH_SECRET`

4. A successful response should show `"ok": true` and both endpoint types:
   `ReceiveUpdate` and `ReceiveInlineMessage`.
5. Open the bot in Rubika and send `/start`.

The setup URL calls Rubika's `updateBotEndpoints` method to register both webhook event types. The worker receives events at:

`https://YOUR-WORKER.workers.dev/webhook/YOUR_WEBHOOK_PATH_SECRET`

## Admin workflow

When a message arrives, the bot forwards it to `ADMIN_CHAT_ID` and includes the user's chat ID. Reply in the admin conversation:

`/reply CHAT_ID متن پاسخ`

For categorization, users can start a message with `پیشنهاد:` or `گزارش مشکل:`.

## Verification status

This branch contains source code only. It has **not** been deployed to Cloudflare and has **not** been tested against a live Rubika bot. After deployment, verify the setup response and test a user message plus an admin reply before treating the bot as operational.
