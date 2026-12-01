export function PageHead({
  eyebrow,
  title,
  note,
  right,
}: {
  eyebrow: string;
  title: string;
  note?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1.5 text-[26px] font-bold tracking-tight sm:text-[30px]">{title}</h1>
        {note && <p className="mt-1 text-[12.5px] text-ink-3">{note}</p>}
      </div>
      {right}
    </div>
  );
}

export function Kpi({
  label,
  value,
  note,
  tone = "neutral",
}: {
  label: string;
  value: string;
  note: string;
  tone?: "neutral" | "blue" | "orange";
}) {
  const color = tone === "orange" ? "text-orange-deep" : tone === "blue" ? "text-blue-deep" : "text-ink";
  return (
    <div className="card p-4">
      <p className="eyebrow">{label}</p>
      <p className={`mt-2 font-mono text-[26px] leading-none tracking-tight ${color}`}>{value}</p>
      <p className="mt-2 text-[11.5px] leading-snug text-ink-3">{note}</p>
    </div>
  );
}

export function SectionCard({
  title,
  note,
  children,
  action,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-[13.5px] font-bold">{title}</h2>
          {note && <p className="mt-0.5 text-[11px] text-ink-3">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}