import Link from "next/link";
import { demoMode } from "@/lib/auth";

export function SiteHeader() {
  const demo = demoMode();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-sm">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <img src="/brand/icon-256.png" alt="" width={30} height={30} className="rounded-[6px]" />
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-bold tracking-tight">KodeLokal Analytics</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink-3">Internal dashboard</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-ink-2 md:flex" aria-label="Navigasi utama">
          <Link href="/#cara-kerja" className="hover:text-ink">Cara kerja</Link>
          <Link href="/#metrik" className="hover:text-ink">Metrik</Link>
        </nav>
        <a href={demo ? "/dashboard" : "/api/auth/login?returnTo=/dashboard"} className="btn btn-primary btn-sm">
          {demo ? "Buka dashboard" : "Masuk"} <span aria-hidden>→</span>
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="wrap flex flex-col gap-4 py-9 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <img src="/brand/icon-256.png" alt="" width={28} height={28} className="rounded-[5px]" />
          <p className="text-[12.5px] text-ink-2">
            KodeLokal Analytics · <span className="font-mono text-[11px]">analytics.kodelokal.store</span>
          </p>
        </div>
        <p className="text-[11.5px] text-ink-3">
          Data internal. Dashboard dilindungi SSO KodeLokal.
        </p>
      </div>
    </footer>
  );
}