import { createClient } from "npm:@supabase/supabase-js@2";

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "pragma": "no-cache",
  "vary": "Origin",
};

function response(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...jsonHeaders,
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
    },
  });
}

function genericAuthFailure(origin: string) {
  return response(
    { error: "نام کاربری یا رمز عبور صحیح نیست." },
    401,
    origin,
  );
}

async function hmacHex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(signature), byte =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

Deno.serve(async (req: Request) => {
  const allowedOrigins = (Deno.env.get("KROVEX_ALLOWED_ORIGINS") || "https://moienvx27-hash.github.io")
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);
  const origin = req.headers.get("origin") || "";

  if (!origin || !allowedOrigins.includes(origin)) {
    return new Response("Forbidden", { status: 403, headers: { "cache-control": "no-store" } });
  }

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        ...jsonHeaders,
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
      },
    });
  }

  if (req.method !== "POST") {
    return response({ error: "Method not allowed." }, 405, origin);
  }

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return response({ error: "Unsupported content type." }, 415, origin);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ||
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !anonKey || !serviceRoleKey || allowedOrigins.length === 0) {
    return response({ error: "سرویس ورود موقتاً در دسترس نیست." }, 503, origin);
  }

  let payload: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 4096) {
      return response({ error: "درخواست بیش از حد بزرگ است." }, 413, origin);
    }
    payload = JSON.parse(raw);
  } catch {
    return response({ error: "درخواست نامعتبر است." }, 400, origin);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return response({ error: "درخواست نامعتبر است." }, 400, origin);
  }

  const body = payload as Record<string, unknown>;
  const username = typeof body.username === "string"
    ? body.username.trim().toLowerCase()
    : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!/^[a-z0-9_]{3,24}$/.test(username) || !password || password.length > 1024) {
    return genericAuthFailure(origin);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Hash identifiers before storing rate-limit keys; never store raw usernames or IPs.
  const hashSecret = Deno.env.get("KROVEX_AUTH_RATE_LIMIT_SECRET") || serviceRoleKey;
  const identifiers = [{ value: "username:" + username, limit: 8 }];
  const forwardedFor = req.headers.get("x-forwarded-for");
  const clientIp = forwardedFor?.split(",")[0]?.trim();
  if (clientIp && clientIp.length <= 128) {
    identifiers.push({ value: "ip:" + clientIp, limit: 20 });
  }

  try {
    for (const identifier of identifiers) {
      const identifierHash = await hmacHex(hashSecret, identifier.value);
      const { data: allowed, error: rateError } = await admin.rpc(
        "consume_krovex_auth_attempt",
        {
          p_identifier_hash: identifierHash,
          p_action: "login",
          p_limit: identifier.limit,
          p_window_seconds: 900,
        },
      );
      // Fail closed: authentication must not proceed if rate limiting is unavailable.
      if (rateError) {
        return response({ error: "سرویس ورود موقتاً در دسترس نیست." }, 503, origin);
      }
      if (allowed !== true) {
        return response({ error: "تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کن." }, 429, origin);
      }
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    let resolvedEmail: string | null = null;
    const lookupId = !profileError && profile?.id
      ? profile.id
      : "00000000-0000-0000-0000-000000000000";
    const { data: userData, error: userError } = await admin.auth.admin
      .getUserById(lookupId);
    if (!profileError && profile?.id && !userError && userData.user?.email) {
      resolvedEmail = userData.user.email;
    }

    // Always perform a password-auth request, including for unknown usernames,
    // and return the same error to avoid exposing username/email mappings.
    const { data, error } = await authClient.auth.signInWithPassword({
      email: resolvedEmail || "unknown-account@krovex.invalid",
      password,
    });

    if (profileError || !profile?.id || !resolvedEmail || error || !data.session) {
      return genericAuthFailure(origin);
    }

    // Return only the session material needed by supabase-js. Never return the
    // resolved email address or profile lookup result.
    return response({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_in: data.session.expires_in,
      expires_at: data.session.expires_at,
      token_type: data.session.token_type,
    }, 200, origin);
  } catch {
    // Do not log request bodies, passwords, usernames, emails, or tokens.
    return response({ error: "سرویس ورود موقتاً در دسترس نیست." }, 503, origin);
  }
});
