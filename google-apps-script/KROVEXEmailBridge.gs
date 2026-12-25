/**
 * KROVEX website email notifications.
 *
 * Deploy as a Google Apps Script Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * Set Script Property KROVEX_WEBHOOK_SECRET to a long random secret.
 * The secret is sent in the POST body by the Supabase Edge Function.
 */
const DESTINATION = "krovex.official@gmail.com";
const MAX_EMAIL = 254;
const MAX_NAME = 80;
const MAX_MESSAGE = 3000;

function json_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function escapeHtml_(value) {
  return value.replace(/[&<>"']/g, function (ch) {
    return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
  });
}

function doPost(e) {
  try {
    const props = PropertiesService.getScriptProperties();
    const expected = props.getProperty("KROVEX_WEBHOOK_SECRET");
    if (!expected || !e || !e.postData || !e.postData.contents) {
      return json_({ ok: false, error: "not_configured" });
    }

    const data = JSON.parse(e.postData.contents);
    if (!data || data.secret !== expected) {
      return json_({ ok: false, error: "unauthorized" });
    }

    const type = data.type === "waitlist" || data.type === "feedback" ? data.type : "";
    const eventId = clean_(data.eventId, 80);
    const email = clean_(data.email, MAX_EMAIL);
    const name = clean_(data.name, MAX_NAME);
    const message = clean_(data.message, MAX_MESSAGE);
    const category = clean_(data.category, 60);

    if (!type || !/^[a-zA-Z0-9-]{12,80}$/.test(eventId)) {
      return json_({ ok: false, error: "invalid_request" });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json_({ ok: false, error: "invalid_email" });
    }
    if (type === "waitlist" && !email) {
      return json_({ ok: false, error: "missing_email" });
    }
    if (type === "feedback" && !message) {
      return json_({ ok: false, error: "missing_message" });
    }

    const cache = CacheService.getScriptCache();
    const cacheKey = "sent_" + eventId;
    if (cache.get(cacheKey)) {
      return json_({ ok: true, duplicate: true });
    }

    const subject = type === "waitlist"
      ? "ثبت‌نام جدید در فهرست انتظار KROVEX"
      : "پیشنهاد یا پیام جدید در وب‌سایت KROVEX";

    const rows = [
      "نوع درخواست: " + (type === "waitlist" ? "ثبت‌نام اطلاع‌رسانی" : "پیشنهاد / بازخورد"),
      "ایمیل: " + (email || "ثبت نشده"),
      "نام: " + (name || "ثبت نشده"),
      "دسته‌بندی: " + (category || "سایر"),
      "",
      "متن پیام:",
      message || "—",
      "",
      "شناسه رویداد: " + eventId
    ];
    const body = rows.join("\n");
    const html = "<div dir=\"rtl\" style=\"font-family:Arial,sans-serif;line-height:1.9\">" +
      rows.map(function (line) { return "<div>" + escapeHtml_(line) + "</div>"; }).join("") +
      "</div>";

    if (MailApp.getRemainingDailyQuota() < 1) {
      return json_({ ok: false, error: "daily_quota_exhausted" });
    }

    MailApp.sendEmail({
      to: DESTINATION,
      subject: subject,
      body: body,
      htmlBody: html,
      name: "KROVEX Website"
    });

    // Cache only after MailApp accepts the message, preventing duplicate retries.
    cache.put(cacheKey, "1", 21600);
    return json_({ ok: true });
  } catch (err) {
    // Do not return or log user-submitted content or secret values.
    return json_({ ok: false, error: "internal_error" });
  }
}
