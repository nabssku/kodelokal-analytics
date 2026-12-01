import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  exchangeCodeForTokens,
  fetchUserInfo,
  normalizeUserClaims,
  resolveRedirectUri,
  verifyIdToken,
} from "@/lib/sso";
import {
  OAUTH_TX_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  decryptOAuthTxCookie,
  encryptSessionCookie,
  getCookieSecurityOptions,
  sanitizeReturnTo,
  type StoredSession,
} from "@/lib/session";
import { syncSsoUserToDatabase } from "@/lib/sso-user-sync";

function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function redirectWithAuthError(request: NextRequest, errorCode: string) {
  const url = new URL("/", request.url);
  url.searchParams.set("auth_error", errorCode);
  const response = NextResponse.redirect(url, { status: 302 });
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(OAUTH_TX_COOKIE_NAME, "", getCookieSecurityOptions(0));
  return response;
}

/**
 * GET /api/auth/callback/kodelokal
 * Callback resmi OAuth 2.1 / OIDC KodeLokal SSO untuk Fibecodingin:
 * - http://localhost:3000/api/auth/callback/kodelokal
 * - $NEXT_PUBLIC_SITE_URL/api/auth/callback/kodelokal
 *
 * Alur:
 * 1. Validasi CSRF `state` terhadap cookie HttpOnly sementara.
 * 2. Tukar `code` + `code_verifier` ke Token Endpoint (client_secret_basic).
 * 3. Verifikasi `id_token` via JWKS (EdDSA — tanpa hardcode RS256).
 * 4. Ambil profil lengkap + `app_role` + `app_profile` dari UserInfo Endpoint.
 * 5. Simpan sesi aman pada cookie HttpOnly terenkripsi dan sinkronkan ke DB lokal.
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const oauthError = searchParams.get("error");

  if (oauthError) {
    console.warn(
      "[SSO Callback] OAuth error dari KodeLokal Auth:",
      oauthError,
      searchParams.get("error_description") || ""
    );
    return redirectWithAuthError(request, oauthError);
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (!code || !state) {
    return redirectWithAuthError(request, "missing_code_or_state");
  }

  const rawTxCookie = request.cookies.get(OAUTH_TX_COOKIE_NAME)?.value;
  const tx = await decryptOAuthTxCookie(rawTxCookie);

  if (!tx || !timingSafeEquals(state, tx.state)) {
    return redirectWithAuthError(request, "invalid_state");
  }

  try {
    // 1. Exchange authorization code + PKCE code_verifier
    const tokens = await exchangeCodeForTokens({
      code,
      codeVerifier: tx.codeVerifier,
      redirectUri: tx.redirectUri || resolveRedirectUri(request.nextUrl.origin),
    });

    // 2. Verifikasi signature id_token via JWKS (EdDSA didukung penuh)
    const idTokenPayload = tokens.id_token
      ? await verifyIdToken(tokens.id_token, tx.nonce)
      : undefined;

    // 3. Wajib ambil profil lengkap dari UserInfo Endpoint memakai Bearer access_token
    const userInfo = await fetchUserInfo(tokens.access_token);

    // 4. Normalisasi kontrak claims KodeLokal (app_role, app_profile, global_role)
    const claims = normalizeUserClaims(userInfo, idTokenPayload);

    // 5. Sinkronisasi user ke tabel `users` PostgreSQL lokal (graceful jika DB belum diset)
    const localUserId = await syncSsoUserToDatabase(claims);

    const storedSession: StoredSession = {
      user: {
        id: localUserId,
        sub: claims.sub,
        name: claims.name,
        email: claims.email,
        email_verified: claims.email_verified,
        picture: claims.picture,
        image: claims.picture ?? null,
        global_role: claims.global_role,
        app_role: claims.app_role,
        app_profile: claims.app_profile,
        role: claims.app_role === "admin" ? "ADMIN" : "USER",
      },
      idToken: tokens.id_token,
      expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    };

    const encryptedSession = await encryptSessionCookie(storedSession);
    const redirectTarget = sanitizeReturnTo(tx.returnTo, "/dashboard");

    const response = NextResponse.redirect(
      new URL(redirectTarget, request.url),
      { status: 302 }
    );
    response.headers.set("Cache-Control", "no-store");
    // Hapus cookie transaksi sementara (one-time use)
    response.cookies.set(OAUTH_TX_COOKIE_NAME, "", getCookieSecurityOptions(0));
    // Set cookie sesi HttpOnly terenkripsi
    response.cookies.set(
      SESSION_COOKIE_NAME,
      encryptedSession,
      getCookieSecurityOptions(SESSION_MAX_AGE_SECONDS)
    );

    return response;
  } catch (err) {
    console.error(
      "[SSO Callback] Gagal memproses autentikasi KodeLokal SSO:",
      err instanceof Error ? err.message : err
    );
    return redirectWithAuthError(request, "sso_callback_failed");
  }
}
