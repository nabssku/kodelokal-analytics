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

export function demoOverview(): Overview {
  const t = snapshot.totals;
  const funnelLabels: Record<string, string> = {
    page_view: "Kunjungan",
    project_view: "Lihat proyek",
    contact: "Hubungi",
    deal: "Deal",
  };
  return {
    visits30: t.visits30,
    visitsPrev: t.visitsPrev30,
    sessions30: t.sessions30,
    leads30: t.contact30,
    deals30: t.deal30,
    conversion: t.visits30 ? (t.contact30 / t.visits30) * 100 : 0,
    daily: snapshot.daily.map((d) => ({
      date: new Date(Date.now() - d.offset * 86400000).toISOString().slice(0, 10),
      visits: d.visits,
      leads: Math.round(d.visits * 0.055),
    })),
    funnel: snapshot.funnel.map((f) => ({ ...f, label: funnelLabels[f.type] ?? f.type })),
    referrers: snapshot.referrers,
    devices: snapshot.devices,
    countries: snapshot.countries,
    topSites: demoSites
      .map((s) => ({
        slug: s.slug,
        name: s.name,
        visits: s.visits30,
        leads: s.leads30,
        conversion: s.visits30 ? (s.leads30 / s.visits30) * 100 : 0,
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 6),
  };
}