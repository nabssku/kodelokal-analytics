/**
 * Menambah 30 hari data historis (hari ke-60..89 ke belakang) supaya filter
 * periode 90 hari punya data. Bersifat aditif: tidak menghapus/mengubah baris
 * yang sudah ada, dan tidak jalan dua kali.
 *
 * Pakai: DATABASE_URL=<analytics> node scripts/backfill-90.mjs
 */
import { Pool } from "pg";

const weights = { rs: 0.2, perpus: 0.18, analytics: 0.06, antrian: 0.12, berita: 0.14, kopi: 0.12, klinik: 0.11, sekolah: 0.07 };
const paths = ["/", "/tentang", "/layanan", "/portfolio", "/kontak", "/blog", "/harga", "/katalog"];
const referrers = ["google", "instagram", "direct", "whatsapp", "linkedin", "tiktok"];
const devices = ["mobile", "mobile", "mobile", "desktop", "desktop", "tablet"];
const countries = ["ID", "ID", "ID", "ID", "SG", "MY", "US"];

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261130);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

try {
  const oldest = await pool.query("select min(created_at)::date as d from events");
  const first = oldest.rows[0]?.d;
  if (!first) throw new Error("tabel events kosong, jalankan seed dulu");

  const existing = await pool.query("select count(*)::int as n from events where created_at < $1", [first]);
  if (existing.rows[0].n > 0) {
    console.log("data historis sudah ada, backfill dilewati");
    process.exit(0);
  }

  const siteRows = await pool.query("select id, slug from sites");
  const siteIdBySlug = new Map(siteRows.rows.map((r) => [r.slug, r.id]));
  const missing = Object.keys(weights).filter((slug) => !siteIdBySlug.has(slug));
  if (missing.length) throw new Error(`slug tidak ada di tabel sites: ${missing.join(", ")}`);

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const events = [];

  for (let dayOffset = 89; dayOffset >= 60; dayOffset--) {
    const date = new Date(today.getTime() - dayOffset * 86400000);
    const dow = date.getUTCDay();
    const weekendFactor = dow === 0 || dow === 6 ? 0.62 : 1;
    const growth = 1 - (dayOffset - 60) * 0.0018;

    for (const [slug, weight] of Object.entries(weights)) {
      const visitors = Math.round(150 * weight * weekendFactor * growth * (0.85 + rand() * 0.3));
      for (let i = 0; i < visitors; i++) {
        const session = `s-${dayOffset}-${slug}-${i}`;
        const base = Math.floor(rand() * 86400);
        const created = new Date(date.getTime() + base * 1000);
        const referrer = pick(referrers);
        const device = pick(devices);
        const country = pick(countries);
        events.push([slug, "page_view", pick(paths), referrer, country, device, session, created]);
        if (rand() < 0.3) {
          events.push([slug, "project_view", pick(paths), referrer, country, device, session, new Date(created.getTime() + 45000)]);
        }
        if (rand() < 0.055) {
          events.push([slug, "contact", "/kontak", referrer, country, device, session, new Date(created.getTime() + 90000)]);
        }
        if (rand() < 0.012) {
          events.push([slug, "deal", "/kontak", referrer, country, device, session, new Date(created.getTime() + 180000)]);
        }
      }
    }
  }

  const chunk = 500;
  for (let i = 0; i < events.length; i += chunk) {
    const slice = events.slice(i, i + chunk);
    const values = [];
    const params = [];
    slice.forEach((e, idx) => {
      const base = idx * 8;
      values.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7},$${base + 8})`);
      params.push(siteIdBySlug.get(e[0]), e[1], e[2], e[3], e[4], e[5], e[6], e[7]);
    });
    await pool.query(
      `insert into events (site_id,event_type,path,referrer,country,device,session_id,created_at) values ${values.join(",")}`,
      params,
    );
  }

  const span = await pool.query(
    "select min(created_at)::date a, max(created_at)::date b, count(*)::int n, count(distinct created_at::date)::int days from events",
  );
  console.log("backfill selesai:", span.rows[0]);
} catch (error) {
  console.error("backfill gagal:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
