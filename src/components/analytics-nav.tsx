"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", label: "Ringkasan" },
  { href: "/dashboard/situs", label: "Situs" },
  { href: "/dashboard/klien", label: "Klien" },
  { href: "/dashboard/event", label: "Event" },
];

export function AnalyticsNav({ dark = true }: { dark?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="Navigasi dashboard">
      {items.map((item) => {
        const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
        const base = "flex shrink-0 items-center justify-between gap-3 rounded-[5px] px-3 py-2 text-[13px] font-medium transition-colors";
        const style = dark
          ? active
            ? "bg-[#1d6fa8]/45 text-white"
            : "text-[#a8c2d8] hover:bg-[#ffffff0f] hover:text-white"
          : active
            ? "bg-subtle text-ink"
            : "text-ink-2 hover:bg-elevated hover:text-ink";
        return (
          <Link key={item.href} href={item.href} className={`${base} ${style}`} aria-current={active ? "page" : undefined}>
            {item.label}
            {active && <span className="h-1.5 w-1.5 rounded-full bg-orange" aria-hidden />}
          </Link>
        );
      })}
    </nav>
  );
}