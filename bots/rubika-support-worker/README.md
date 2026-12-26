# KROVEX Rubika Support Bot (Draft)

This is a draft Cloudflare Worker for a simple Rubika support bot.

## What it does
- Replies to /start and /help.
- Forwards a user's message to the configured admin.
- Lets the admin reply with: `/reply USER_CHAT_ID reply text`.
- Does not use a database.

## Cloudflare secrets
Create these as Worker secrets (never put their values in GitHub):
- `RUBIKA_TOKEN`: the bot token.
- `ADMIN_CHAT_ID`: the admin's Rubika private chat ID.
- `WEBHOOK_PATH_SECRET`: a long random secret for the webhook path.

## Webhook path
Configure the Rubika bot webhook to:

`https://YOUR-WORKER.workers.dev/webhook/YOUR_WEBHOOK_PATH_SECRET`

Replace both placeholders with the actual Worker hostname and the secret value.

## Important status
This branch contains source code only. It has not been deployed to Cloudflare, connected to a Rubika bot, or tested against a live Rubika account. The exact incoming update fields and webhook registration method must be verified with a controlled test before production use.
