import { createClient, type AuthUser } from "npm:@supabase/supabase-js@2";

type OAuthProvider = "github" | "google";
type ProviderToken = { provider: OAuthProvider; providerToken: string };

const allowedOrigins = new Set([
  "https://bayrs.eu",
  "https://www.bayrs.eu",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function isOAuthProvider(value: unknown): value is OAuthProvider {
  return value === "github" || value === "google";
}

function isProviderToken(value: unknown): value is ProviderToken {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return isOAuthProvider(record.provider) &&
    typeof record.providerToken === "string" &&
    record.providerToken.length > 0 &&
    record.providerToken.length <= 4096;
}

function isProviderTokenList(value: unknown): value is ProviderToken[] {
  return Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 2 &&
    value.every(isProviderToken) &&
    new Set(value.map((item) => item.provider)).size === value.length;
}

function jsonResponse(
  body: Record<string, string>,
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

async function safeFetch(url: string, init?: RequestInit): Promise<Response | null> {
  try {
    return await fetch(url, init);
  } catch {
    return null;
  }
}

async function verifyProviderIdentity(
  provider: OAuthProvider,
  providerToken: string,
  expectedProviderId: string,
): Promise<{ error: string; status: number } | null> {
  const providerName = provider === "github" ? "GitHub" : "Google";
  const identityUrl = provider === "github"
    ? "https://api.github.com/user"
    : "https://openidconnect.googleapis.com/v1/userinfo";
  const identityResponse = await safeFetch(identityUrl, {
    headers: {
      authorization: `Bearer ${providerToken}`,
      ...(provider === "github"
        ? { accept: "application/vnd.github+json", "x-github-api-version": "2026-03-10" }
        : {}),
    },
  });
  if (!identityResponse) {
    return { error: `${providerName} could not be reached. No provider authorization was revoked and the BAYRS account was not deleted.`, status: 503 };
  }
  if (!identityResponse.ok) {
    return { error: `The ${providerName} session expired. No provider authorization was revoked and the BAYRS account was not deleted.`, status: 401 };
  }

  let actualProviderId: string | null = null;
  try {
    const identityResponseBody: unknown = await identityResponse.json();
    if (provider === "github" && typeof identityResponseBody === "object" && identityResponseBody !== null && "id" in identityResponseBody && typeof identityResponseBody.id === "number") {
      actualProviderId = String(identityResponseBody.id);
    }
    if (provider === "google" && typeof identityResponseBody === "object" && identityResponseBody !== null && "sub" in identityResponseBody && typeof identityResponseBody.sub === "string") {
      actualProviderId = identityResponseBody.sub;
    }
  } catch {
    return { error: `${providerName} returned an invalid identity response. No provider authorization was revoked and the BAYRS account was not deleted.`, status: 502 };
  }
  if (!actualProviderId || expectedProviderId !== actualProviderId) {
    return { error: `The ${providerName} session does not match this BAYRS account. No provider authorization was revoked and the BAYRS account was not deleted.`, status: 403 };
  }
  return null;
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  if (!allowedOrigins.has(origin)) {
    return new Response(null, { status: 403 });
  }

  if (request.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
        "access-control-allow-methods": "POST, OPTIONS",
        "vary": "Origin",
      },
    });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, origin);
  }

  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return jsonResponse({ error: "Authentication is required." }, 401, origin);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request body." }, 400, origin);
  }

  const submittedProviderTokens = typeof body === "object" && body !== null && "providerTokens" in body
    ? body.providerTokens
    : null;
  if (!isProviderTokenList(submittedProviderTokens)) {
    return jsonResponse({ error: "A valid session token for each linked Google or GitHub provider is required." }, 400, origin);
  }
  const providerTokens = submittedProviderTokens;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Account deletion is not configured on the server." }, 503, origin);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  let user: AuthUser;
  try {
    const { data, error: userError } = await admin.auth.getUser(accessToken);
    if (userError || !data.user) {
      return jsonResponse({ error: "Your session is invalid or expired. Sign in again and retry." }, 401, origin);
    }
    user = data.user;
  } catch {
    return jsonResponse({ error: "The session could not be verified. Try again shortly." }, 503, origin);
  }
  const identities = user.identities ?? [];
  const unsupportedProviders = identities.filter(
    (item) => item.provider !== "email" &&
      item.provider !== "phone" &&
      item.provider !== "github" &&
      item.provider !== "google",
  );
  if (unsupportedProviders.length > 0) {
    return jsonResponse({ error: "This BAYRS account has a linked provider that this deletion function cannot revoke. No account was deleted." }, 409, origin);
  }
  const linkedOAuthIdentities = identities.filter(
    (item) => item.provider === "github" || item.provider === "google",
  );
  const linkedProviders = new Set(linkedOAuthIdentities.map((item) => item.provider));
  if (linkedOAuthIdentities.length !== linkedProviders.size) {
    return jsonResponse({ error: "Multiple identities from the same provider are linked. The account was not deleted because each grant cannot yet be distinguished safely." }, 409, origin);
  }
  if (
    linkedProviders.size !== providerTokens.length ||
    providerTokens.some((item) => !linkedProviders.has(item.provider))
  ) {
    return jsonResponse({ error: "A session token for every linked Google or GitHub identity is required. No account was deleted." }, 400, origin);
  }

  const githubClientId = Deno.env.get("GITHUB_OAUTH_CLIENT_ID");
  const githubClientSecret = Deno.env.get("GITHUB_OAUTH_CLIENT_SECRET");
  if (
    providerTokens.some((item) => item.provider === "github") &&
    (!githubClientId || !githubClientSecret)
  ) {
    return jsonResponse({ error: "GitHub authorization removal is not configured on the server. No provider authorization was revoked and the BAYRS account was not deleted." }, 503, origin);
  }

  for (const { provider, providerToken } of providerTokens) {
    const identity = identities.find((item) => item.provider === provider);
    if (!identity) {
      return jsonResponse({ error: "The supplied provider is not linked to this BAYRS account. No account was deleted." }, 403, origin);
    }
    const verificationError = await verifyProviderIdentity(provider, providerToken, identity.id);
    if (verificationError) {
      return jsonResponse({ error: verificationError.error }, verificationError.status, origin);
    }
  }

  for (const { provider, providerToken } of providerTokens) {
    if (provider === "github") {
      if (!githubClientId || !githubClientSecret) {
        return jsonResponse({ error: "GitHub authorization removal is not configured on the server." }, 503, origin);
      }
      const githubCredentials = btoa(`${githubClientId}:${githubClientSecret}`);
      const revokeResponse = await safeFetch(
        `https://api.github.com/applications/${encodeURIComponent(githubClientId)}/grant`,
        {
          method: "DELETE",
          headers: {
            authorization: `Basic ${githubCredentials}`,
            accept: "application/vnd.github+json",
            "content-type": "application/json",
            "x-github-api-version": "2026-03-10",
          },
          body: JSON.stringify({ access_token: providerToken }),
        },
      );
      if (!revokeResponse) {
        return jsonResponse({ error: "GitHub could not be reached to revoke access. The BAYRS account was not deleted; another provider's BAYRS authorization may already have been revoked." }, 503, origin);
      }
      if (revokeResponse.status !== 204) {
        return jsonResponse({ error: "GitHub access could not be revoked. The BAYRS account was not deleted; another provider's BAYRS authorization may already have been revoked." }, 502, origin);
      }
    } else {
      const revokeResponse = await safeFetch("https://oauth2.googleapis.com/revoke", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token: providerToken }),
      });
      if (!revokeResponse) {
        return jsonResponse({ error: "Google could not be reached to revoke access. The BAYRS account was not deleted; another provider's BAYRS authorization may already have been revoked." }, 503, origin);
      }
      if (!revokeResponse.ok) {
        return jsonResponse({ error: "Google access could not be revoked. The BAYRS account was not deleted; another provider's BAYRS authorization may already have been revoked." }, 502, origin);
      }
    }
  }

  try {
    const { error: signOutError } = await admin.auth.admin.signOut(accessToken, "global");
    if (signOutError) {
      return jsonResponse({ error: "All provider authorizations were revoked, but the BAYRS sessions could not be invalidated. The account was not deleted; sign in with the linked providers again and retry." }, 500, origin);
    }
  } catch {
    return jsonResponse({ error: "All provider authorizations were revoked, but the BAYRS sessions could not be invalidated. The account was not deleted; sign in with the linked providers again and retry." }, 500, origin);
  }

  try {
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      return jsonResponse({ error: "All provider authorizations were revoked, but the BAYRS account could not be deleted. Sign in with the linked providers again and retry the deletion." }, 500, origin);
    }
  } catch {
    return jsonResponse({ error: "All provider authorizations were revoked, but the BAYRS account could not be deleted. Sign in with the linked providers again and retry the deletion." }, 500, origin);
  }

  return jsonResponse({ message: "BAYRS account and all linked provider authorizations deleted." }, 200, origin);
});
