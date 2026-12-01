import { PageHead, SectionCard } from "@/components/ui";
import { nomor, persen, tanggal } from "@/lib/format";
import { getEvents, getSites } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SitusPage() {
  const sites = await getSites();
  const recent = await getEvents({ type: "page_view", limit: 200 });
  const lastBySlug = new Map<string, string>();
  for (const e of recent) if (!lastBySlug.has(e.site_slug)) lastBySlug.set(e.site_slug, e.created_at);
  const totalVisits = sites.reduce((s, x) => s + x.visits30, 0);
  const maxVisits = Math.max(1, ...sites.map((s) => s.visits30));

  return (
    <>
      <PageHead
        eyebrow="Portofolio"
        title="Situs yang dipantau"
        note={`${sites.filter((s) => s.status === "live").length} situs live · ${nomor(totalVisits)} kunjungan 30 hari`}
      />

      <SectionCard title="Semua situs" note="Kunjungan dan kontak dihitung dari tabel events">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Situs</th>
                <th>Kategori</th>
                <th>Klien</th>
                <th>Live sejak</th>
                <th className="text-right">Kunjungan 30h</th>
                <th className="text-right">Kontak</th>
                <th className="text-right">Konversi</th>
                <th>Event terakhir</th>
              </tr>
            </thead>
            <tbody>
              {sites.map((site) => (
                <tr key={site.id}>
                  <td>
                    <p className="font-medium">{site.name}</p>
                    <p className="font-mono text-[10.5px] text-ink-3">{site.domain}</p>
                    <div className="mt-1.5 h-1 w-[120px] rounded-full bg-subtle">
                      <div className="h-full rounded-full bg-blue" style={{ width: `${(site.visits30 / maxVisits) * 100}%` }} />
                    </div>
                  </td>
                  <td><span className="badge">{site.category}</span></td>
                  <td className="text-[12.5px] text-ink-2">{site.client_name ?? <span className="text-ink-3">Internal</span>}</td>
                  <td className="whitespace-nowrap font-mono text-[11.5px] text-ink-2">{tanggal(site.launched_at)}</td>
                  <td className="text-right font-mono text-[12px]">{nomor(site.visits30)}</td>
                  <td className="text-right font-mono text-[12px]">{nomor(site.leads30)}</td>
                  <td className="text-right font-mono text-[12px]">{persen(site.visits30 ? (site.leads30 / site.visits30) * 100 : 0)}</td>
                  <td className="whitespace-nowrap font-mono text-[11px] text-ink-3">{lastBySlug.get(site.slug) ?? site.last_event ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
      <p className="mt-3 text-[11px] text-ink-3">
        Situs tanpa klien adalah produk internal KodeLokal. Data kunjungan berasal dari event yang dikirim tiap situs.
      </p>
    </>
  );
}