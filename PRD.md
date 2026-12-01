# PRD — KodeLokal Analytics (Internal)

Produk: `analytics.kodelokal.store` · Pemilik: KodeLokal · Builder: Dimas (Backend)

## 1. Masalah

Trafik situs portofolio dan klien KodeLokal tersebar: sebagian di Google Analytics,
sebagian tidak terpasang sama sekali. Tim tidak punya satu tempat untuk menjawab:

- Situs mana yang paling banyak dikunjungi bulan ini?
- Dari mana asal pengunjung (organik, sosial, langsung)?
- Berapa yang berujung menghubungi dan menjadi deal?
- Klien mana yang masih aktif dan berapa nilai retainer-nya?

## 2. Tujuan

1. Satu dashboard internal untuk semua situs KodeLokal dan klien.
2. Metrik inti: kunjungan, sesi, kontak, deal, konversi.
3. Funnel empat langkah: kunjungan → lihat proyek → hubungi → deal.
4. Tabel klien dengan status kerja sama dan retainer.
5. Tabel event mentah untuk penelusuran.
6. Landing publik singkat; seluruh dashboard di balik SSO.

## 3. Pengguna

| Persona | Kebutuhan | Akses |
|---|---|---|
| Tim KodeLokal | Melihat performa portofolio & klien | Dashboard + SSO (`app_role: admin/member`) |
| Calon klien | Tahu apa yang diukur | Landing publik |

## 4. Ruang lingkup (MVP)

### Publik
- Landing singkat: ringkasan angka 30 hari, penjelasan metrik, cara data dikumpulkan.
- Tanpa tabel detail, tanpa data mentah.

### Dashboard (SSO)
- Ringkasan: kunjungan, sesi, kontak, konversi, grafik harian 30 hari, funnel, sumber trafik, perangkat, negara, situs teratas.
- Situs: semua situs dengan kategori, klien, tanggal live, kunjungan, kontak, konversi, event terakhir.
- Klien: status, industri, kontak, sejak, retainer, jumlah situs, total retainer aktif.
- Event: 80 event terbaru, filter situs + tipe event (`page_view`, `project_view`, `contact`, `deal`).

## 5. Model data (Neon Postgres, database `analytics`)

```
clients(id, slug unique, name, industry, contact_name, contact_email,
        status, since, retainer, notes, created_at)
sites(id, slug unique, name, domain, category, status, launched_at,
      client_id→clients, created_at)
events(id bigserial, site_id→sites, event_type, path, referrer,
       country, device, session_id, created_at)
index: events(created_at), events(event_type), events(site_id)
```

## 6. Aturan metrik

- Jendela utama: 30 hari terakhir (`current_date - interval '29 days'`).
- Kunjungan = `count(*) where event_type = 'page_view'`.
- Sesi = `count(distinct session_id)`.
- Konversi kontak = `contact / page_view`.
- Perbandingan periode: 30 hari sebelumnya (hari 30–59).
- Angka tidak di-precompute; dihitung saat request agar selalu konsisten dengan tabel event.

## 7. Non-fungsional

- Next.js 16 + TypeScript, halaman data render dinamis.
- Responsif 360–1440 px; tabel bisa di-scroll horizontal di mobile.
- SEO untuk landing saja; dashboard di-disallow di robots.
- JSON-LD `WebApplication`; OG/Twitter card 1200×630.
- Grafik SVG server-rendered tanpa library client (bundle kecil, tetap terbaca tanpa JS).

## 8. Di luar lingkup

- Pengumpulan event otomatis (script tracker per situs) — data masuk lewat tabel `events`.
- Autentikasi per klien, ekspor PDF/CSV, alert otomatis, atribusi multi-touch.
- Billing/pembayaran retainer.

## 9. Ukuran keberhasilan

- Satu layar menjawab "situs mana yang tumbuh dan dari mana trafiknya".
- Dashboard terbuka < 2 detik pada data 12 ribu event.
- Filter event mengembalikan baris yang tepat tanpa error.