import { Pool } from "pg";

const sites = [
  ["rs", "SIM Rumah Sakit", "rs.kodelokal.store", "Produk", "live", "2025-11-12", null],
  ["perpus", "Pustaka Lokal", "perpus.kodelokal.store", "Produk", "live", "2025-11-12", null],
  ["analytics", "KodeLokal Analytics", "analytics.kodelokal.store", "Internal", "live", "2025-11-12", null],
  ["antrian", "Antrian Cerdas", "antrian.kodelokal.store", "Produk", "live", "2025-11-12", null],
  ["berita", "Berita KodeLokal", "berita.kodelokal.store", "Media", "live", "2025-06-01", null],
  ["kopi", "Kopi Ruang Tengah", "kopiruangtengah.id", "Klien", "live", "2025-09-18", 1],
  ["klinik", "Klinik Sehat Bersama", "kliniksehatbersama.id", "Klien", "live", "2025-10-02", 2],
  ["sekolah", "SD Alam Cendekia", "sdalamecendekia.sch.id", "Klien", "live", "2026-01-20", 3],
];

const clients = [
  ["kopi", "Kopi Ruang Tengah", "Kuliner", "Rani Aditya", "rani@kopiruangtengah.id", "aktif", "2025-09-18", 1500000, "Landing page + menu digital"],
  ["klinik", "Klinik Sehat Bersama", "Kesehatan", "dr. Maya Puspita", "maya@kliniksehatbersama.id", "aktif", "2025-10-02", 2500000, "Company profile + pendaftaran online"],
  ["sekolah", "SD Alam Cendekia", "Pendidikan", "Hendra Gunawan", "hendra@sdalamecendekia.sch.id", "aktif", "2026-01-20", 1200000, "Sistem informasi sekolah + PPDB"],
  ["sinarjaya", "CV Sinar Jaya", "Perdagangan", "Lina Marlina", "lina@sinarjaya.co.id", "selesai", "2025-03-10", 0, "Website katalog produk"],
  ["bacacerah", "Yayasan Baca Cerah", "Nirlaba", "Ustadz Fauzi", "fauzi@bacacerah.org", "perawatan", "2025-05-22", 800000, "Company profile + donasi"],
  ["arunika", "PT Arunika Digital", "Agensi", "Bimo Santoso", "bimo@arunika.digital", "aktif", "2026-02-04", 3000000, "Retainer pengembangan web"],
];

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
const rand = mulberry32(20261201);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const weights = { rs: 0.2, perpus: 0.18, analytics: 0.06, antrian: 0.12, berita: 0.14, kopi: 0.12, klinik: 0.11, sekolah: 0.07 };

const now = new Date();
const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

const events = [];
const daily = [];
let eventId = 1;

for (let dayOffset = 59; dayOffset >= 0; dayOffset--) {
  const date = new Date(today.getTime() - dayOffset * 86400000);
  const dow = date.getUTCDay();
  const weekendFactor = dow === 0 || dow === 6 ? 0.62 : 1;
  const growth = 1 + (59 - dayOffset) * 0.004;
  const siteCounts = {};
  let dayVisits = 0;

  for (const [slug, weight] of Object.entries(weights)) {
    const visitors = Math.round(150 * weight * weekendFactor * growth * (0.85 + rand() * 0.3));
    siteCounts[slug] = visitors;
    dayVisits += visitors;
    for (let i = 0; i < visitors; i++) {
      const session = `s-${dayOffset}-${slug}-${i}`;
      const base = Math.floor(rand() * 86400);
      const created = new Date(date.getTime() + base * 1000);
      const referrer = pick(referrers);
      const device = pick(devices);
      const country = pick(countries);
      const path = pick(paths);
      events.push([slug, "page_view", path, referrer, country, device, session, created]);
      if (rand() < 0.3) {
        events.push([slug, "project_view", paths[Math.floor(rand() * paths.length)], referrer, country, device, session, new Date(created.getTime() + 45000)]);
      }
      if (rand() < 0.055) {
        events.push([slug, "contact", "/kontak", referrer, country, device, session, new Date(created.getTime() + 90000)]);
      }
      if (rand() < 0.012) {
        events.push([slug, "deal", "/kontak", referrer, country, device, session, new Date(created.getTime() + 180000)]);
      }
    }
  }
  daily.push({ offset: dayOffset, visits: dayVisits, sites: siteCounts });
}

for (let i = events.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [events[i], events[j]] = [events[j], events[i]];
}

const recent = events.slice(0, 40).map((e) => ({
  siteSlug: e[0], type: e[1], path: e[2], referrer: e[3], country: e[4], device: e[5], createdAt: e[7].toISOString(),
}));

// Snapshot agregat untuk fallback demo (tanpa DB)
const funnelTypes = ["page_view", "project_view", "contact", "deal"];
const funnel = funnelTypes.map((type) => ({ type, total: events.filter((e) => e[1] === type).length }));

const referrerTotals = referrers.map((r) => ({ name: r, total: events.filter((e) => e[1] === "page_view" && e[3] === r).length })).sort((a, b) => b.total - a.total);
const deviceTotals = ["mobile", "desktop", "tablet"].map((d) => ({ name: d, total: events.filter((e) => e[1] === "page_view" && e[5] === d).length }));
const countryTotals = ["ID", "SG", "MY", "US"].map((c) => ({ name: c, total: events.filter((e) => e[1] === "page_view" && e[4] === c).length }));

const siteTotals = sites.map(([slug]) => ({
  slug,
  visits30: events.filter((e) => e[0] === slug && e[1] === "page_view" && e[7] >= new Date(today.getTime() - 30 * 86400000)).length,
  leads30: events.filter((e) => e[0] === slug && e[1] === "contact" && e[7] >= new Date(today.getTime() - 30 * 86400000)).length,
}));

const snapshot = {
  generatedAt: today.toISOString(),
  daily: daily.slice(-30),
  funnel,
  referrers: referrerTotals,
  devices: deviceTotals,
  countries: countryTotals,
  siteTotals,
  recent,
  totals: {
    visits30: events.filter((e) => e[1] === "page_view" && e[7] >= new Date(today.getTime() - 30 * 86400000)).length,
    visitsPrev30: events.filter((e) => e[1] === "page_view" && e[7] >= new Date(today.getTime() - 60 * 86400000) && e[7] < new Date(today.getTime() - 30 * 86400000)).length,
    sessions30: new Set(events.filter((e) => e[7] >= new Date(today.getTime() - 30 * 86400000)).map((e) => e[6])).size,
    contact30: events.filter((e) => e[1] === "contact" && e[7] >= new Date(today.getTime() - 30 * 86400000)).length,
    deal30: events.filter((e) => e[1] === "deal" && e[7] >= new Date(today.getTime() - 30 * 86400000)).length,
  },
};

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "../src/lib/demo-snapshot.json"), JSON.stringify(snapshot));
console.log("snapshot:", { sites: sites.length, clients: clients.length, events: events.length, visits30: snapshot.totals.visits30 });

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL kosong: snapshot dibuat, DB tidak di-seed.");
  process.exit(0);
}

const pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false }, max: 2 });

try {
  await pool.query(`
    create table if not exists clients (
      id serial primary key,
      slug text not null unique,
      name text not null,
      industry text not null,
      contact_name text not null,
      contact_email text not null,
      status text not null default 'aktif',
      since date not null,
      retainer int not null default 0,
      notes text not null default '',
      created_at timestamptz not null default now()
    );
    create table if not exists sites (
      id serial primary key,
      slug text not null unique,
      name text not null,
      domain text not null,
      category text not null,
      status text not null default 'live',
      launched_at date not null,
      client_id int references clients(id) on delete set null,
      created_at timestamptz not null default now()
    );
    create table if not exists events (
      id bigserial primary key,
      site_id int not null references sites(id) on delete cascade,
      event_type text not null,
      path text not null default '/',
      referrer text not null default 'direct',
      country text not null default 'ID',
      device text not null default 'mobile',
      session_id text not null,
      created_at timestamptz not null default now()
    );
    create index if not exists events_created_idx on events (created_at);
    create index if not exists events_type_idx on events (event_type);
    create index if not exists events_site_idx on events (site_id);
  `);
  await pool.query("truncate table events, sites, clients restart identity cascade");

  const clientIdBySlug = new Map();
  for (const c of clients) {
    const res = await pool.query(
      `insert into clients (slug,name,industry,contact_name,contact_email,status,since,retainer,notes)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
      c,
    );
    clientIdBySlug.set(c[0], res.rows[0].id);
  }

  const siteIdBySlug = new Map();
  for (const s of sites) {
    const res = await pool.query(
      `insert into sites (slug,name,domain,category,status,launched_at,client_id)
       values ($1,$2,$3,$4,$5,$6,$7) returning id`,
      [s[0], s[1], s[2], s[3], s[4], s[5], s[6] ? clientIdBySlug.get(clients[s[6] - 1][0]) : null],
    );
    siteIdBySlug.set(s[0], res.rows[0].id);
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

  const counts = await pool.query(
    "select (select count(*) from sites) sites, (select count(*) from clients) clients, (select count(*) from events) events",
  );
  console.log("seed selesai:", counts.rows[0]);
} catch (error) {
  console.error("seed gagal:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}