import Link from "next/link";
import { PageHead, SectionCard } from "@/components/ui";
import { getEvents, getSites } from "@/lib/queries";

export const dynamic = "force-dynamic";

const types = [
  ["", "Semua"],
  ["page_view", "page_view"],
  ["project_view", "project_view"],
  ["contact", "contact"],
  ["deal", "deal"],
] as const;

export default async function EventPage({
  searchParams,
}: {
  searchParams: Promise<{ situs?: string; tipe?: string }>;
}) {
  const params = await searchParams;
  const site = params.situs ?? "";
  const type = params.tipe ?? "";
  const [events, sites] = await Promise.all([getEvents({ site, type, limit: 80 }), getSites()]);

  const query = (nextSite: string, nextType: string) => {
    const sp = new URLSearchParams();
    if (nextSite) sp.set("situs", nextSite);
    if (nextType) sp.set("tipe", nextType);
    const qs = sp.toString();
    return qs ? `/dashboard/event?${qs}` : "/dashboard/event";
  };

  return (
    <>
      <PageHead eyebrow="Data mentah" title="Event terbaru" note="80 event terakhir sesuai filter. Satu baris = satu event." />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {types.map(([key, label]) => (
          <Link
            key={key || "all"}
            href={query(site, key)}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
              type === key ? "border-ink bg-ink text-white" : "border-line text-ink-2 hover:border-line-strong"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link
          href={query("", type)}
          className={`rounded-[4px] border px-2.5 py-1 text-[11.5px] ${!site ? "border-blue bg-subtle text-blue-deep" : "border-line text-ink-2"}`}
        >
          Semua situs
        </Link>
        {sites.map((s) => (
          <Link
            key={s.slug}
            href={query(s.slug, type)}
            className={`rounded-[4px] border px-2.5 py-1 text-[11.5px] ${site === s.slug ? "border-blue bg-subtle text-blue-deep" : "border-line text-ink-2 hover:border-line-strong"}`}
          >
            {s.name}
          </Link>
        ))}
      </div>

      <SectionCard title="Tabel events" note={`${events.length} baris ditampilkan`}>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Situs</th>
                <th>Event</th>
                <th>Path</th>
                <th>Sumber</th>
                <th>Perangkat</th>
                <th>Negara</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="whitespace-nowrap font-mono text-[11px] text-ink-2">{event.created_at}</td>
                  <td className="whitespace-nowrap text-[12.5px]">{event.site_name}</td>
                  <td>
                    <span
                      className={`badge ${
                        event.event_type === "contact" || event.event_type === "deal" ? "badge-warn" : ""
                      }`}
                    >
                      {event.event_type}
                    </span>
                  </td>
                  <td className="font-mono text-[11.5px] text-ink-2">{event.path}</td>
                  <td className="font-mono text-[11.5px] capitalize text-ink-2">{event.referrer}</td>
                  <td className="text-[12px] capitalize text-ink-2">{event.device}</td>
                  <td className="font-mono text-[11.5px]">{event.country}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
      {events.length === 0 && <p className="mt-4 text-[13px] text-ink-3">Tidak ada event pada filter ini.</p>}
    </>
  );
}