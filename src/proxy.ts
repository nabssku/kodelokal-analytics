import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  decryptSessionCookie,
  sanitizeReturnTo,
} from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Arahkan path legacy /login dan /register langsung ke alur KodeLokal SSO
  if (pathname === "/login" || pathname === "/register") {
    const loginUrl = new URL("/api/auth/login", request.url);
    const returnTo = request.nextUrl.searchParams.get("returnTo");
    if (returnTo) {
      loginUrl.searchParams.set("returnTo", sanitizeReturnTo(returnTo));
    }
    return NextResponse.redirect(loginUrl);
  }

  const isDashboard = pathname.startsWith("/dashboard");
  const isAdmin = pathname.startsWith("/admin");

  if (!isDashboard && !isAdmin) {
    return NextResponse.next();
  }

  // Mode demo: dashboard dibuka dengan data contoh selama client SSO belum terdaftar.
  if (process.env.DEMO_MODE === "1") {
    return NextResponse.next();
  }

  const rawSessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await decryptSessionCookie(rawSessionCookie);

  if (!session?.user) {
    const loginUrl = new URL("/api/auth/login", request.url);
    const returnTo = sanitizeReturnTo(`${pathname}${search}`, "/dashboard");
    loginUrl.searchParams.set("returnTo", returnTo);
    return NextResponse.redirect(loginUrl);
  }

  // Proteksi area admin berbasis `app_role` dari KodeLokal SSO (bukan `global_role`)
  if (isAdmin && session.user.app_role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/register"],
};
