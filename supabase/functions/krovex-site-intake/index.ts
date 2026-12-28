import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "pragma": "no-cache",
  "vary": "Origin",
};

function reply(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...HEADERS,
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
    },
  });
}

async function hmacHex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, "0")).join("");
}

async function notifyOwner(payload: Record<string, unknown>) {
  const url = Deno.env.get("KROVEX_EMAIL_WEBHOOK_URL");
  const secret = Deno.env.get("KROVEX_EMAIL_WEBHOOK_SECRET");
  if (!url && !secret) return;
  if (!url || !secret || !url.startsWith("https://script.google.com/macros/s/") || !url.endsWith("/exec")) {
    console.error("KROVEX email notification is not configured correctly.");
    return;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...payload, secret }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error("KROVEX email bridge returned HTTP", response.status);
      return;
    }
    const result = await response.json().catch(() => null);
    if (!result?.ok) console.error("KROVEX email bridge did not confirm delivery.");
  } catch {
    console.error("KROVEX email notification request failed.");
  }
}

Deno.serve(async (req: Request) => {
  const allowedOrigins = (Deno.env.get("KROVEX_ALLOWED_ORIGINS") || "https://moienvx27-hash.github.io")
    .split(",").map(v => v.trim()).filter(Boolean);
  const origin = req.headers.get("origin") || "";

  if (!origin || !allowedOrigins.includes(origin)) {
    return new Response("Forbidden", { status: 403, headers: { "cache-control": "no-store" } });
  }

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        ...HEADERS,
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
      },
    });
  }
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return reply({ error: "درخواست نامعتبر است." }, 415, origin);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const publishableKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey || (!anonKey && !publishableKey)) {
    return reply({ error: "سرویس موقتاً در دسترس نیست." }, 503, origin);
  }

  const suppliedKey = req.headers.get("apikey") || "";
  const expectedPublicKey = publishableKey || anonKey || "";
  if (!suppliedKey || suppliedKey !== expectedPublicKey) {
    return reply({ error: "درخواست مجاز نیست." }, 401, origin);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: "درخواست بیش از حد بزرگ است." }, 413, origin);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid");
    body = parsed as Record<string, unknown>;
  } catch {
    return reply({ error: "درخواست نامعتبر است." }, 400, origin);
  }

  if (typeof body.website === "string" && body.website.trim() !== "") {
    return reply({ ok: true, message: "درخواست دریافت شد." }, 200, origin);
  }

  const type = body.type === "waitlist" ? "waitlist" : body.type === "feedback" ? "feedback" : "";
  if (!type) return reply({ error: "نوع درخواست نامعتبر است." }, 400, origin);

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const category = typeof body.category === "string" ? body.category : "other";
  const consent = body.consent === true;

  if (email.length > 254 || name.length > 80 || message.length > 3000) {
    return reply({ error: "طول یکی از فیلدها بیش از حد مجاز است." }, 400, origin);
  }

  const forwarded = req.headers.get("cf-connecting-ip")
    || req.headers.get("x-real-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
  const ipHash = await hmacHex(serviceRoleKey, forwarded);

  try {
    const response = await fetch(new URL("/rest/v1/rpc/submit_krovex_site_request", supabaseUrl), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: serviceRoleKey,
        authorization: "Bearer " + serviceRoleKey,
      },
      body: JSON.stringify({
        p_type: type,
        p_email: email,
        p_consent: consent,
        p_category: category,
        p_name: name,
        p_message: message,
        p_ip_hash: ipHash,
      }),
    });

    if (!response.ok) return reply({ error: "ذخیره درخواست موقتاً ممکن نیست. کمی بعد دوباره تلاش کنید." }, 503, origin);

    const result = await response.json();
    if (!result?.ok && result?.code === "rate_limited") {
      return reply({ error: "تعداد درخواست‌ها زیاد است. ۱۵ دقیقه دیگر دوباره تلاش کنید." }, 429, origin);
    }
    if (!result?.ok) return reply({ error: "اطلاعات واردشده معتبر نیست." }, 400, origin);

    // Database persistence is authoritative. The event ID comes from the
    // persisted row, so repeated delivery of that same row has a stable ID.
    // Email delivery is best-effort and never reverses a successful insert.
    if (typeof result.event_id === "string" && /^[0-9a-f-]{36}$/i.test(result.event_id)) {
      // Keep the visitor response fast; email is a best-effort background task.
      EdgeRuntime.waitUntil(notifyOwner({
        eventId: result.event_id,
        type,
        email,
        name,
        message,
        category,
        submittedAt: new Date().toISOString(),
      }));
    } else {
      console.error("KROVEX email notification skipped: persisted event ID missing.");
    }

    const messageText = type === "waitlist"
      ? "ایمیل شما برای اطلاع‌رسانی زمان انتشار ثبت شد."
      : "پیام شما با موفقیت ثبت شد.";
    return reply({ ok: true, message: messageText }, 200, origin);
  } catch {
    return reply({ error: "ارتباط با سرویس برقرار نشد. دوباره تلاش کنید." }, 503, origin);
  }
});
