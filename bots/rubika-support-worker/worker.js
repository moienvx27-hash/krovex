/**
 * KROVEX Support Bot — Cloudflare Worker
 *
 * Secrets required in Cloudflare:
 *   RUBIKA_TOKEN        Bot token from Rubika
 *   ADMIN_CHAT_ID       Your Rubika private chat/user ID
 *   WEBHOOK_PATH_SECRET Random long secret used in the webhook URL
 *
 * Webhook URL:
 *   https://<worker>.<account>.workers.dev/webhook/<WEBHOOK_PATH_SECRET>
 *
 * Admin reply format:
 *   /reply USER_CHAT_ID Your answer here
 *
 * This draft intentionally uses no database. The user chat ID is included
 * in every forwarded admin message, so replies can be routed explicitly.
 */

const API_BASE = "https://botapi.rubika.ir/v3";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response("KROVEX Support Bot is running.", { status: 200 });
    }

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (!env.RUBIKA_TOKEN || !env.WEBHOOK_PATH_SECRET) {
      return new Response("Worker secrets are not configured.", { status: 503 });
    }

    if (url.pathname !== `/webhook/${env.WEBHOOK_PATH_SECRET}`) {
      return new Response("Not Found", { status: 404 });
    }

    let update;
    try {
      update = await request.json();
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }

    const message = update?.message ?? update?.data?.message ?? update;
    const text = String(message?.text ?? message?.message ?? "").trim();
    const senderId = String(
      message?.sender_id ??
      message?.from_id ??
      message?.author_id ??
      update?.sender_id ??
      ""
    ).trim();
    const chatId = String(
      message?.chat_id ??
      message?.chat?.chat_id ??
      message?.chat?.id ??
      senderId
    ).trim();

    if (!text || !chatId) {
      return new Response("OK", { status: 200 });
    }

    const isAdmin =
      Boolean(env.ADMIN_CHAT_ID) &&
      (senderId === String(env.ADMIN_CHAT_ID) ||
       chatId === String(env.ADMIN_CHAT_ID));

    // Only the configured admin can send replies through the bot.
    if (isAdmin && text.toLowerCase().startsWith("/reply")) {
      const match = text.match(/^\/reply\s+(\S+)\s+([\s\S]+)$/i);
      if (!match) {
        await sendMessage(env, chatId, "قالب پاسخ:\n/reply شناسه_کاربر متن پاسخ");
        return new Response("OK", { status: 200 });
      }

      const [, targetChatId, replyText] = match;
      await sendMessage(env, targetChatId, replyText.trim());
      await sendMessage(env, chatId, "پاسخ برای کاربر ارسال شد.");
      return new Response("OK", { status: 200 });
    }

    if (text === "/id") {
      await sendMessage(env, chatId, `شناسه گفت‌وگوی شما:\n${chatId}`);
      return new Response("OK", { status: 200 });
    }

    if (text === "/start" || text === "/help") {
      await sendMessage(
        env,
        chatId,
        "به پشتیبانی KROVEX خوش آمدید. پیام خود را بنویسید تا برای مدیر ارسال شود."
      );
      return new Response("OK", { status: 200 });
    }

    if (!env.ADMIN_CHAT_ID) {
      await sendMessage(env, chatId, "ربات هنوز در حال راه‌اندازی است. لطفاً بعداً دوباره پیام دهید.");
      return new Response("OK", { status: 200 });
    }

    const senderName = String(
      message?.sender?.name ??
      message?.author?.name ??
      message?.sender_name ??
      "کاربر روبیکا"
    );

    const adminNotice =
      "پیام جدید پشتیبانی KROVEX\n" +
      "نام: " + senderName + "\n" +
      "شناسه کاربر: " + chatId + "\n\n" +
      text + "\n\n" +
      "برای پاسخ:\n/reply " + chatId + " متن پاسخ";

    await sendMessage(env, env.ADMIN_CHAT_ID, adminNotice);
    await sendMessage(env, chatId, "پیام شما برای پشتیبانی ارسال شد.");
    return new Response("OK", { status: 200 });
  },
};

async function sendMessage(env, chatId, text) {
  const response = await fetch(`${API_BASE}/${env.RUBIKA_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: String(chatId), text: String(text) }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Rubika API error: ${response.status} ${body}`);
  }

  return response.json().catch(() => ({}));
}
