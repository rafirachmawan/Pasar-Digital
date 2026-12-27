# Rencana Migrasi VPS & Strategi Anti-Limit Egress — Digimart (27-12-2026)

Dokumen ini menjadi panduan sebelum membeli VPS untuk **Digimart**, termasuk analisis risiko **egress** agar aplikasi tetap aman dan hemat biaya saat jumlah pengguna terus bertumbuh seperti Shopee.

---

## 1. Evaluasi VPS (SumoPod — Tencent Cloud Jakarta)

- **Region**: Jakarta (latensi rendah untuk pengguna Indonesia dan dekat dengan Neon Singapura `ap-southeast-1`).
- **OS**: Ubuntu Server 24.04 LTS 64-bit (stabil dan cocok untuk Node.js, PM2, Nginx, dan Certbot).
- **Perbandingan Paket**:

| Paket | Spesifikasi | Bandwidth / Traffic | Harga Promo | Kapan Dipilih |
|---|---|---|---|---|
| **Hemat (Cukup untuk Awal)** | 2 vCPU / 4 GB RAM / 60 GB | 1.54 TB (30 Mbps) | **Rp 54.000/bln** | Jika DB & file produk tetap di Neon (hanya menjalankan Backend Node.js + Web Admin statis). |
| **Lega (Siap Self-Host DB)** | 2 vCPU / 8 GB RAM / 100 GB | 3.07 TB (30 Mbps) | **Rp 111.000/bln** | Jika berencana menaruh **PostgreSQL + Redis + Backend + Web Admin** sekaligus di 1 VPS. *(Harga normal setelah promo -40%: Rp 185.000/bln).* |

> **Rekomendasi**: Ambil **Rp 54.000/bln (4 GB)** jika ingin hemat di awal, atau **Rp 111.000/bln (8 GB)** jika ingin ruang lega untuk self-host PostgreSQL nanti.

---

## 2. Analisis Kekhawatiran Egress (Titik Rawan & Perhitungan)

### A. Egress di VPS (`1.54 TB` – `3.07 TB / bln`) → **Aman**
- Data JSON API (beranda, produk, order, chat, dashboard) rata-rata hanya **10–30 KB / request**.
- **3.07 TB** ≈ **100 juta+ request API per bulan**.
- Jadi egress VPS **tidak akan habis** selama file besar tidak dikirim terus-menerus melewati server VPS.

### B. Egress di Penyimpanan File & Gambar (Neon Object Storage) → **Titik Rawan Utama**
- Yang paling cepat memakan kuota egress adalah:
  - Pembeli mengunduh produk digital (**PDF / APK / ZIP** ukuran `5–50 MB`).
  - Pengguna membuka Beranda & detail produk berulang kali (gambar sampul, banner, avatar).
- **Ilustrasi perhitungan**:
  - `1.000` download × `20 MB` = **20 GB egress**.
  - `10.000` download × `20 MB` = **200 GB egress**.
  - `50.000` download × `20 MB` = **1 TB egress**.

### C. Egress pada Endpoint `pdf-stream` (Storybook & Worksheet) → **Perlu Diperhatikan**
- Saat ini endpoint `GET /api/entitlements/:productId/pdf-stream` mengambil byte PDF dari storage lalu **mengirimkannya ulang melewati server backend**.
- Jika traffic pembaca PDF sangat tinggi, endpoint ini memakan **2x jalur data** (egress storage + egress VPS).

### D. Egress Database (Neon Postgres)
- Query data besar berulang kali (`SELECT *`, polling chat tiap 4–5 detik saat ribuan user aktif bersamaan) dapat meningkatkan egress database.

---

## 3. Strategi Anti-Limit Egress (Siap Skala Besar)

1. **Pindahkan Object Storage ke Cloudflare R2 (Egress = Rp 0 / Gratis Tanpa Batas)**
   - Cloudflare R2 kompatibel dengan S3 API (`@aws-sdk/client-s3` / presigned URL).
   - Berapa pun jumlah download PDF, APK, ZIP, maupun gambar produk → **tidak ada biaya egress storage**.
2. **Pasang Cloudflare CDN (Gratis) di Depan Domain**
   - Cache gambar sampul produk, banner, logo toko, dan aset statis Web Super Admin agar tidak membebani server berulang kali.
   - Bonus: proteksi dasar terhadap bot/DDoS dan SSL otomatis.
3. **Optimasi `pdf-stream` untuk Trafik Tinggi**
   - Saat berpindah ke Cloudflare R2, file PDF/gambar dapat dikirim langsung melalui **signed URL R2** (atau CDN) agar tidak membebani egress VPS.
4. **Optimasi Query & Polling**
   - Gunakan cache ringan / interval polling yang wajar pada chat.
   - Jika suatu saat tagihan egress **Neon Postgres** mulai tinggi, pindahkan database PostgreSQL ke dalam **VPS 8 GB** (egress internal backend ↔ database = **0**), sambil menyiapkan backup otomatis harian ke Cloudflare R2.

---

## 4. Rencana Implementasi Bertahap

### Fase 1 — Persiapan & Setup VPS (Saat Baru Beli)
- [ ] Siapkan **1 domain** (misal `api.domainanda.com` dan `admin.domainanda.com`).
- [ ] Aktifkan **UFW Firewall** di Ubuntu: hanya izinkan port `22` (SSH), `80` (HTTP), dan `443` (HTTPS). Tutup port `3000` dari akses publik.
- [ ] Install **Node.js LTS**, **PM2**, **Nginx**, dan **Certbot (SSL)** (atau hubungkan via **Cloudflare Proxy**).
- [ ] Clone repo → masuk `backend/` → isi `.env` produksi (`NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `MIDTRANS_*`, `GOOGLE_CLIENT_ID`, dll.).
- [ ] Jalankan backend dengan **PM2** (`pm2 start src/server.js --name digimart-api` + `pm2 save` + `pm2 startup`).
- [ ] Build & sajikan **Web Super Admin** (`admin/dist`) lewat Nginx dengan `VITE_API_URL=https://api.domainanda.com/api`.

### Fase 2 — Pengalihan Aplikasi Mobile & Payment Gateway
- [ ] Verifikasi `https://api.domainanda.com/api/health` → `200 OK`.
- [ ] Update **Notification URL (Webhook)** di dashboard **Midtrans** ke `https://api.domainanda.com/api/payments/midtrans-webhook`.
- [ ] Update URL produksi di `mobile/src/core/config/appConfig.ts` dan `mobile/eas.json`.
- [ ] Kirim perubahan ke HP pengguna via **EAS Update** (`eas update --branch preview`) — **tanpa perlu build APK ulang** jika tidak ada perubahan native.

### Fase 3 — Pengamanan Egress Saat User Mulai Ramai
- [ ] Buat bucket **Cloudflare R2** dan pindahkan storage upload (file produk, gambar preview, avatar, banner, chat, ulasan) dari Neon Object Storage ke R2.
- [ ] Optimalkan pembaca PDF/Worksheet agar memuat dari signed URL R2 (tidak membebani bandwidth VPS).
- [ ] Opsional: migrasi **PostgreSQL** ke VPS (gunakan paket 8 GB) dengan backup terjadwal harian (`pg_dump`) ke R2.

---

## 5. Checklist Keamanan Sebelum Go-Live
- [ ] HTTPS aktif penuh (redirect HTTP → HTTPS).
- [ ] `NODE_ENV=production` aktif (memastikan endpoint `simulate-pay` otomatis terblokir).
- [ ] Backup database rutin disiapkan (otomatis di Neon, atau cron `pg_dump` jika self-host).
- [ ] Kredensial Midtrans Production & `MIDTRANS_IRIS_API_KEY` diisi hanya di `.env` server (tidak pernah di-commit ke GitHub).
