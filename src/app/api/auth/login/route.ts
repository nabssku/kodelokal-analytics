import { NextRequest, NextResponse } from "next/server";
import {
  buildAuthorizationUrl,
  generateCodeChallenge,
  generateCodeVerifier,
  generateRandomString,
  resolveRedirectUri,
} from "@/lib/sso";
import {
  OAUTH_TX_COOKIE_NAME,
  OAUTH_TX_MAX_AGE_SECONDS,
  encryptOAuthTxCookie,
  getCookieSecurityOptions,
  sanitizeReturnTo,
} from "@/lib/session";

/**
 * GET /api/auth/login
 * Memulai alur OAuth 2.1 / OIDC + PKCE (S256) langsung ke KodeLokal SSO.
 */
export async function GET(request: NextRequest) {
  const returnTo = sanitizeReturnTo(
    request.nextUrl.searchParams.get("returnTo"),
    "/dashboard"
  );
  const redirectUri = resolveRedirectUri(request.nextUrl.origin);

  const state = generateRandomString(32);
  const nonce = generateRandomString(32);
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  const authorizeUrl = await buildAuthorizationUrl({
    state,
    codeChallenge,
    nonce,
    redirectUri,
  });

  const encryptedTx = await encryptOAuthTxCookie({
    state,
    codeVerifier,
    nonce,
    returnTo,
    redirectUri,
    createdAt: Date.now(),
  });

  const response = NextResponse.redirect(authorizeUrl, { status: 302 });
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(
    OAUTH_TX_COOKIE_NAME,
    encryptedTx,
    getCookieSecurityOptions(OAUTH_TX_MAX_AGE_SECONDS)
  );

  return response;
}
