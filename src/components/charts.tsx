import type { DailyPoint } from "@/lib/types";
import { nomor, tanggalPendek } from "@/lib/format";

/** Grafik area SVG tanpa library client. */
export function AreaChart({
  data,
  height = 220,
  label = "Kunjungan 30 hari terakhir",
}: {
  data: DailyPoint[];
  height?: number;
  label?: string;
}) {
  const width = 760;
  const pad = { top: 16, right: 12, bottom: 26, left: 44 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(10, ...data.map((d) => d.visits));
  const ceiling = Math.ceil(max / 50) * 50;
  const x = (i: number) => pad.left + (i / Math.max(1, data.length - 1)) * innerW;
  const y = (v: number) => pad.top + innerH - (v / ceiling) * innerH;

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.visits).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1).toFixed(1)},${pad.top + innerH} L${pad.left},${pad.top + innerH} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(ceiling * f));
  const last = data[data.length - 1];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${label}. Total ${nomor(data.reduce((s, d) => s + d.visits, 0))} kunjungan.`}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3592d4" stopOpacity="0.26" />
            <stop offset="1" stopColor="#3592d4" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="#dce8f3" strokeWidth="1" />
            <text x={pad.left - 8} y={y(t) + 3.5} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#627d98">
              {t >= 1000 ? `${(t / 1000).toFixed(1)}k` : t}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#areaFill)" />
        <path d={line} fill="none" stroke="#1d6fa8" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) =>
          i % 6 === 0 || i === data.length - 1 ? (
            <text key={d.date} x={x(i)} y={height - 8} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#627d98">
              {tanggalPendek(d.date)}
            </text>
          ) : null,
        )}
        <circle cx={x(data.length - 1)} cy={y(last.visits)} r="3.5" fill="#ea6c1f" />
        <circle cx={x(data.length - 1)} cy={y(last.visits)} r="7" fill="#ea6c1f" opacity="0.18" />
      </svg>
    </div>
  );
}

export function Sparkline({ values, accent = "#1d6fa8" }: { values: number[]; accent?: string }) {
  const max = Math.max(1, ...values);
  const w = 96;
  const h = 26;
  const path = values
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / Math.max(1, values.length - 1)) * w).toFixed(1)},${(h - (v / max) * (h - 4) - 2).toFixed(1)}`)
    .join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="shrink-0">
      <path d={path} fill="none" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

export function BarList({ items, accent = "#1d6fa8" }: { items: Array<{ name: string; total: number }>; accent?: string }) {
  const max = Math.max(1, ...items.map((i) => i.total));
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex items-baseline justify-between gap-3 text-[12px]">
            <span className="capitalize text-ink-2">{item.name}</span>
            <span className="font-mono text-[11.5px] text-ink">{nomor(item.total)}</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-subtle">
            <div className="h-full rounded-full" style={{ width: `${(item.total / max) * 100}%`, background: accent }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Donut({ items }: { items: Array<{ name: string; total: number }> }) {
  const total = items.reduce((s, i) => s + i.total, 0) || 1;
  const colors = ["#1d6fa8", "#3592d4", "#56b0ec", "#8fc4e8", "#f5a623"];
  let offset = 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-5">
      <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label="Komposisi perangkat">
        <circle cx="48" cy="48" r={r} fill="none" stroke="#edf5fc" strokeWidth="12" />
        {items.map((item, i) => {
          const len = (item.total / total) * c;
          const el = (
            <circle
              key={item.name}
              cx="48"
              cy="48"
              r={r}
              fill="none"
              stroke={colors[i % colors.length]}
              strokeWidth="12"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 48 48)"
            />
          );
          offset += len;
          return el;
        })}
        <text x="48" y="51" textAnchor="middle" fontSize="13" fontFamily="monospace" fill="#102a43">
          {Math.round(((items[0]?.total ?? 0) / total) * 100)}%
        </text>
      </svg>
      <ul className="space-y-1.5 text-[12px]">
        {items.map((item, i) => (
          <li key={item.name} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-sm" style={{ background: colors[i % colors.length] }} />
            <span className="capitalize text-ink-2">{item.name}</span>
            <span className="font-mono text-[11px] text-ink-3">{nomor(item.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}