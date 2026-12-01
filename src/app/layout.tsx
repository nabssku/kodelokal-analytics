import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://analytics.kodelokal.store";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "KodeLokal Analytics — Trafik portofolio & klien",
    template: "%s · KodeLokal Analytics",
  },
  description:
    "Dashboard internal KodeLokal: trafik tiap situs portofolio, klien, funnel, dan event. Data dari Neon Postgres.",
  keywords: ["analytics", "dashboard internal", "trafik website", "portofolio", "KodeLokal"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    siteName: "KodeLokal Analytics",
    title: "KodeLokal Analytics — Tahu angkanya, bukan cuma feeling",
    description: "Trafik portofolio, klien, funnel, dan event dalam satu dashboard internal.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "KodeLokal Analytics" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "KodeLokal Analytics",
    description: "Dashboard internal trafik portofolio dan klien KodeLokal.",
    images: ["/og.png"],
  },
  icons: {
    icon: [{ url: "/brand/icon-256.png", sizes: "256x256", type: "image/png" }],
    apple: [{ url: "/brand/apple-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#08131f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "KodeLokal Analytics",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: siteUrl,
    description: "Dashboard internal trafik portofolio dan klien KodeLokal.",
    publisher: { "@type": "Organization", name: "KodeLokal", url: "https://kodelokal.store" },
  };
  return (
    <html lang="id" className={`${sans.variable} ${mono.variable}`}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}