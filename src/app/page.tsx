import Link from "next/link";
import { AreaChart } from "@/components/charts";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { demoMode } from "@/lib/auth";
import { delta, nomor, persen } from "@/lib/format";
import { getOverview } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const overview = await getOverview();
  const demo = demoMode();
  const href = demo ? "/dashboard" : "/api/auth/login?returnTo=/dashboard";
  const growth = delta(overview.visits30, overview.visitsPrev);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#08131f] text-[#eef5fb]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.18]"
            style={{
              backgroundImage:
                "linear-gradient(#94c5eb33 1px, transparent 1px), linear-gradient(90deg, #94c5eb33 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
            aria-hidden
          />
          <div className="wrap relative grid gap-12 py-16 md:py-24 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#8fc4e8]">
                Internal · KodeLokal
              </p>
              <h1 className="mt-4 max-w-[16ch] text-[40px] font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-[52px]">
                Tahu angkanya, <span className="text-[#f5843d]">bukan cuma feeling.</span>
              </h1>
              <p className="mt-5 max-w-[46ch] text-[15px] leading-relaxed text-[#a8c2d8]">
                Semua situs portofolio dan klien KodeLokal diukur di satu tempat: kunjungan,
                sumber trafik, funnel sampai deal, dan event terbaru.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href={href} className="btn btn-accent h-11 px-5">Buka dashboard</a>
                <Link href="#metrik" className="btn h-11 border border-[#94c5eb40] px-5 text-[#eef5fb] hover:border-[#56b0ec]">
                  Lihat metrik
                </Link>
              </div>
              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#7f9db8]">
                30 hari terakhir · {nomor(overview.visits30)} kunjungan · {overview.devices ? nomor(overview.sessions30) : 0} sesi
              </p>
            </div>

            <div className="rounded-lg border border-[#94c5eb29] bg-[#0f2033] p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)]">
              <div className="flex items-center justify-between border-b border-[#94c5eb24] pb-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7f9db8]">Kunjungan / hari</p>
                  <p className="mt-1 font-mono text-[26px] leading-none">{nomor(overview.daily[overview.daily.length - 1]?.visits ?? 0)}</p>
                </div>
                <span className={`badge ${growth >= 0 ? "badge-ok" : "badge-danger"} border-transparent`}>
                  {growth >= 0 ? "▲" : "▼"} {persen(Math.abs(growth))} vs 30 hari lalu
                </span>
              </div>
              <div className="mt-4 rounded-md bg-[#fafbfd] p-3">
                <AreaChart data={overview.daily} height={200} />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#94c5eb24] pt-3">
                {[
                  ["Kontak", overview.leads30],
                  ["Deal", overview.deals30],
                  ["Konversi", null],
                ].map(([label, value]) => (
                  <div key={String(label)}>
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#7f9db8]">{label}</p>
                    <p className="mt-1 font-mono text-[16px]">{value === null ? persen(overview.conversion) : nomor(Number(value))}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="metrik" className="wrap py-16">
          <div className="section-rule mb-8">
            <div>
              <p className="eyebrow">Yang diukur</p>
              <h2 className="mt-2 text-[26px] font-bold tracking-tight sm:text-[32px]">Dari kunjungan sampai deal</h2>
            </div>
            <a href={href} className="text-[13px] font-semibold text-blue-deep hover:underline">Buka dashboard →</a>
          </div>
          <div className="grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
            {[
              ["Trafik per situs", "Kunjungan 30 hari untuk tiap domain, dengan sparkline dan konversi kontak."],
              ["Klien & retainer", "Status kerja sama, nilai retainer bulanan, dan situs yang dikelola."],
              ["Funnel & event", "Kunjungan → lihat proyek → hubungi → deal, plus tabel event mentah terbaru."],
            ].map(([title, text], i) => (
              <div key={title} className="bg-surface p-6">
                <span className="font-mono text-[11px] text-orange">0{i + 1}</span>
                <h3 className="mt-3 text-[15px] font-bold">{title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="cara-kerja" className="border-y border-line bg-surface">
          <div className="wrap grid gap-10 py-14 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <p className="eyebrow">Cara kerja</p>
              <h2 className="mt-2 text-[26px] font-bold tracking-tight sm:text-[32px]">Satu event, satu baris.</h2>
              <p className="mt-3 max-w-[44ch] text-[14px] leading-relaxed text-ink-2">
                Setiap kunjungan dicatat sebagai event di Neon Postgres: situs, halaman, sumber,
                perangkat, dan negara. Angka di dashboard dihitung langsung dari tabel itu, bukan
                disimpan sebagai rekap manual.
              </p>
            </div>
            <div className="rounded-md border border-line bg-elevated p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">events · contoh baris</p>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-ink-2">{`site      perpus.kodelokal.store
event     page_view
path      /katalog
referrer  google
device    mobile
country   ID`}</pre>
            </div>
          </div>
        </section>

        <section className="wrap py-14">
          <div className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-7 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[20px] font-bold tracking-tight">Dashboard-nya di balik SSO.</h2>
              <p className="mt-1.5 text-[13px] text-ink-2">Hanya tim KodeLokal yang perlu melihat angka mentah.</p>
            </div>
            <a href={href} className="btn btn-primary shrink-0">Masuk ke dashboard →</a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}