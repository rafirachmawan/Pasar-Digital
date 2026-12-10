# Rencana Pengembangan & Migrasi ke Backend Produksi / VPS

Dokumen ini sejajar dengan [prd.md](file:///d:/Rafi/Project/Pasar%20Digital%20Mobile%20App/prd.md) sebagai _checklist_ eksekusi bertahap. Setiap item yang sudah dikerjakan akan ditandai `[x]`.

**Keterangan Status:**

- `[x]` Sudah selesai dikerjakan
- `[ ]` Belum dikerjakan

---

## Fase 0 — Fondasi FE, Web Admin, & BE Dummy (Selesai)

- [x] Menyusun [prd.md](file:///d:/Rafi/Project/Pasar%20Digital%20Mobile%20App/prd.md) (multi-vendor digital marketplace: PDF, _worksheet_, `.apk`, _script_, _prompter_, _template_; Expo + TypeScript; siap Play Store & App Store).
- [x] Membangun Backend dummy modular (`backend/`) berbasis Node.js (`node:http`) dengan data terpusat di [dummy_db.js](file:///d:/Rafi/Project/Pasar%20Digital%20Mobile%20App/backend/src/core/dummy_db.js).
- [x] Membangun Aplikasi Mobile (`mobile/`) berbasis **Expo + TypeScript**:
  - [x] Login modern (`LoginScreen`), Beranda (`HomeScreen`) dengan Navbar, Search, Kategori, 3 Banner Auto-Slider, & Grid Produk responsif.
  - [x] Detail Produk (`ProductDetailScreen`) & Checkout (`CheckoutScreen` + simulasi bayar).
  - [x] Koleksi Saya (`LibraryScreen`) + permintaan _Temporary Signed URL_.
  - [x] Akun (`ProfileScreen`) & Kelola Toko (`OpenStoreScreen`, `SellerDashboardScreen`, `StoreProfileScreen`, `UploadProductScreen`, `WalletScreen`, `PriorityPromoScreen`).
  - [x] _Floating Bottom Tab Bar_ selaras warna putih-biru dengan animasi _spring_.
- [x] Membangun Web Dashboard Super Admin (`admin/`) berbasis **Vite + React + TypeScript**:
  - [x] Ringkasan metrik, Approval Withdraw, Moderasi Produk, Kelola Kategori, Paket Harga Prioritas, dan Versi `.apk`.

---

## Fase 1 — Desain Skema Database Pure PostgreSQL dari Nol (Lokal Sebelum VPS)

Tujuan: Mengganti penyimpanan _in-memory_ dengan database PostgreSQL nyata di laptop sebelum membeli VPS.

- [x] Menyiapkan PostgreSQL lokal dan konfigurasi `.env` (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`).
- [x] Membuat skema SQL dari nol (`backend/migrations/001_init.sql`) mencakup seluruh tabel inti:
  - [x] `users` (`id`, `google_id`, `email`, `name`, `avatar_url`, `role`, `created_at`)
  - [x] `stores` (`id`, `user_id`, `name`, `slug`, `description`, `logo_url`, `bank_info`, `balance`, `created_at`)
  - [x] `categories` (`id`, `name`)
  - [x] `products` (`id`, `store_id`, `category_id`, `title`, `description`, `price`, `file_format`, `file_size_mb`, `file_key`, `preview_urls`, `is_active`, `created_at`)
  - [x] `orders` (`id`, `buyer_id`, `product_id`, `store_id`, `amount`, `platform_fee`, `payment_method`, `status`, `payment_url`, `created_at`)
  - [x] `user_entitlements` (`id`, `user_id`, `product_id`, `order_id`, `granted_at`, dengan `UNIQUE(user_id, product_id)`)
  - [x] `wallet_transactions` (`id`, `store_id`, `type`, `amount`, `description`, `status`, `transfer_proof`, `created_at`)
  - [x] `priority_subscriptions` (`id`, `store_id`, `title`, `banner_url`, `target_product_id`, `start_date`, `end_date`, `status`)
  - [x] `priority_packages` & `app_versions`
- [x] Menambahkan _index_ untuk pencarian produk, filter kategori, dan query _entitlement_.
- [x] Membuat _seed_ data awal (`backend/seeds/001_seed.sql`) agar siap langsung dites oleh FE & Admin.

---

## Fase 2 — Upgrade Arsitektur Backend (`backend/`) ke Produksi

Tujuan: Seluruh logika bisnis tetap dikerjakan di BE dengan keamanan, transaksi atomik, dan kontrak endpoint JSON yang sama dengan FE.

- [ ] Memisahkan lapisan kode BE menjadi `routes → services → repositories` (menggunakan driver PostgreSQL `pg`).
- [x] Mengganti `demo-token-<userId>` dengan **JWT Auth** asli (`jsonwebtoken`) + _role guard_:
  - [x] Proteksi endpoint seller (`/api/stores/me/*`, `/api/products` POST, `/api/wallet/*`, `/api/priority/subscribe`).
  - [x] Proteksi endpoint Super Admin (`/api/admin/*`) khusus `role === 'ADMIN'` + halaman login di `admin/`.
- [x] Mengimplementasikan **Transaksi Atomik & Idempoten** di PostgreSQL (terhubung ke **Neon Postgres** via `pg`):
  - [x] Pembayaran `PAID`: `BEGIN ... COMMIT` + `SELECT ... FOR UPDATE` untuk mencatat `user_entitlements` dan menambah `stores.balance` 100% (mencegah saldo masuk 2x jika webhook ganda).
  - [x] Request _Withdraw_: pemotongan saldo atomik (`WHERE id = $1 AND balance >= $2`) untuk mencegah _double withdraw_.
  - [x] Approval/Reject _Withdraw_ oleh Admin secara atomik.
- [x] Menambahkan _scheduler/cron_ di BE untuk menonaktifkan `priority_subscriptions` yang melewati `end_date`.

---

## Fase 3 — Storage File Nyata & Payment Gateway Sandbox

Tujuan: Menghubungkan penyimpanan file digital dan pembayaran nyata sebelum rilis.

- [x] Mengimplementasikan penyimpanan file produk digital (PDF, `.apk`, _script_, _prompt_, `.zip` maks 50MB):
  - [x] Mode **Neon Object Storage (S3-compatible)** via `files-sdk` + *Temporary Signed Download URL* kedaluwarsa 5 menit pada bucket privat `uploads`.
- [ ] Mengintegrasikan Payment Gateway Sandbox (**Midtrans / Xendit / Duitku**) untuk QRIS & Virtual Account + verifikasi _signature webhook_ (tetap mempertahankan `simulate-pay` hanya saat `NODE_ENV=development`).

---

## Fase 4 — Penyempurnaan Frontend Expo (`mobile/`) untuk MVP Rilis

Tujuan: Melengkapi fitur MVP mobile yang belum terhubung ke _native device capabilities_.

- [ ] Menambahkan pengecekan versi `.apk` saat startup (`/api/app-version`) + _popup_ update di `mobile/`.
- [ ] Menambahkan halaman **Riwayat Pesanan** pembeli di `mobile/` + endpoint `GET /api/orders`.
- [ ] Mengganti input metadata upload dengan `expo-document-picker` (file produk asli) dan `expo-image-picker` (gambar preview & banner promosi).
- [ ] Mengimplementasikan unduh & buka file fisik ke HP di `LibraryScreen` menggunakan `expo-file-system` + `expo-sharing` / `expo-intent-launcher`.
- [ ] Menghubungkan Google OAuth asli (`@react-native-google-signin/google-signin` / `expo-auth-session`) dengan verifikasi token di BE.

---

## Fase 5 — Deployment ke VPS & Rilis Store

Tujuan: Memindahkan Backend + Database ke VPS produksi dan merilis aplikasi mobile.

- [ ] Menyiapkan `backend/` untuk produksi (PM2 atau Docker Compose).
- [ ] Menjalankan migrasi SQL PostgreSQL di VPS dan mengisi `.env` produksi.
- [ ] Mengatur **Nginx Reverse Proxy + SSL HTTPS** (domain API, misal `https://api.pasardigital.com`).
- [ ] Mengarahkan `EXPO_PUBLIC_API_URL` (`mobile/`) dan `VITE_API_URL` (`admin/`) ke domain VPS.
- [ ] Build aplikasi mobile via **EAS Build**: `.apk` (distribusi langsung), `.aab` (Google Play Store), dan `.ipa` (Apple App Store).
