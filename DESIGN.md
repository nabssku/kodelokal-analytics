# DESIGN — KodeLokal Analytics

Arah: **instrumen ukur** — padat, presisi, angka mono besar, garis tipis seperti panel alat.
Bukan dashboard SaaS ungu; warna tetap milik brand KodeLokal.

## 1. Prinsip

1. Angka adalah tokoh utama: mono, tabular, ukuran besar; label kecil uppercase.
2. Grafik hanya SVG server-rendered; tanpa animasi masuk, tanpa library chart client.
3. Warna data dibatasi: biru (trafik), oranye (konversi/deal), abu (pembanding).
4. Panel gelap hanya untuk navigasi dan hero; konten tetap terang agar tabel mudah dibaca.
5. Tidak ada donut 3D, gauge, atau kartu KPI berbayang tebal.

## 2. Token

Sama dengan `BRAND.md`:

| Peran | Nilai |
|---|---|
| Kanvas | `#fafbfd` |
| Panel gelap | `#0b1a2a` (sidebar), `#08131f` (hero) |
| Teks terang | `#eef5fb` / `#a8c2d8` / `#7f9db8` |
| Biru data | `#1d6fa8`, `#3592d4`, `#56b0ec`, `#8fc4e8` |
| Aksen konversi | `#ea6c1f`, `#f5a623` |
| Garis | `#dce8f3` |
| Radius | 5–10 px; tidak ada pill kecuali filter tipe event |

Font: Plus Jakarta Sans (teks/heading), JetBrains Mono (semua angka, label teknis, kode).

## 3. Tata letak

- Landing: hero gelap 2 kolom dengan grafik area di panel `#0f2033`; strip metrik; tiga kartu penjelasan; contoh baris event; CTA.
- Dashboard: sidebar gelap 236 px; konten 1 kolom dengan grid KPI 2/4 kolom.
- Ringkasan: KPI → grafik 1.55fr + funnel 1fr → tiga panel (sumber, perangkat, negara) → tabel situs.
- Tabel: header mono 11 px, sel 12 px, angka rata kanan.
- Breakpoint 640 / 1024 / 1280 px.

## 4. Komponen

- `Kpi`: label mono, nilai mono 26 px, catatan 11.5 px.
- `SectionCard`: judul + catatan + aksi, garis bawah header.
- `AreaChart`: SVG 760×220, grid 5 garis, label tanggal tiap 6 hari, titik terakhir oranye.
- `BarList`: batang proporsional 6 px.
- `Donut`: komposisi perangkat dengan label persen tengah.
- `AnalyticsNav`: sidebar gelap, item aktif diberi penanda titik oranye.
- Badge status: ok/warn/danger dari token yang sama dengan app lain.

## 5. Aksesibilitas

- Setiap grafik punya `role="img"` + `aria-label` berisi total.
- Tabel memakai header scoped; filter adalah tautan (bisa diakses keyboard).
- Kontras teks pada panel gelap ≥ 4.5:1.
- Fokus outline biru 2 px; tidak ada informasi yang hanya disampaikan lewat warna.

## 6. Antislop (v4.0.1)

Mode *during*. Tidak memakai gradien biru-ungu, orb blur, glassmorphism berlapis, atau angka karangan:
semua metrik dihitung dari tabel `events` (seed demo dilabeli di README). Installer tidak bisa
jalan non-TTY; aturan dibaca dari `antislop/` dan diterapkan manual.