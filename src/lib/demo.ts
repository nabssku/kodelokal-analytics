import snapshot from "./demo-snapshot.json";
import type { ClientRow, Overview, SiteRow } from "./types";

export const demoSnapshot = snapshot;

export const demoSites: SiteRow[] = [
  ["rs", "SIM Rumah Sakit", "rs.kodelokal.store", "Produk", "2025-11-12", null],
  ["perpus", "Pustaka Lokal", "perpus.kodelokal.store", "Produk", "2025-11-12", null],
  ["analytics", "KodeLokal Analytics", "analytics.kodelokal.store", "Internal", "2025-11-12", null],
  ["antrian", "Antrian Cerdas", "antrian.kodelokal.store", "Produk", "2025-11-12", null],
  ["berita", "Berita KodeLokal", "berita.kodelokal.store", "Media", "2025-06-01", null],
  ["kopi", "Kopi Ruang Tengah", "kopiruangtengah.id", "Klien", "2025-09-18", "Kopi Ruang Tengah"],
  ["klinik", "Klinik Sehat Bersama", "kliniksehatbersama.id", "Klien", "2025-10-02", "Klinik Sehat Bersama"],
  ["sekolah", "SD Alam Cendekia", "sdalamecendekia.sch.id", "Klien", "2026-01-20", "SD Alam Cendekia"],
].map((row, i) => {
  const [slug, name, domain, category, launched, client] = row as string[];
  const stat = snapshot.siteTotals.find((s) => s.slug === slug);
  return {
    id: i + 1,
    slug,
    name,
    domain,
    category,
    status: "live",
    launched_at: launched,
    client_name: client ?? null,
    visits30: stat?.visits30 ?? 0,
    leads30: stat?.leads30 ?? 0,
    last_event: null,
  };
});

export const demoClients: ClientRow[] = [
  ["kopi", "Kopi Ruang Tengah", "Kuliner", "Rani Aditya", "rani@kopiruangtengah.id", "aktif", "2025-09-18", 1500000, "Landing page + menu digital"],
  ["klinik", "Klinik Sehat Bersama", "Kesehatan", "dr. Maya Puspita", "maya@kliniksehatbersama.id", "aktif", "2025-10-02", 2500000, "Company profile + pendaftaran online"],
  ["sekolah", "SD Alam Cendekia", "Pendidikan", "Hendra Gunawan", "hendra@sdalamecendekia.sch.id", "aktif", "2026-01-20", 1200000, "Sistem informasi sekolah + PPDB"],
  ["sinarjaya", "CV Sinar Jaya", "Perdagangan", "Lina Marlina", "lina@sinarjaya.co.id", "selesai", "2025-03-10", 0, "Website katalog produk"],
  ["bacacerah", "Yayasan Baca Cerah", "Nirlaba", "Ustadz Fauzi", "fauzi@bacacerah.org", "perawatan", "2025-05-22", 800000, "Company profile + donasi"],
  ["arunika", "PT Arunika Digital", "Agensi", "Bimo Santoso", "bimo@arunika.digital", "aktif", "2026-02-04", 3000000, "Retainer pengembangan web"],
].map((row, i) => {
  const [slug, name, industry, contact_name, contact_email, status, since, retainer, notes] = row as [string, string, string, string, string, string, string, number, string];
  return {
    id: i + 1,
    slug,
    name,
    industry,
    contact_name,
    contact_email,
    status,
    since,
    retainer,
    notes,
    sites: demoSites.filter((s) => s.client_name === name).length,
  };
});

const DEMO_LEAD_RATE = 0.054;
const DEMO_SESSION_RATE = 0.82;

/** Kunjungan demo yang deterministik untuk offset hari (0 = hari ini). */
function demoVisits(offset: number): number {
  const base = snapshot.daily.find((d) => d.offset === offset % 30);
  const waves = [1, 0.93, 0.87, 0.9, 0.84];
  const wave = waves[Math.floor(offset / 30)] ?? 0.84;
  const wobble = 1 + 0.04 * Math.sin(offset * 1.7);
  return Math.max(40, Math.round((base?.visits ?? 170) * wave * wobble));
}

function demoDaily(range: number): Overview["daily"] {
  const days: Overview["daily"] = [];
  for (let offset = range - 1; offset >= 0; offset--) {
    const visits = demoVisits(offset);
    days.push({
      date: new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10),
      visits,
      leads: Math.round(visits * DEMO_LEAD_RATE),
    });
  }
  return days;
}

function demoWindowTotals(range: number, shift: number) {
  let visits = 0;
  for (let offset = shift; offset < shift + range; offset++) visits += demoVisits(offset);
  return visits;
}

export function demoOverview(range = 30): Overview {
  const t = snapshot.totals;
  const funnelLabels: Record<string, string> = {
    page_view: "Kunjungan",
    project_view: "Lihat proyek",
    contact: "Hubungi",
    deal: "Deal",
  };
  const daily = demoDaily(range);
  const visits = daily.reduce((sum, d) => sum + d.visits, 0);
  const leads = Math.round(visits * DEMO_LEAD_RATE);
  const deals = Math.round(leads * (t.deal30 / t.contact30));
  const scale = visits / t.visits30;
  const prev = demoWindowTotals(range, range);
  const scaleMetric = (items: Array<{ name: string; total: number }>) =>
    items.map((item) => ({ ...item, total: Math.max(1, Math.round(item.total * scale)) }));
  const funnelBase = snapshot.funnel[0]?.total || 1;

  return {
    range,
    visits30: visits,
    visitsPrev: prev,
    sessions30: Math.round(visits * DEMO_SESSION_RATE),
    leads30: leads,
    deals30: deals,
    conversion: visits ? (leads / visits) * 100 : 0,
    daily,
    funnel: snapshot.funnel.map((f) => ({
      ...f,
      label: funnelLabels[f.type] ?? f.type,
      total: Math.round((f.total / funnelBase) * visits),
    })),
    referrers: scaleMetric(snapshot.referrers),
    devices: scaleMetric(snapshot.devices),
    countries: scaleMetric(snapshot.countries),
    topSites: demoSites
      .map((s) => ({
        slug: s.slug,
        name: s.name,
        visits: Math.round(s.visits30 * scale),
        leads: Math.round(s.leads30 * scale),
        conversion: s.visits30 ? (s.leads30 / s.visits30) * 100 : 0,
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 6),
  };
}