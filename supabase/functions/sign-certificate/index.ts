import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://bayrs.eu",
  "https://www.bayrs.eu",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  origin: string,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": origin,
      "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
      "access-control-allow-methods": "POST, OPTIONS",
      "vary": "Origin",
    },
  });
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function canonicalCertificatePayload(cert: {
  id: string;
  recipientName: string;
  issuedAt: string;
  totalQuestions: number;
  difficulty: string;
}): string {
  return [
    "bayrs-cert-v1",
    cert.id.trim(),
    cert.recipientName.trim(),
    cert.issuedAt.trim(),
    String(cert.totalQuestions),
    String(cert.totalQuestions),
    cert.difficulty.trim(),
  ].join("|");
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  const corsOrigin = allowedOrigins.has(origin) ? origin : "https://bayrs.eu";

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": corsOrigin,
        "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
        "access-control-allow-methods": "POST, OPTIONS",
        "vary": "Origin",
      },
    });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, corsOrigin);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const privateKeyJwkRaw = Deno.env.get("CERT_SIGNING_PRIVATE_KEY_JWK");

  if (!supabaseUrl || !supabaseAnonKey || !privateKeyJwkRaw) {
    return jsonResponse(
      { error: "Certificate signing is not configured on the server yet." },
      503,
      corsOrigin,
    );
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonResponse({ error: "Missing authorization token." }, 401, corsOrigin);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) {
    return jsonResponse({ error: "Invalid or expired session." }, 401, corsOrigin);
  }

  const stored = userData.user.user_metadata?.bayrs_certificate as Record<string, unknown> | undefined;
  if (!stored || typeof stored !== "object") {
    return jsonResponse(
      { error: "No earned BAYRS certificate found in your account profile." },
      404,
      corsOrigin,
    );
  }

  const id = typeof stored.id === "string" ? stored.id.trim() : "";
  const recipientName = typeof stored.recipientName === "string" ? stored.recipientName.trim() : "";
  const issuedAt = typeof stored.issuedAt === "string" ? stored.issuedAt.trim() : "";
  const score = stored.score;
  const totalQuestions = stored.totalQuestions;
  const difficulty = stored.difficulty;
  const nameLocked = stored.nameLocked;

  const validTierCombo =
    (totalQuestions === 25 && difficulty === "easy" && score === 25) ||
    (totalQuestions === 50 && difficulty === "medium" && score === 50) ||
    (totalQuestions === 100 && difficulty === "hard" && score === 100);

  if (
    !/^BAYRS-\d{4}-[A-Z0-9]{4}$/.test(id) ||
    recipientName.length < 1 ||
    recipientName.length > 60 ||
    hasControlChars(recipientName) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(issuedAt) ||
    !validTierCombo ||
    nameLocked !== true
  ) {
    return jsonResponse(
      { error: "Stored certificate record is incomplete or name is not locked yet." },
      400,
      corsOrigin,
    );
  }

  try {
    const jwk = JSON.parse(privateKeyJwkRaw) as JsonWebKey;
    const privateKey = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"],
    );
    const payload = canonicalCertificatePayload({
      id,
      recipientName,
      issuedAt,
      totalQuestions,
      difficulty,
    });
    const signatureBuffer = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      new TextEncoder().encode(payload),
    );
    const signature = toBase64Url(new Uint8Array(signatureBuffer));
    return jsonResponse({ signature }, 200, corsOrigin);
  } catch {
    return jsonResponse({ error: "Certificate signing failed." }, 500, corsOrigin);
  }
});
