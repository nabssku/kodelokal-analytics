import { EncryptJWT, jwtDecrypt } from "jose";
import type {
  KodeLokalAppProfile,
  KodeLokalAppRole,
  KodeLokalGlobalRole,
} from "./sso";

export const SESSION_COOKIE_NAME = `${process.env.SESSION_COOKIE_PREFIX || "kl"}_session`;
export const OAUTH_TX_COOKIE_NAME = `${process.env.SESSION_COOKIE_PREFIX || "kl"}_oauth_tx`;
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const OAUTH_TX_MAX_AGE_SECONDS = 60 * 10; // 10 minutes

export interface SessionUser {
  /** Local database user id (defaults to SSO `sub` for new users) */
  id: string;
  /** KodeLokal SSO subject identifier */
  sub: string;
  name: string;
  email: string;
  email_verified: boolean;
  picture?: string;
  /** Alias of `picture` kept for compatibility with existing UI components */
  image?: string | null;
  global_role: KodeLokalGlobalRole;
  /** Application-scoped RBAC role from KodeLokal SSO ("admin" | "member") */
  app_role: KodeLokalAppRole;
  /** Application-scoped custom profile claims from KodeLokal SSO */
  app_profile: KodeLokalAppProfile;
  /** Derived legacy role alias ("ADMIN" | "USER") mapped strictly from `app_role` */
  role: "ADMIN" | "USER";
}

export interface StoredSession {
  user: SessionUser;
  /** Server-only ID token for OIDC end-session `id_token_hint`; never exposed to client JS */
  idToken?: string;
  expiresAt: number;
}

export interface PublicSession {
  user: SessionUser;
  expiresAt: number;
}

export interface OAuthTransaction {
  state: string;
  codeVerifier: string;
  nonce: string;
  returnTo: string;
  redirectUri?: string;
  createdAt: number;
}

let cachedKeySecret = "";
let cachedDerivedKey: Uint8Array | null = null;

async function getEncryptionKey(): Promise<Uint8Array> {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.SSO_CLIENT_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "kodelokal-dev-only-fallback-session-secret"
      : "");

  if (!secret) {
    throw new Error(
      "SESSION_SECRET atau SSO_CLIENT_SECRET wajib diset di environment production."
    );
  }

  if (cachedDerivedKey && cachedKeySecret === secret) {
    return cachedDerivedKey;
  }

  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`kodelokal-jwe-v1:${secret}`)
  );
  cachedKeySecret = secret;
  cachedDerivedKey = new Uint8Array(hash);
  return cachedDerivedKey;
}

export async function encryptSessionCookie(
  session: StoredSession
): Promise<string> {
  const key = await getEncryptionKey();
  return new EncryptJWT({
    user: session.user,
    idToken: session.idToken,
    expiresAt: session.expiresAt,
  })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(session.expiresAt / 1000))
    .encrypt(key);
}

export async function decryptSessionCookie(
  cookieValue: string | undefined | null
): Promise<StoredSession | null> {
  if (!cookieValue) return null;

  try {
    const key = await getEncryptionKey();
    const { payload } = await jwtDecrypt(cookieValue, key);
    const user = payload.user as SessionUser | undefined;
    const expiresAt =
      typeof payload.expiresAt === "number"
        ? payload.expiresAt
        : typeof payload.exp === "number"
          ? payload.exp * 1000
          : 0;

    if (!user || !user.sub || !user.email || expiresAt <= Date.now()) {
      return null;
    }

    return {
      user: {
        ...user,
        app_role: user.app_role === "admin" ? "admin" : "member",
        global_role: user.global_role === "admin" ? "admin" : "user",
        app_profile:
          user.app_profile && typeof user.app_profile === "object"
            ? user.app_profile
            : ({} as KodeLokalAppProfile),
        role: user.app_role === "admin" ? "ADMIN" : "USER",
        image: user.picture ?? user.image ?? null,
      },
      idToken:
        typeof payload.idToken === "string" ? payload.idToken : undefined,
      expiresAt,
    };
  } catch {
    return null;
  }
}

export async function encryptOAuthTxCookie(
  tx: OAuthTransaction
): Promise<string> {
  const key = await getEncryptionKey();
  return new EncryptJWT({ ...tx })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_TX_MAX_AGE_SECONDS}s`)
    .encrypt(key);
}

export async function decryptOAuthTxCookie(
  cookieValue: string | undefined | null
): Promise<OAuthTransaction | null> {
  if (!cookieValue) return null;

  try {
    const key = await getEncryptionKey();
    const { payload } = await jwtDecrypt(cookieValue, key);

    if (
      typeof payload.state !== "string" ||
      typeof payload.codeVerifier !== "string" ||
      typeof payload.nonce !== "string"
    ) {
      return null;
    }

    return {
      state: payload.state,
      codeVerifier: payload.codeVerifier,
      nonce: payload.nonce,
      returnTo:
        typeof payload.returnTo === "string"
          ? sanitizeReturnTo(payload.returnTo)
          : "/dashboard",
      redirectUri:
        typeof payload.redirectUri === "string"
          ? payload.redirectUri
          : undefined,
      createdAt:
        typeof payload.createdAt === "number" ? payload.createdAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function getCookieSecurityOptions(maxAge: number) {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProduction,
    path: "/",
    maxAge,
  };
}

export function parseCookieHeader(
  cookieHeader: string | null | undefined,
  name: string
): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function sanitizeReturnTo(
  value: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!value || typeof value !== "string") return fallback;
  const trimmed = value.trim();
  // Hanya izinkan relative path internal (cegah open redirect seperti //evil.com)
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  if (trimmed.startsWith("/api/auth")) {
    return fallback;
  }
  return trimmed;
}

export function toPublicSession(
  session: StoredSession | null
): PublicSession | null {
  if (!session) return null;
  return {
    user: session.user,
    expiresAt: session.expiresAt,
  };
}
