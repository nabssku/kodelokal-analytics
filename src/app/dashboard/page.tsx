import Link from "next/link";
import { AreaChart, BarList, Donut } from "@/components/charts";
import { Kpi, PageHead, SectionCard } from "@/components/ui";
import { delta, nomor, persen } from "@/lib/format";
import { getOverview, getSites, parseRange, RANGE_OPTIONS } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[] }>;
}) {
  const params = await searchParams;
  const range = parseRange(params.range);
  const [overview, sites] = await Promise.all([getOverview(range), getSites()]);
  const growth = delta(overview.visits30, overview.visitsPrev);
  const activeSites = sites.filter((s) => s.status === "live").length;
  const maxVisits = Math.max(1, ...overview.topSites.map((s) => s.visits));
  const funnelBase = overview.funnel[0]?.total || 1;
  const today = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const windowLabel = `${range} hari terakhir`;

  return (
    <>
      <PageHead
        eyebrow={today}
        title={`Ringkasan ${range} hari`}
        note={`${activeSites} situs live dipantau · data event Neon Postgres`}
        right={
          overview.visitsPrev > 0 ? (
            <span className={`badge ${growth >= 0 ? "badge-ok" : "badge-danger"}`}>
              {growth >= 0 ? "▲" : "▼"} {persen(Math.abs(growth))} kunjungan vs {range} hari sebelumnya
            </span>
          ) : (
            <span className="badge">
              {range} hari sebelumnya belum punya data pembanding
            </span>
          )
        }
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-line bg-surface px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-3">Periode</span>
          <nav aria-label="Filter periode dashboard" className="flex flex-wrap gap-1.5">
            {RANGE_OPTIONS.map((days) => {
              const active = days === range;
              return (
                <Link
                  key={days}
                  href={days === 30 ? "/dashboard" : `/dashboard?range=${days}`}
                  aria-current={active ? "page" : undefined}
                  className={`btn btn-sm ${active ? "btn-primary" : "btn-ghost"}`}
                >
                  {days} hari
                </Link>
              );
            })}
          </nav>
        </div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-3">
          {windowLabel} · pembanding {range} hari sebelumnya
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Kunjungan" value={nomor(overview.visits30)} note={`page_view, ${windowLabel}`} tone="blue" />
        <Kpi label="Sesi" value={nomor(overview.sessions30)} note={`rata-rata ${(overview.sessions30 / range).toFixed(0)} sesi / hari`} />
        <Kpi label="Kontak masuk" value={nomor(overview.leads30)} note={`${nomor(overview.deals30)} deal tercatat`} tone="orange" />
        <Kpi label="Konversi kontak" value={persen(overview.conversion)} note="kontak / kunjungan" tone="orange" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <SectionCard
          title="Trafik harian"
          note={`Kunjungan halaman, ${windowLabel}`}
          action={<span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-3">page_view</span>}
        >
          <div className="px-3 pb-3 pt-4">
            <AreaChart data={overview.daily} />
          </div>
        </SectionCard>

        <SectionCard title="Funnel" note={windowLabel}>
          <ol className="space-y-3 p-4">
            {overview.funnel.map((step, i) => {
              const prev = overview.funnel[i - 1]?.total ?? step.total;
              const rate = prev ? (step.total / prev) * 100 : 100;
              return (
                <li key={step.type}>
                  <div className="flex items-baseline justify-between text-[12px]">
                    <span className="font-medium">{step.label}</span>
                    <span className="font-mono text-[11.5px]">{nomor(step.total)}</span>
                  </div>
                  <div className="mt-1 h-6 w-full overflow-hidden rounded-[3px] bg-subtle">
                    <div
                      className="flex h-full items-center justify-end rounded-[3px] pr-2 font-mono text-[9px] text-white"
                      style={{
                        width: `${Math.max(8, (step.total / funnelBase) * 100)}%`,
                        background: i === 0 ? "#1d6fa8" : i === 1 ? "#3592d4" : i === 2 ? "#56b0ec" : "#ea6c1f",
                      }}
                    >
                      {i > 0 ? `${rate.toFixed(0)}%` : ""}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-ink-3">
            Persentase kecil di dalam batang adalah konversi dari langkah sebelumnya.
          </p>
        </SectionCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <SectionCard title="Sumber trafik" note={`referrer, page_view ${windowLabel}`}>
          <div className="p-4"><BarList items={overview.referrers} /></div>
        </SectionCard>
        <SectionCard title="Perangkat" note={`page_view ${windowLabel}`}>
          <div className="p-4"><Donut items={overview.devices} /></div>
        </SectionCard>
        <SectionCard title="Negara" note={`page_view ${windowLabel}`}>
          <div className="p-4"><BarList items={overview.countries} accent="#f5a623" /></div>
        </SectionCard>
      </div>

      <div className="mt-6">
        <SectionCard
          title="Situs paling ramai"
          note={windowLabel}
          action={<Link href="/dashboard/situs" className="text-[12px] font-semibold text-blue-deep hover:underline">Semua situs →</Link>}
        >
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Situs</th>
                  <th>Kunjungan</th>
                  <th>Kontak</th>
                  <th>Konversi</th>
                  <th className="w-[180px]">Porsi</th>
                </tr>
              </thead>
              <tbody>
                {overview.topSites.map((site, i) => (
                  <tr key={site.slug}>
                    <td className="font-mono text-[11px] text-ink-3">{String(i + 1).padStart(2, "0")}</td>
                    <td>
                      <p className="font-medium">{site.name}</p>
                      <p className="font-mono text-[10.5px] text-ink-3">{site.slug}.kodelokal.store</p>
                    </td>
                    <td className="font-mono text-[12px]">{nomor(site.visits)}</td>
                    <td className="font-mono text-[12px]">{nomor(site.leads)}</td>
                    <td className="font-mono text-[12px]">{persen(site.conversion)}</td>
                    <td>
                      <div className="h-1.5 w-full rounded-full bg-subtle">
                        <div className="h-full rounded-full bg-blue" style={{ width: `${(site.visits / maxVisits) * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    </>
  );
}
