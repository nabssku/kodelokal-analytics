import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, decryptSessionCookie, type SessionUser } from "./session";

export function demoMode() {
  return process.env.DEMO_MODE === "1";
}

export const demoUser: SessionUser = {
  id: "demo-analyst",
  sub: "demo-analyst",
  name: "Analis Demo",
  email: "demo@kodelokal.store",
  email_verified: true,
  global_role: "admin",
  app_role: "admin",
  app_profile: {},
  role: "ADMIN",
};

export async function currentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const session = await decryptSessionCookie(store.get(SESSION_COOKIE_NAME)?.value);
  if (session?.user) return session.user;
  return demoMode() ? demoUser : null;
}