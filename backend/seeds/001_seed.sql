-- =============================================================================
-- Digimart Multi-Vendor Marketplace — Seed Data Awal (Idempoten)
-- =============================================================================

BEGIN;

INSERT INTO app_versions (id, version_code, latest_version, apk_url, is_force_update, changelog)
VALUES (
  'ver_1',
  1,
  '1.0.0',
  'https://cdn.digimart.example.com/releases/digimart-v1.0.0.apk',
  FALSE,
  'Rilis perdana MVP Digimart Multi-Vendor.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, google_id, email, name, avatar_url, role, password_hash) VALUES
  ('user_1', 'google-oauth-1001', 'rafi.buyer@gmail.com', 'Rafi Pratama', 'https://ui-avatars.com/api/?name=Rafi+Pratama&background=2563EB&color=fff', 'SELLER', '932f211909828a30d20d03cab8f66276:cb322dc83f245866a5924a51c3640e85303876b301a0b8ddd484658162902c75604e7ac08b702eddd3fc016e9f1ef1b8a041aa2e9e847912a73dcbd2e5c8ee32'),
  ('user_2', 'google-oauth-1002', 'pustaka.edu@gmail.com', 'Pustaka Edu', 'https://ui-avatars.com/api/?name=Pustaka+Edu&background=1E293B&color=fff', 'SELLER', '932f211909828a30d20d03cab8f66276:cb322dc83f245866a5924a51c3640e85303876b301a0b8ddd484658162902c75604e7ac08b702eddd3fc016e9f1ef1b8a041aa2e9e847912a73dcbd2e5c8ee32'),
  ('user_3', 'google-oauth-1003', 'devkreatif@gmail.com', 'DevKreatif Studio', 'https://ui-avatars.com/api/?name=DevKreatif&background=0F172A&color=fff', 'SELLER', '932f211909828a30d20d03cab8f66276:cb322dc83f245866a5924a51c3640e85303876b301a0b8ddd484658162902c75604e7ac08b702eddd3fc016e9f1ef1b8a041aa2e9e847912a73dcbd2e5c8ee32'),
  ('admin_1', 'google-oauth-admin', 'admin.digimart@gmail.com', 'Super Admin', 'https://ui-avatars.com/api/?name=Super+Admin&background=2563EB&color=fff', 'ADMIN', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO stores (id, user_id, name, slug, description, logo_url, bank_info, balance) VALUES
  (
    'store_1',
    'user_1',
    'Rafi Digital Lab',
    'rafi-digital-lab',
    'Menyediakan script otomasi, prompt AI siap pakai, dan tools produktivitas.',
    'https://ui-avatars.com/api/?name=RD&background=2563EB&color=fff',
    '{"bank_name":"BCA","account_number":"1234567890","account_holder":"Rafi Pratama"}'::jsonb,
    185000
  ),
  (
    'store_2',
    'user_2',
    'Pustaka Anak & Edu',
    'pustaka-anak-edu',
    'Worksheet belajar anak, e-book edukasi, dan template kurikulum.',
    'https://ui-avatars.com/api/?name=PA&background=1E293B&color=fff',
    '{"bank_name":"BRI","account_number":"9988776655","account_holder":"Pustaka Edu"}'::jsonb,
    420000
  ),
  (
    'store_3',
    'user_3',
    'DevKreatif Studio',
    'devkreatif-studio',
    'Aplikasi Android utilitas (.apk), source script, dan UI template.',
    'https://ui-avatars.com/api/?name=DK&background=0F172A&color=fff',
    '{"bank_name":"Mandiri","account_number":"1122334455","account_holder":"DevKreatif Studio"}'::jsonb,
    310000
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, name) VALUES
  ('all', 'Semua'),
  ('pdf', 'PDF & E-Book'),
  ('worksheet', 'Worksheet'),
  ('apk', 'Aplikasi (.apk)'),
  ('script', 'Script'),
  ('prompt', 'Prompter'),
  ('template', 'Template')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, store_id, category_id, title, description, price, file_format, file_size_mb, file_key, preview_urls, is_active, created_at) VALUES
  (
    'prod_1',
    'store_2',
    'worksheet',
    'Worksheet Kisah 25 Nabi & Aktivitas Anak (PDF)',
    'Berisi 45 halaman aktivitas mewarnai, teka-teki ringan, dan ringkasan kisah nabi untuk anak usia 5-9 tahun. Siap cetak ukuran A4.',
    35000,
    'PDF',
    12.4,
    'stores/store_2/worksheet-kisah-nabi.pdf',
    '["https://picsum.photos/seed/worksheet1/800/600","https://picsum.photos/seed/worksheet2/800/600"]'::jsonb,
    TRUE,
    '2026-12-01T08:00:00Z'
  ),
  (
    'prod_2',
    'store_3',
    'apk',
    'Kasir Offline UMKM Ringan v2.1 (.apk)',
    'Aplikasi kasir Android ringan tanpa langganan bulanan. Mendukung cetak struk Bluetooth thermal 58mm dan ekspor laporan CSV.',
    75000,
    'APK',
    18.2,
    'stores/store_3/kasir-umkm-v2.1.apk',
    '["https://picsum.photos/seed/apk1/800/600"]'::jsonb,
    TRUE,
    '2026-12-03T10:30:00Z'
  ),
  (
    'prod_3',
    'store_1',
    'script',
    'Script Python Auto-Rekap Invoice & PDF Parser',
    'Script Python modular untuk mengekstrak data invoice PDF ke Excel/CSV secara batch. Lengkap dengan README instalasi.',
    60000,
    'SCRIPT',
    2.1,
    'stores/store_1/auto-rekap-invoice-script.zip',
    '["https://picsum.photos/seed/script1/800/600"]'::jsonb,
    TRUE,
    '2026-12-05T14:15:00Z'
  ),
  (
    'prod_4',
    'store_1',
    'prompt',
    '150+ Master Prompter Copywriting & Riset Produk',
    'Kumpulan prompt terstruktur untuk ChatGPT, Claude, dan Gemini khusus riset pasar, landing page, serta skrip konten pendek.',
    29000,
    'PROMPT',
    0.8,
    'stores/store_1/master-prompter-pack.txt',
    '["https://picsum.photos/seed/prompt1/800/600"]'::jsonb,
    TRUE,
    '2026-12-06T09:00:00Z'
  ),
  (
    'prod_5',
    'store_2',
    'pdf',
    'E-Book Panduan Keuangan Freelancer Indonesia',
    'Panduan praktis mengelola arus kas, pajak, dan dana darurat untuk pekerja lepas dan kreator digital.',
    45000,
    'PDF',
    6.5,
    'stores/store_2/keuangan-freelancer.pdf',
    '["https://picsum.photos/seed/ebook1/800/600"]'::jsonb,
    TRUE,
    '2026-12-07T11:20:00Z'
  ),
  (
    'prod_6',
    'store_3',
    'template',
    'Template Notion Project & Keuangan Toko Digital',
    'Template siap duplikasi untuk melacak stok aset digital, kalender rilis, dan pencatatan omzet bulanan.',
    40000,
    'TEMPLATE',
    1.5,
    'stores/store_3/notion-store-template.zip',
    '["https://picsum.photos/seed/template1/800/600"]'::jsonb,
    TRUE,
    '2026-12-08T16:45:00Z'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO priority_packages (id, name, duration_days, price, description) VALUES
  ('pkg_7', 'Paket Prioritas 7 Hari', 7, 50000, 'Tampil di Carousel Slider utama aplikasi selama 7 hari penuh.'),
  ('pkg_30', 'Paket Prioritas 30 Hari', 30, 150000, 'Tampil di Carousel Slider utama aplikasi selama 30 hari (lebih hemat).')
ON CONFLICT (id) DO NOTHING;

INSERT INTO priority_subscriptions (id, store_id, title, banner_url, target_product_id, start_date, end_date, status) VALUES
  ('prio_1', 'store_2', 'Promo Worksheet Anak Siap Cetak', 'https://picsum.photos/seed/banner1/1200/500', 'prod_1', '2026-12-01T00:00:00Z', '2026-12-31T23:59:59Z', 'ACTIVE'),
  ('prio_2', 'store_3', 'Aplikasi Kasir Offline (.apk) Tanpa Langganan', 'https://picsum.photos/seed/banner2/1200/500', 'prod_2', '2026-12-01T00:00:00Z', '2026-12-31T23:59:59Z', 'ACTIVE'),
  ('prio_3', 'store_1', 'Paket Script Otomasi & 150+ Prompter AI', 'https://picsum.photos/seed/banner3/1200/500', 'prod_3', '2026-12-01T00:00:00Z', '2026-12-31T23:59:59Z', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO orders (id, buyer_id, product_id, store_id, amount, platform_fee, payment_method, status, payment_url, created_at, paid_at) VALUES
  ('ord_1001', 'user_1', 'prod_1', 'store_2', 35000, 0, 'QRIS', 'PAID', 'https://pay.example.com/qris/ord_1001', '2026-12-05T10:00:00Z', '2026-12-05T10:01:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO user_entitlements (id, user_id, product_id, order_id, granted_at) VALUES
  ('ent_1', 'user_1', 'prod_1', 'ord_1001', '2026-12-05T10:01:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO wallet_transactions (id, store_id, type, amount, description, status, created_at) VALUES
  ('wtx_1', 'store_1', 'CREDIT', 60000, 'Penjualan: Script Python Auto-Rekap Invoice', 'COMPLETED', '2026-12-06T12:00:00Z'),
  ('wtx_2', 'store_1', 'CREDIT', 125000, 'Penjualan: Paket Bundling Prompt & Script', 'COMPLETED', '2026-12-07T15:30:00Z'),
  ('wtx_3', 'store_2', 'WITHDRAW', 150000, 'Penarikan ke BRI (9988776655)', 'PENDING_WITHDRAW', '2026-12-09T09:15:00Z')
ON CONFLICT (id) DO NOTHING;

COMMIT;
