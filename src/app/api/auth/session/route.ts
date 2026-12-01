import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  decryptSessionCookie,
  toPublicSession,
} from "@/lib/session";

/**
 * GET /api/auth/session
 * Mengembalikan sesi pengguna aktif yang aman untuk client (tanpa idToken/rahasia).
 */
export async function GET(request: NextRequest) {
  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const stored = await decryptSessionCookie(rawCookie);
  const publicSession = toPublicSession(stored);

  return NextResponse.json(
    publicSession ?? { user: null },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
