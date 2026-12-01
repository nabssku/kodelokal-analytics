import { NextRequest, NextResponse } from "next/server";
import { buildEndSessionUrl, getSsoConfig } from "@/lib/sso";
import {
  OAUTH_TX_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  decryptSessionCookie,
  getCookieSecurityOptions,
} from "@/lib/session";

async function resolveLogoutUrl(request: NextRequest): Promise<string> {
  const localOnly =
    request.nextUrl.searchParams.get("local") === "1" ||
    process.env.SSO_DISABLE_END_SESSION === "true";

  if (localOnly) {
    return "/";
  }

  const config = getSsoConfig();
  const rawSessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await decryptSessionCookie(rawSessionCookie);

  return buildEndSessionUrl({
    idToken: session?.idToken,
    postLogoutRedirectUri: config.postLogoutRedirectUri,
  });
}

function clearAuthCookies(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(SESSION_COOKIE_NAME, "", getCookieSecurityOptions(0));
  response.cookies.set(OAUTH_TX_COOKIE_NAME, "", getCookieSecurityOptions(0));
}

/**
 * POST /api/auth/logout
 * Menghapus cookie sesi lokal dan mengembalikan URL redirect ke KodeLokal SSO end-session.
 */
export async function POST(request: NextRequest) {
  const logoutUrl = await resolveLogoutUrl(request);
  const response = NextResponse.json({ success: true, logoutUrl });
  clearAuthCookies(response);
  return response;
}

/**
 * GET /api/auth/logout
 * Menghapus cookie sesi lokal lalu mengarahkan ke KodeLokal SSO end-session
 * dengan `post_logout_redirect_uri` dan `id_token_hint`.
 */
export async function GET(request: NextRequest) {
  const logoutUrl = await resolveLogoutUrl(request);
  const redirectTarget = logoutUrl.startsWith("http")
    ? logoutUrl
    : new URL(logoutUrl, request.url);

  const response = NextResponse.redirect(redirectTarget, { status: 302 });
  clearAuthCookies(response);
  return response;
}
