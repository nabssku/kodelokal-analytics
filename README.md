# KodeLokal Analytics

Dashboard internal `analytics.kodelokal.store`: trafik tiap situs portofolio, klien dan retainer,
funnel konversi, serta tabel event. Landing publik singkat; seluruh dashboard di balik SSO KodeLokal.

Stack: Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Neon Postgres (`pg`) · SSO KodeLokal (`jose`).

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local     # isi DATABASE_URL, SESSION_SECRET, DEMO_MODE
npm run seed                   # buat tabel + 8 situs, 6 klien, ±12 ribu event 60 hari
npm run dev
```

`npm run seed` juga menulis `src/lib/demo-snapshot.json` (agregat untuk fallback tanpa DB) dan
**mengosongkan** tabel `events`, `sites`, `clients` sebelum mengisi data demo.

## Environment

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | Connection string Neon database `analytics` |
| `NEXT_PUBLIC_SITE_URL` | `https://analytics.kodelokal.store` |
| `SSO_ISSUER`, `SSO_DISCOVERY_URL` | Endpoint SSO KodeLokal |
| `SSO_CLIENT_ID`, `SSO_CLIENT_SECRET` | Dari admin SSO (belum terdaftar per 1 Des 2026) |
| `SSO_REDIRECT_URI` | `https://analytics.kodelokal.store/api/auth/callback/kodelokal` |
| `SESSION_SECRET` | Acak ≥32 karakter, beda per app |
| `SESSION_COOKIE_PREFIX` | `analytics` |
| `DEMO_MODE` | `1` = dashboard terbuka dengan data demo; set `0` setelah SSO aktif |

Tanpa `DATABASE_URL`, halaman memakai snapshot demo (`src/lib/demo-snapshot.json`).
Dengan `DATABASE_URL`, agregat dihitung langsung dari tabel `events`.

## Rute

| Rute | Akses | Isi |
|---|---|---|
| `/` | Publik | Landing singkat + ringkasan 30 hari |
| `/dashboard` | SSO | KPI, grafik harian, funnel, sumber, perangkat, situs teratas |
| `/dashboard/situs` | SSO | Semua situs + metrik 30 hari |
| `/dashboard/klien` | SSO | Klien, status, retainer |
| `/dashboard/event` | SSO | 80 event terbaru + filter situs/tipe |
| `/sitemap.xml`, `/robots.txt` | Publik | SEO (dashboard di-disallow) |
| `/api/auth/*` | — | Login, callback, session, logout SSO |

## Skema

`clients`, `sites`, `events` — lihat `PRD.md` §5. Dibuat oleh `scripts/seed.mjs`.
Agregat memakai satu jendela 30 hari dan pembanding 30 hari sebelumnya.

## SSO

Kode integrasi dari `sso-kit/`. `src/proxy.ts` melindungi `/dashboard` dan `/admin`,
hak akses memakai `app_role`. Status: **kode siap, client belum terdaftar**;
`DEMO_MODE=1` membuat dashboard tetap bisa dinilai.

## SEO / SMO

- Metadata landing + canonical; dashboard `noindex` lewat robots.
- JSON-LD `WebApplication`; OG/Twitter card `public/og.png` 1200×630.
- Grafik SVG punya `aria-label` berisi total; tabel semantik.

## Antislop

`npx antislop-ai` v4.0.1 = installer skill interaktif (butuh TTY), bukan alat cek.
Aturan dari folder `antislop/` diterapkan manual (lihat `DESIGN.md` §6).

## Deploy

Target Vercel project `fs-kodelokal-analytics`, domain `analytics.kodelokal.store`.
Env diatur di project Vercel, bukan di repo.