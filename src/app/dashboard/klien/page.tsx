import { Kpi, PageHead, SectionCard } from "@/components/ui";
import { nomor, rupiah, tanggal } from "@/lib/format";
import { getClients } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function KlienPage() {
  const clients = await getClients();
  const active = clients.filter((c) => c.status === "aktif");
  const mrr = active.reduce((s, c) => s + c.retainer, 0);
  const care = clients.filter((c) => c.status === "perawatan");

  return (
    <>
      <PageHead eyebrow="Kerja sama" title="Klien" note={`${clients.length} klien terdaftar · ${active.length} aktif`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Klien aktif" value={nomor(active.length)} note="sedang dikerjakan" tone="blue" />
        <Kpi label="Retainer bulanan" value={rupiah(mrr)} note="total dari klien aktif" tone="orange" />
        <Kpi label="Perawatan" value={nomor(care.length)} note="kontrak lanjutan, non-aktif" />
        <Kpi label="Situs dikelola" value={nomor(clients.reduce((s, c) => s + c.sites, 0))} note="terhubung ke klien" />
      </div>

      <div className="mt-6">
        <SectionCard title="Daftar klien" note="Urut status: aktif, perawatan, selesai">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Klien</th>
                  <th>Industri</th>
                  <th>Kontak</th>
                  <th>Sejak</th>
                  <th className="text-right">Retainer</th>
                  <th className="text-right">Situs</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <p className="font-medium">{client.name}</p>
                      <p className="max-w-[240px] truncate text-[11px] text-ink-3">{client.notes}</p>
                    </td>
                    <td className="whitespace-nowrap text-[12.5px] text-ink-2">{client.industry}</td>
                    <td>
                      <p className="text-[12.5px]">{client.contact_name}</p>
                      <p className="font-mono text-[10.5px] text-ink-3">{client.contact_email}</p>
                    </td>
                    <td className="whitespace-nowrap font-mono text-[11.5px] text-ink-2">{tanggal(client.since)}</td>
                    <td className="text-right font-mono text-[12px]">{client.retainer ? rupiah(client.retainer) : "—"}</td>
                    <td className="text-right font-mono text-[12px]">{client.sites}</td>
                    <td>
                      <span className={`badge ${client.status === "aktif" ? "badge-ok" : client.status === "perawatan" ? "badge-warn" : ""}`}>
                        {client.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
      <p className="mt-3 text-[11px] text-ink-3">Retainer adalah nilai kontrak bulanan, bukan pendapatan yang sudah ditagih.</p>
    </>
  );
}