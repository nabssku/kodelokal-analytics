import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-orange">404 / tidak tercatat</p>
      <h1 className="mt-4 text-[34px] font-extrabold tracking-tight">Halaman ini tidak ada.</h1>
      <p className="mt-3 max-w-[40ch] text-[14px] leading-relaxed text-ink-2">
        Tautannya mungkin berubah. Kembali ke ringkasan atau landing page.
      </p>
      <div className="mt-7 flex gap-3">
        <Link href="/dashboard" className="btn btn-primary">Dashboard</Link>
        <Link href="/" className="btn btn-ghost">Landing</Link>
      </div>
    </main>
  );
}