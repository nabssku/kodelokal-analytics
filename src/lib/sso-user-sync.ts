import type { KodeLokalUserClaims } from "./sso";

/**
 * Hook dipanggil callback SSO setelah login. Kembalikan ID user lokal.
 * Default: pakai `sub` SSO apa adanya (tanpa tabel users).
 * ponytail: tiap app ganti isinya dengan upsert ke tabel users-nya sendiri
 * (kunci `sub`, fallback `email`); jangan gagalkan login kalau DB error.
 */
export async function syncSsoUserToDatabase(
  claims: KodeLokalUserClaims
): Promise<string> {
  return claims.sub;
}
