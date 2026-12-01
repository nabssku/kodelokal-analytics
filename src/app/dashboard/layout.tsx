import Link from "next/link";
import { redirect } from "next/navigation";
import { AnalyticsNav } from "@/components/analytics-nav";
import { currentUser, demoMode } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/api/auth/login?returnTo=/dashboard");
  const demo = demoMode();

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[236px_1fr]">
      <aside className="hidden bg-[#0b1a2a] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="border-b border-[#ffffff14] px-5 py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/brand/icon-256.png" alt="" width={28} height={28} className="rounded-[5px]" />
            <span className="flex flex-col leading-tight text-white">
              <span className="text-[13.5px] font-bold">KodeLokal</span>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#7f9db8]">Analytics</span>
            </span>
          </Link>
        </div>
        <div className="flex-1 p-3">
          <p className="px-3 pb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#7f9db8]">Dashboard</p>
          <AnalyticsNav />
          <p className="px-3 pb-2 pt-6 font-mono text-[9px] uppercase tracking-[0.14em] text-[#7f9db8]">Publik</p>
          <Link href="/" className="block rounded-[5px] px-3 py-2 text-[13px] text-[#a8c2d8] hover:bg-[#ffffff0f] hover:text-white">
            Landing page
          </Link>
        </div>
        <div className="border-t border-[#ffffff14] p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1d6fa8] font-mono text-[11px] text-white">
              {user.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold text-white">{user.name}</p>
              <p className="truncate text-[10.5px] text-[#7f9db8]">{user.email}</p>
            </div>
          </div>
          {!demo && <a href="/api/auth/logout" className="mt-3 block text-[11.5px] text-[#7f9db8] hover:text-white">Keluar</a>}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/dashboard" className="flex items-center gap-2">
              <img src="/brand/icon-256.png" alt="" width={24} height={24} className="rounded-[4px]" />
              <span className="text-[13px] font-bold">KodeLokal Analytics</span>
            </Link>
            <Link href="/" className="text-[11.5px] text-ink-3">Situs →</Link>
          </div>
          <div className="px-2 pb-2">
            <AnalyticsNav dark={false} />
          </div>
        </div>

        {demo && (
          <div className="border-b border-[#f6d9a8] bg-[#fdf6e9] px-4 py-2 text-[11.5px] text-[#8a5a09] lg:px-8">
            Mode demo: dashboard terbuka dengan data contoh. Setelah client SSO terdaftar, dashboard hanya bisa dibuka lewat login KodeLokal.
          </div>
        )}

        <div className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </div>
    </div>
  );
}