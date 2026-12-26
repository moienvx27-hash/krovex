/**
 * KROVEX Rubika Support Bot — Cloudflare Worker
 *
 * Cloudflare Worker secrets:
 *   RUBIKA_TOKEN
 *   ADMIN_CHAT_ID
 *   WEBHOOK_PATH_SECRET
 *
 * One-time setup URL:
 *   GET https://YOUR-WORKER.workers.dev/setup/WEBHOOK_PATH_SECRET
 *
 * Rubika sends ReceiveUpdate and ReceiveInlineMessage to:
 *   https://YOUR-WORKER.workers.dev/webhook/WEBHOOK_PATH_SECRET
 *
 * Admin reply:
 *   /reply CHAT_ID Your reply text
 *
 * No database is used. Every forwarded message contains the originating
 * chat_id, which the admin uses in /reply.
 */

const API_BASE = "https://botapi.rubika.ir/v3";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const hookPath = `/webhook/${env.WEBHOOK_PATH_SECRET || ""}`;
    const setupPath = `/setup/${env.WEBHOOK_PATH_SECRET || ""}`;

    if (request.method === "GET" && url.pathname === "/") {
      return new Response("KROVEX Support Bot is ready for setup.", { status: 200 });
    }

    if (!env.RUBIKA_TOKEN || !env.ADMIN_CHAT_ID || !env.WEBHOOK_PATH_SECRET) {
      return new Response("Missing Worker secrets.", { status: 503 });
    }

    // Register both official Rubika webhook event types.
    if (request.method === "GET" && url.pathname === setupPath) {
      const webhookUrl = `${url.origin}${hookPath}`;
      const results = [];

      for (const type of ["ReceiveUpdate", "ReceiveInlineMessage"]) {
        const result = await rubikaRequest(env, "updateBotEndpoints", {
          url: webhookUrl,
          type,
        });
        results.push({ type, status: result.status || "UNKNOWN" });
        if (result.status !== "OK") {
          return json({ ok: false, failedType: type, rubika: result }, 502);
        }
      }

      return json({ ok: true, webhookUrl, registered: results });
    }

    if (request.method !== "POST" || url.pathname !== hookPath) {
      return new Response("Not Found", { status: 404 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }

    // Official ReceiveUpdate payload:
    // { update: { type, chat_id, new_message: { text, sender_id, ... } } }
    const update = body?.update;
    const message = update?.new_message || update?.updated_message;
    const chatId = String(update?.chat_id || "").trim();
    const text = String(message?.text || "").trim();
    const senderId = String(message?.sender_id || "").trim();

    if (!update || !chatId || !message || !text) {
      return new Response("OK", { status: 200 });
    }

    // In a private admin conversation, Rubika's chat_id is the admin chat.
    const isAdmin = chatId === String(env.ADMIN_CHAT_ID);

    if (isAdmin && text.toLowerCase().startsWith("/reply")) {
      const match = text.match(/^\/reply\s+(\S+)\s+([\s\S]+)$/i);
      if (!match) {
        await sendMessage(env, chatId, "قالب پاسخ:\n/reply شناسه_چت کاربر متن پاسخ");
        return new Response("OK", { status: 200 });
      }

      const [, targetChatId, replyText] = match;
      await sendMessage(env, targetChatId, replyText.trim());
      await sendMessage(env, chatId, "پاسخ ارسال شد.");
      return new Response("OK", { status: 200 });
    }

    if (text === "/id") {
      await sendMessage(env, chatId, `شناسه این گفت‌وگو:\n${chatId}`);
      return new Response("OK", { status: 200 });
    }

    if (text === "/start" || text === "/help") {
      await sendMessage(
        env,
        chatId,
        "به پشتیبانی KROVEX خوش آمدید.\n\nپیام خود را ارسال کنید. برای مشخص‌کردن نوع پیام، ابتدای آن بنویسید:\n«پیشنهاد:» یا «گزارش مشکل:»"
      );
      return new Response("OK", { status: 200 });
    }

    const category = text.startsWith("پیشنهاد:")
      ? "پیشنهاد"
      : text.startsWith("گزارش مشکل:")
        ? "گزارش مشکل"
        : "پیام پشتیبانی";

    const adminNotice =
      "پیام جدید پشتیبانی KROVEX\n" +
      "نوع: " + category + "\n" +
      "شناسه چت کاربر: " + chatId + "\n" +
      "شناسه فرستنده: " + (senderId || "نامشخص") + "\n\n" +
      text + "\n\n" +
      "برای پاسخ به همین کاربر:\n/reply " + chatId + " متن پاسخ";

    // Forward first. Only acknowledge the user if admin delivery succeeded.
    await sendMessage(env, env.ADMIN_CHAT_ID, adminNotice);
    await sendMessage(env, chatId, "پیام شما به پشتیبانی KROVEX ارسال شد.");
    return new Response("OK", { status: 200 });
  },
};

async function rubikaRequest(env, method, payload) {
  const response = await fetch(`${API_BASE}/${env.RUBIKA_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.status !== "OK") {
    throw new Error(`Rubika ${method} failed: HTTP ${response.status}; status=${result.status || "unknown"}`);
  }
  return result;
}

async function sendMessage(env, chatId, text) {
  return rubikaRequest(env, "sendMessage", {
    chat_id: String(chatId),
    text: String(text),
  });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
