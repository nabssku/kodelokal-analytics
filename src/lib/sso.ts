import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

export type KodeLokalAppProfile = Record<string, never>;
export type KodeLokalAppRole = "admin" | "member";
export type KodeLokalGlobalRole = "admin" | "user";

export interface KodeLokalUserClaims {
  sub: string;
  name: string;
  email: string;
  email_verified: boolean;
  picture?: string;
  global_role: KodeLokalGlobalRole;
  app_role: KodeLokalAppRole;
  app_profile: KodeLokalAppProfile;
}

export interface SsoConfig {
  issuer: string;
  discoveryUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  postLogoutRedirectUri: string;
  scopes: string;
}

export interface OidcMetadata {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint: string;
  jwks_uri: string;
  end_session_endpoint: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
  refresh_token?: string;
  id_token?: string;
  scope?: string;
}

export interface RawUserInfoResponse {
  sub?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  email_verified?: boolean | string;
  picture?: string;
  global_role?: string;
  app_role?: string;
  app_profile?: Record<string, unknown>;
}

const DEFAULT_ISSUER = "https://auth.kodelokal.store/api/auth";
const DEFAULT_DISCOVERY_URL =
  "https://auth.kodelokal.store/.well-known/openid-configuration";
const DEFAULT_CLIENT_ID = "";
const DEFAULT_REDIRECT_URI = "http://localhost:3000/api/auth/callback/kodelokal";
const DEFAULT_POST_LOGOUT_REDIRECT_URI = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const SSO_CALLBACK_PATH = "/api/auth/callback/kodelokal";
export const SSO_REQUIRED_SCOPES = "openid profile email offline_access";

export function getSsoConfig(): SsoConfig {
  return {
    issuer: (process.env.SSO_ISSUER || DEFAULT_ISSUER).replace(/\/+$/, ""),
    discoveryUrl: process.env.SSO_DISCOVERY_URL || DEFAULT_DISCOVERY_URL,
    clientId: process.env.SSO_CLIENT_ID || DEFAULT_CLIENT_ID,
    clientSecret: process.env.SSO_CLIENT_SECRET || "",
    redirectUri: process.env.SSO_REDIRECT_URI || DEFAULT_REDIRECT_URI,
    postLogoutRedirectUri: (
      process.env.SSO_POST_LOGOUT_REDIRECT_URI ||
      DEFAULT_POST_LOGOUT_REDIRECT_URI
    ).trim(),
    scopes: SSO_REQUIRED_SCOPES,
  };
}

/**
 * Menentukan redirect_uri yang dipakai pada authorize & token exchange:
 * - Jika `SSO_REDIRECT_URI` diset di environment, gunakan nilainya.
 * - Jika tidak diset dan request berasal dari domain produksi terdaftar,
 *   otomatis gunakan `$NEXT_PUBLIC_SITE_URL/api/auth/callback/kodelokal`.
 * - Default fallback lokal: `http://localhost:3000/api/auth/callback/kodelokal`.
 */
export function resolveRedirectUri(requestOrigin?: string): string {
  if (process.env.SSO_REDIRECT_URI?.trim()) {
    return process.env.SSO_REDIRECT_URI.trim();
  }
  if (requestOrigin && requestOrigin === process.env.NEXT_PUBLIC_SITE_URL) {
    return `${requestOrigin}${SSO_CALLBACK_PATH}`;
  }
  return DEFAULT_REDIRECT_URI;
}

function getFallbackOidcMetadata(issuer: string): OidcMetadata {
  const base = issuer.replace(/\/+$/, "");
  return {
    issuer: base,
    authorization_endpoint: `${base}/oauth2/authorize`,
    token_endpoint: `${base}/oauth2/token`,
    userinfo_endpoint: `${base}/oauth2/userinfo`,
    jwks_uri: `${base}/jwks`,
    end_session_endpoint: `${base}/oauth2/end-session`,
  };
}

const DISCOVERY_TTL_MS = 10 * 60 * 1000;
const discoveryCache = new Map<
  string,
  { metadata: OidcMetadata; expiresAt: number }
>();
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export async function getOidcMetadata(): Promise<OidcMetadata> {
  const config = getSsoConfig();
  const now = Date.now();
  const cached = discoveryCache.get(config.discoveryUrl);
  if (cached && cached.expiresAt > now) {
    return cached.metadata;
  }

  const fallback = getFallbackOidcMetadata(config.issuer);

  try {
    const res = await fetch(config.discoveryUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`OIDC discovery HTTP ${res.status}`);
    }

    const doc = (await res.json()) as Partial<OidcMetadata>;
    const metadata: OidcMetadata = {
      issuer: doc.issuer || fallback.issuer,
      authorization_endpoint:
        doc.authorization_endpoint || fallback.authorization_endpoint,
      token_endpoint: doc.token_endpoint || fallback.token_endpoint,
      userinfo_endpoint: doc.userinfo_endpoint || fallback.userinfo_endpoint,
      jwks_uri: doc.jwks_uri || fallback.jwks_uri,
      end_session_endpoint:
        doc.end_session_endpoint || fallback.end_session_endpoint,
    };

    discoveryCache.set(config.discoveryUrl, {
      metadata,
      expiresAt: now + DISCOVERY_TTL_MS,
    });

    return metadata;
  } catch (err) {
    console.warn(
      "[SSO] Gagal memuat OIDC discovery, menggunakan endpoint default:",
      err instanceof Error ? err.message : err
    );
    return fallback;
  }
}

function getRemoteJwks(jwksUri: string) {
  let jwks = jwksCache.get(jwksUri);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(jwksUri));
    jwksCache.set(jwksUri, jwks);
  }
  return jwks;
}

function base64UrlEncode(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function generateRandomString(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export function generateCodeVerifier(): string {
  // 64 bytes -> 86 base64url chars (RFC 7636 requires 43..128 chars)
  return generateRandomString(64);
}

export async function generateCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64UrlEncode(new Uint8Array(digest));
}

export async function buildAuthorizationUrl(params: {
  state: string;
  codeChallenge: string;
  nonce?: string;
  redirectUri?: string;
}): Promise<string> {
  const config = getSsoConfig();
  const metadata = await getOidcMetadata();

  const url = new URL(metadata.authorization_endpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri || config.redirectUri);
  url.searchParams.set("scope", config.scopes);
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  if (params.nonce) {
    url.searchParams.set("nonce", params.nonce);
  }

  return url.toString();
}

export async function exchangeCodeForTokens(params: {
  code: string;
  codeVerifier: string;
  redirectUri?: string;
}): Promise<OAuthTokenResponse> {
  const config = getSsoConfig();
  if (!config.clientSecret) {
    throw new Error(
      "SSO_CLIENT_SECRET belum dikonfigurasi di server environment."
    );
  }

  const metadata = await getOidcMetadata();

  // RFC 6749 Section 2.3.1: client_secret_basic authentication
  const basicCredentials = Buffer.from(
    `${encodeURIComponent(config.clientId)}:${encodeURIComponent(config.clientSecret)}`,
    "utf8"
  ).toString("base64");

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: params.code,
    redirect_uri: params.redirectUri || config.redirectUri,
    code_verifier: params.codeVerifier,
  });

  const res = await fetch(metadata.token_endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      Authorization: `Basic ${basicCredentials}`,
    },
    body: body.toString(),
    cache: "no-store",
  });

  const rawText = await res.text();
  if (!res.ok) {
    throw new Error(
      `Gagal menukar authorization code ke token endpoint (HTTP ${res.status}): ${rawText.slice(0, 300)}`
    );
  }

  const tokens = JSON.parse(rawText) as OAuthTokenResponse;
  if (!tokens.access_token) {
    throw new Error("Token endpoint tidak mengembalikan access_token.");
  }

  return tokens;
}

export async function verifyIdToken(
  idToken: string,
  expectedNonce?: string
): Promise<JWTPayload> {
  const config = getSsoConfig();
  const metadata = await getOidcMetadata();
  const jwks = getRemoteJwks(metadata.jwks_uri);

  // Verifikasi signature memakai JWKS tanpa hardcode RS256 (mendukung EdDSA)
  const { payload } = await jwtVerify(idToken, jwks, {
    issuer: [config.issuer, metadata.issuer],
    audience: config.clientId,
  });

  if (expectedNonce && payload.nonce && payload.nonce !== expectedNonce) {
    throw new Error("Nonce pada id_token tidak cocok.");
  }

  return payload;
}

export async function fetchUserInfo(
  accessToken: string
): Promise<RawUserInfoResponse> {
  const metadata = await getOidcMetadata();

  const res = await fetch(metadata.userinfo_endpoint, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const rawText = await res.text();
  if (!res.ok) {
    throw new Error(
      `Gagal mengambil profil dari UserInfo endpoint (HTTP ${res.status}): ${rawText.slice(0, 300)}`
    );
  }

  return JSON.parse(rawText) as RawUserInfoResponse;
}

export function normalizeAppRole(value: unknown): KodeLokalAppRole {
  return value === "admin" ? "admin" : "member";
}

export function normalizeGlobalRole(value: unknown): KodeLokalGlobalRole {
  return value === "admin" ? "admin" : "user";
}

export function normalizeUserClaims(
  userInfo: RawUserInfoResponse,
  idTokenPayload?: JWTPayload
): KodeLokalUserClaims {
  const sub =
    (typeof userInfo.sub === "string" && userInfo.sub.trim()) ||
    (typeof idTokenPayload?.sub === "string" && idTokenPayload.sub.trim()) ||
    "";

  if (!sub) {
    throw new Error("Claims UserInfo tidak memiliki subject (sub) yang valid.");
  }

  if (
    idTokenPayload?.sub &&
    typeof userInfo.sub === "string" &&
    userInfo.sub !== idTokenPayload.sub
  ) {
    throw new Error("Subject (sub) pada UserInfo tidak cocok dengan id_token.");
  }

  const email =
    (typeof userInfo.email === "string" && userInfo.email.trim()) ||
    (typeof idTokenPayload?.email === "string" && idTokenPayload.email.trim()) ||
    "";

  if (!email) {
    throw new Error("Claims UserInfo tidak memiliki email yang valid.");
  }

  const composedName = [userInfo.given_name, userInfo.family_name]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .join(" ");

  const name =
    (typeof userInfo.name === "string" && userInfo.name.trim()) ||
    composedName ||
    email.split("@")[0] ||
    "Pengguna";

  const emailVerified =
    userInfo.email_verified === true || userInfo.email_verified === "true";

  const picture =
    typeof userInfo.picture === "string" && userInfo.picture.trim()
      ? userInfo.picture.trim()
      : undefined;

  const appRole = normalizeAppRole(
    userInfo.app_role ?? idTokenPayload?.app_role
  );
  const globalRole = normalizeGlobalRole(
    userInfo.global_role ?? idTokenPayload?.global_role
  );

  const rawProfile = userInfo.app_profile ?? idTokenPayload?.app_profile;
  const appProfile: KodeLokalAppProfile =
    rawProfile && typeof rawProfile === "object" && !Array.isArray(rawProfile)
      ? (rawProfile as KodeLokalAppProfile)
      : ({} as KodeLokalAppProfile);

  return {
    sub,
    name,
    email,
    email_verified: emailVerified,
    picture,
    global_role: globalRole,
    app_role: appRole,
    app_profile: appProfile,
  };
}

export async function buildEndSessionUrl(params: {
  idToken?: string;
  postLogoutRedirectUri?: string;
}): Promise<string> {
  const config = getSsoConfig();
  const metadata = await getOidcMetadata();

  const url = new URL(metadata.end_session_endpoint);
  const redirectTarget =
    params.postLogoutRedirectUri ||
    config.postLogoutRedirectUri ||
    DEFAULT_POST_LOGOUT_REDIRECT_URI;

  url.searchParams.set("post_logout_redirect_uri", redirectTarget);
  if (params.idToken) {
    url.searchParams.set("id_token_hint", params.idToken);
  }

  return url.toString();
}
