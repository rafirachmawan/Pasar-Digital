# Product Requirements Document (PRD): Multi-Vendor Digital Marketplace

## 1. Ringkasan Produk
* **Konsep:** Aplikasi *marketplace* produk digital (PDF, *worksheet*, *e-book*, *template*, file `.apk`, *script*, *prompt/prompter*, dan aset digital lainnya) berbasis *multi-vendor*, di mana banyak toko dapat berjualan di dalam satu aplikasi dan pembeli mendapatkan akses unduhan permanen untuk setiap produk yang dibeli.
* **Platform & Tech Stack:** **Expo (React Native + TypeScript)** — ringan dikembangkan (*live preview* via Expo Go/Web) dengan distribusi awal Android (`.apk` via **EAS Build**), serta siap rilis ke **Google Play Store** (`.aab`) dan **Apple App Store** (`.ipa`) melalui konfigurasi `app.config.ts` & EAS Build tanpa perlu menulis ulang kode.
* **Model Monetisasi:**
  1. **Komisi Transaksi Platform (0% / Gratis):** Untuk tahap awal, developer **tidak mengambil potongan komisi** dari setiap transaksi penjualan toko. Seluruh hasil penjualan produk masuk 100% ke saldo toko *(catatan: biaya administrasi pihak ketiga dari Payment Gateway seperti QRIS/VA dapat dibebankan ke pembeli saat checkout).*
  2. **Toko Prioritas (Subscription):** Fokus monetisasi utama berupa paket langganan berbayar bagi toko agar banner/produknya tampil di *slider* halaman utama (Dashboard) tanpa perlu dicari lewat kata kunci.

---

## 2. Peran Pengguna (User Roles)
1. **Pembeli (Buyer):** Akun default setelah login Gmail. Bisa mencari produk, membeli, dan mengunduh/mengakses file produk digital yang sudah dibeli.
2. **Penjual (Seller / Toko):** Pembeli yang mengaktifkan fitur "Buka Toko". Bisa mengelola profil toko, mengunggah produk digital, memantau saldo, mengajukan penarikan dana (*withdraw*), dan membeli paket Toko Prioritas.
3. **Super Admin (Web Dashboard):** Pengelola aplikasi. Memverifikasi/memproses *withdraw* toko, memoderasi produk/toko, mengelola paket harga Prioritas, dan mengatur versi update `.apk`.

---

## 3. Alur Sistem Utama (System Flows)

### A. Alur Onboarding & Buka Toko
1. User membuka aplikasi dan klik **Masuk dengan Google (Gmail)**.
2. Sistem memverifikasi token Google OAuth, lalu membuat akun otomatis dengan role `BUYER`.
3. Untuk berjualan, user masuk ke menu **Profil > Buka Toko**.
4. User mengisi Nama Toko, Deskripsi, Logo, dan Data Rekening Bank/E-Wallet untuk pencairan dana.
5. Sistem mengubah status user agar memiliki akses **Dashboard Toko** di dalam aplikasi yang sama.

### B. Alur Pembelian & Akses File Produk (Entitlement)
1. Pembeli memilih produk (misal: *Worksheet Kisah Nabi*, *Script Otomasi*, *Paket Prompt AI*, atau aplikasi `.apk` di Toko A) dan klik **Beli Sekarang**.
2. Backend membuat data pesanan berstatus `PENDING` dan meminta *invoice* (QRIS / Virtual Account) ke Payment Gateway (Midtrans/Xendit/Duitku).
3. Pembeli menyelesaikan pembayaran.
4. Payment Gateway mengirim notifikasi otomatis (*Webhook*) ke Backend bahwa status pembayaran `PAID`.
5. Backend mengeksekusi 2 proses secara bersamaan (*atomic transaction*):
   * Mencatat hak akses permanen di tabel `user_entitlements` (`user_id` + `product_id` + `store_id`).
   * Menambahkan saldo ke dompet Toko A sebesar **100% harga produk** (tanpa potongan komisi platform).
6. Produk otomatis muncul di menu **Koleksi Saya** milik pembeli.
7. Saat pembeli klik **Download / Akses Produk**, Backend memverifikasi hak akses di `user_entitlements`, lalu menghasilkan **Temporary Signed URL** (kedaluwarsa dalam 5 menit) dari Cloudflare R2/AWS S3 agar file bisa diunduh dengan aman tanpa bisa disebar link-nya.

### C. Alur Pencairan Dana Toko (Withdraw)
1. Penjual membuka **Dashboard Toko > Saldo** dan klik **Tarik Dana**.
2. Penjual memasukkan nominal (minimal Rp50.000) dan mengonfirmasi rekening tujuan.
3. Sistem memotong saldo aktif penjual, memindahkannya ke status `PENDING_WITHDRAW`, dan mencatatnya di tabel transaksi dompet.
4. Super Admin melihat daftar permintaan *withdraw* di Web Admin, melakukan transfer manual (atau otomatis via Disbursement API), lalu mengubah status menjadi `COMPLETED` beserta bukti transfer.

### D. Alur Langganan Toko Prioritas (Dashboard Slider)
1. Penjual membuka **Dashboard Toko > Promosi Prioritas** dan memilih paket (misal: 7 Hari atau 30 Hari).
2. Penjual mengunggah gambar *banner* promosi dan memilih produk/toko yang dituju saat *banner* diklik.
3. Penjual membayar via QRIS/VA (atau potong saldo toko).
4. Setelah `PAID`, sistem mencatat `start_date` dan `end_date` di tabel `priority_subscriptions`.
5. Halaman Utama (Dashboard) aplikasi otomatis menarik daftar *banner* yang statusnya `ACTIVE` untuk ditampilkan di *Carousel Slider* paling atas.
6. *Cron Job* di server berjalan setiap jam untuk menonaktifkan status prioritas yang sudah melewati `end_date`.

### E. Alur Update Aplikasi (.apk)
1. Setiap kali aplikasi dibuka, aplikasi memanggil endpoint `/api/app-version`.
2. Jika versi di HP lebih lama dari `latest_version` di server, muncul *popup* **"Versi Baru Tersedia"** berisi tombol yang mengarahkan ke link download `.apk` terbaru.

---

## 4. Ruang Lingkup Fitur (MVP vs Fase 2)

| Modul | Fitur MVP (Wajib Rilis Pertama) | Fitur Fase 2 (Pengembangan Lanjutan) |
| :--- | :--- | :--- |
| **Autentikasi** | Login & Register via Google (Gmail). | — |
| **Dashboard Utama** | Slider Toko Prioritas, Pencarian Kata Kunci, Kategori Produk, Daftar Produk Terbaru. | Rekomendasi pintar, Filter harga & rating. |
| **Halaman Toko** | Profil toko, daftar produk milik toko tersebut. | Fitur *Follow* toko, Chat pembeli-penjual. |
| **Produk & File** | Upload produk digital (PDF, `.apk`, *script*, *prompt/prompter*, `.zip`; maks 50MB), tipe/format file, gambar preview, deskripsi, harga, download via Signed URL. | Dynamic Watermark PDF (email pembeli), Preview 2 halaman pertama gratis (PDF), *snippet* preview untuk *script*/*prompt*. |
| **Transaksi** | Checkout langsung (Beli Sekarang), QRIS & Virtual Account, Riwayat Pesanan. | Keranjang belanja (*Cart*) multi-toko, Voucher diskon. |
| **Keuangan Toko** | Riwayat uang masuk (100% tanpa potongan platform), Saldo aktif, Request Withdraw manual. | Auto-disbursement (transfer otomatis via API). |
| **Admin Panel (Web)** | Approval Withdraw, Kelola Kategori, Moderasi Produk, Kelola Versi `.apk`. | Analitik pendapatan lengkap, Manajemen laporan/komplain. |

---

## 5. Skema Database Inti (PostgreSQL)

| Nama Tabel | Kolom Utama | Fungsi |
| :--- | :--- | :--- |
| `users` | `id`, `google_id`, `email`, `name`, `avatar_url`, `role` | Menyimpan data seluruh pengguna. |
| `stores` | `id`, `user_id`, `name`, `slug`, `logo_url`, `bank_info`, `balance` | Data toko dan saldo aktif penjual. |
| `products` | `id`, `store_id`, `category_id`, `title`, `price`, `file_key`, `preview_urls`, `is_active` | Katalog produk digital (`file_key` mengarah ke path file di R2/S3). |
| `orders` | `id`, `buyer_id`, `product_id`, `store_id`, `amount`, `platform_fee` *(default 0)*, `status`, `payment_url` | Mencatat transaksi pembelian produk. Kolom `platform_fee` tetap disediakan dengan nilai default `0` untuk fleksibilitas di masa depan. |
| `user_entitlements` | `id`, `user_id`, `product_id`, `order_id`, `granted_at` | Kunci akses permanen pembeli untuk mengunduh/mengakses file produk digital. |
| `wallet_transactions` | `id`, `store_id`, `type` (`CREDIT`/`WITHDRAW`), `amount`, `status`, `created_at` | Buku besar (*ledger*) keluar-masuk uang toko. |
| `priority_subscriptions` | `id`, `store_id`, `banner_url`, `target_product_id`, `start_date`, `end_date`, `status` | Mengatur *slider* toko prioritas di dashboard utama. |
| `app_versions` | `id`, `version_code`, `apk_url`, `is_force_update`, `changelog` | Mengatur notifikasi update `.apk`. |

---

## 6. Rekomendasi Paket Teknis & Build untuk Expo + TypeScript
* **Build & Rilis Store:** **EAS Build** (`eas.json`) — mendukung *build* `.apk` (distribusi langsung), `.aab` (Google Play Store), dan `.ipa` (Apple App Store) dari satu codebase TypeScript.
* **Layout & Responsif:** `react-native-safe-area-context` + `useWindowDimensions` agar tampilan rapi di berbagai ukuran layar Android & iOS.
* **HTTP Client (API):** `axios` (mendukung *interceptor* token autentikasi, logging request/response saat `__DEV__`, dan progress download).
* **State & Server Cache:** `zustand` (state autentikasi/UI sederhana) atau `@tanstack/react-query` (caching & retry API).
* **Navigasi:** `expo-router` (berbasis file/tab yang rapi dan *type-safe* di TypeScript).
* **Google Login:** `@react-native-google-signin/google-signin` atau `expo-auth-session` (Google OAuth).
* **Slider Dashboard:** `react-native-reanimated-carousel` atau `FlatList` horizontal dengan paging.
* **Unduh & Buka File Produk:** `expo-file-system` + `expo-sharing` / `expo-intent-launcher` (untuk membuka PDF, `.apk`, *script*, atau file hasil unduhan lainnya).