/**
 * Centralized in-memory dummy database aligned with prd.md Section 5.
 * Edit data here while developing the frontend; replace with PostgreSQL queries later.
 */

export const db = {
  appVersion: {
    id: 'ver_1',
    version_code: 1,
    latest_version: '1.0.0',
    apk_url: 'https://cdn.pasardigital.example.com/releases/pasar-digital-v1.0.0.apk',
    is_force_update: false,
    changelog: 'Rilis perdana MVP Pasar Digital Multi-Vendor.',
  },

  users: [
    {
      id: 'user_1',
      google_id: 'google-oauth-1001',
      email: 'rafi.buyer@gmail.com',
      name: 'Rafi Pratama',
      avatar_url: 'https://ui-avatars.com/api/?name=Rafi+Pratama&background=0F766E&color=fff',
      role: 'SELLER', // Sudah membuka toko agar bisa demo fitur Buyer & Seller sekaligus
    },
    {
      id: 'user_2',
      google_id: 'google-oauth-1002',
      email: 'pustaka.edu@gmail.com',
      name: 'Pustaka Edu',
      avatar_url: 'https://ui-avatars.com/api/?name=Pustaka+Edu&background=1E293B&color=fff',
      role: 'SELLER',
    },
    {
      id: 'user_3',
      google_id: 'google-oauth-1003',
      email: 'devkreatif@gmail.com',
      name: 'DevKreatif Studio',
      avatar_url: 'https://ui-avatars.com/api/?name=DevKreatif&background=0F172A&color=fff',
      role: 'SELLER',
    },
  ],

  stores: [
    {
      id: 'store_1',
      user_id: 'user_1',
      name: 'Rafi Digital Lab',
      slug: 'rafi-digital-lab',
      description: 'Menyediakan script otomasi, prompt AI siap pakai, dan tools produktivitas.',
      logo_url: 'https://ui-avatars.com/api/?name=RD&background=0F766E&color=fff',
      bank_info: {
        bank_name: 'BCA',
        account_number: '1234567890',
        account_holder: 'Rafi Pratama',
      },
      balance: 185000,
    },
    {
      id: 'store_2',
      user_id: 'user_2',
      name: 'Pustaka Anak & Edu',
      slug: 'pustaka-anak-edu',
      description: 'Worksheet belajar anak, e-book edukasi, dan template kurikulum.',
      logo_url: 'https://ui-avatars.com/api/?name=PA&background=1E293B&color=fff',
      bank_info: {
        bank_name: 'BRI',
        account_number: '9988776655',
        account_holder: 'Pustaka Edu',
      },
      balance: 420000,
    },
    {
      id: 'store_3',
      user_id: 'user_3',
      name: 'DevKreatif Studio',
      slug: 'devkreatif-studio',
      description: 'Aplikasi Android utilitas (.apk), source script, dan UI template.',
      logo_url: 'https://ui-avatars.com/api/?name=DK&background=0F172A&color=fff',
      bank_info: {
        bank_name: 'Mandiri',
        account_number: '1122334455',
        account_holder: 'DevKreatif Studio',
      },
      balance: 310000,
    },
  ],

  categories: [
    { id: 'all', name: 'Semua' },
    { id: 'pdf', name: 'PDF & E-Book' },
    { id: 'worksheet', name: 'Worksheet' },
    { id: 'apk', name: 'Aplikasi (.apk)' },
    { id: 'script', name: 'Script' },
    { id: 'prompt', name: 'Prompter' },
    { id: 'template', name: 'Template' },
  ],

  products: [
    {
      id: 'prod_1',
      store_id: 'store_2',
      category_id: 'worksheet',
      title: 'Worksheet Kisah 25 Nabi & Aktivitas Anak (PDF)',
      description:
        'Berisi 45 halaman aktivitas mewarnai, teka-teki ringan, dan ringkasan kisah nabi untuk anak usia 5-9 tahun. Siap cetak ukuran A4.',
      price: 35000,
      file_format: 'PDF',
      file_size_mb: 12.4,
      file_key: 'stores/store_2/worksheet-kisah-nabi.pdf',
      preview_urls: [
        'https://picsum.photos/seed/worksheet1/800/600',
        'https://picsum.photos/seed/worksheet2/800/600',
      ],
      is_active: true,
      created_at: '2026-12-01T08:00:00Z',
    },
    {
      id: 'prod_2',
      store_id: 'store_3',
      category_id: 'apk',
      title: 'Kasir Offline UMKM Ringan v2.1 (.apk)',
      description:
        'Aplikasi kasir Android ringan tanpa langganan bulanan. Mendukung cetak struk Bluetooth thermal 58mm dan ekspor laporan CSV.',
      price: 75000,
      file_format: 'APK',
      file_size_mb: 18.2,
      file_key: 'stores/store_3/kasir-umkm-v2.1.apk',
      preview_urls: [
        'https://picsum.photos/seed/apk1/800/600',
      ],
      is_active: true,
      created_at: '2026-12-03T10:30:00Z',
    },
    {
      id: 'prod_3',
      store_id: 'store_1',
      category_id: 'script',
      title: 'Script Python Auto-Rekap Invoice & PDF Parser',
      description:
        'Script Python modular untuk mengekstrak data invoice PDF ke Excel/CSV secara batch. Lengkap dengan README instalasi.',
      price: 60000,
      file_format: 'SCRIPT',
      file_size_mb: 2.1,
      file_key: 'stores/store_1/auto-rekap-invoice-script.zip',
      preview_urls: [
        'https://picsum.photos/seed/script1/800/600',
      ],
      is_active: true,
      created_at: '2026-12-05T14:15:00Z',
    },
    {
      id: 'prod_4',
      store_id: 'store_1',
      category_id: 'prompt',
      title: '150+ Master Prompter Copywriting & Riset Produk',
      description:
        'Kumpulan prompt terstruktur untuk ChatGPT, Claude, dan Gemini khusus riset pasar, landing page, serta skrip konten pendek.',
      price: 29000,
      file_format: 'PROMPT',
      file_size_mb: 0.8,
      file_key: 'stores/store_1/master-prompter-pack.txt',
      preview_urls: [
        'https://picsum.photos/seed/prompt1/800/600',
      ],
      is_active: true,
      created_at: '2026-12-06T09:00:00Z',
    },
    {
      id: 'prod_5',
      store_id: 'store_2',
      category_id: 'pdf',
      title: 'E-Book Panduan Keuangan Freelancer Indonesia',
      description:
        'Panduan praktis mengelola arus kas, pajak, dan dana darurat untuk pekerja lepas dan kreator digital.',
      price: 45000,
      file_format: 'PDF',
      file_size_mb: 6.5,
      file_key: 'stores/store_2/keuangan-freelancer.pdf',
      preview_urls: [
        'https://picsum.photos/seed/ebook1/800/600',
      ],
      is_active: true,
      created_at: '2026-12-07T11:20:00Z',
    },
    {
      id: 'prod_6',
      store_id: 'store_3',
      category_id: 'template',
      title: 'Template Notion Project & Keuangan Toko Digital',
      description:
        'Template siap duplikasi untuk melacak stok aset digital, kalender rilis, dan pencatatan omzet bulanan.',
      price: 40000,
      file_format: 'TEMPLATE',
      file_size_mb: 1.5,
      file_key: 'stores/store_3/notion-store-template.zip',
      preview_urls: [
        'https://picsum.photos/seed/template1/800/600',
      ],
      is_active: true,
      created_at: '2026-12-08T16:45:00Z',
    },
  ],

  priority_subscriptions: [
    {
      id: 'prio_1',
      store_id: 'store_2',
      title: 'Promo Worksheet Anak Siap Cetak',
      banner_url: 'https://picsum.photos/seed/banner1/1200/500',
      target_product_id: 'prod_1',
      start_date: '2026-12-01T00:00:00Z',
      end_date: '2026-12-31T23:59:59Z',
      status: 'ACTIVE',
    },
    {
      id: 'prio_2',
      store_id: 'store_3',
      title: 'Aplikasi Kasir Offline (.apk) Tanpa Langganan',
      banner_url: 'https://picsum.photos/seed/banner2/1200/500',
      target_product_id: 'prod_2',
      start_date: '2026-12-01T00:00:00Z',
      end_date: '2026-12-31T23:59:59Z',
      status: 'ACTIVE',
    },
    {
      id: 'prio_3',
      store_id: 'store_1',
      title: 'Paket Script Otomasi & 150+ Prompter AI',
      banner_url: 'https://picsum.photos/seed/banner3/1200/500',
      target_product_id: 'prod_3',
      start_date: '2026-12-01T00:00:00Z',
      end_date: '2026-12-31T23:59:59Z',
      status: 'ACTIVE',
    },
  ],

  priority_packages: [
    {
      id: 'pkg_7',
      name: 'Paket Prioritas 7 Hari',
      duration_days: 7,
      price: 50000,
      description: 'Tampil di Carousel Slider utama aplikasi selama 7 hari penuh.',
    },
    {
      id: 'pkg_30',
      name: 'Paket Prioritas 30 Hari',
      duration_days: 30,
      price: 150000,
      description: 'Tampil di Carousel Slider utama aplikasi selama 30 hari (lebih hemat).',
    },
  ],

  orders: [
    {
      id: 'ord_1001',
      buyer_id: 'user_1',
      product_id: 'prod_1',
      store_id: 'store_2',
      amount: 35000,
      platform_fee: 0,
      payment_method: 'QRIS',
      status: 'PAID',
      payment_url: 'https://pay.example.com/qris/ord_1001',
      created_at: '2026-12-05T10:00:00Z',
    },
  ],

  user_entitlements: [
    {
      id: 'ent_1',
      user_id: 'user_1',
      product_id: 'prod_1',
      order_id: 'ord_1001',
      granted_at: '2026-12-05T10:01:00Z',
    },
  ],

  wallet_transactions: [
    {
      id: 'wtx_1',
      store_id: 'store_1',
      type: 'CREDIT',
      amount: 60000,
      description: 'Penjualan: Script Python Auto-Rekap Invoice',
      status: 'COMPLETED',
      created_at: '2026-12-06T12:00:00Z',
    },
    {
      id: 'wtx_2',
      store_id: 'store_1',
      type: 'CREDIT',
      amount: 125000,
      description: 'Penjualan: Paket Bundling Prompt & Script',
      status: 'COMPLETED',
      created_at: '2026-12-07T15:30:00Z',
    },
    {
      id: 'wtx_3',
      store_id: 'store_2',
      type: 'WITHDRAW',
      amount: 150000,
      description: 'Penarikan ke BRI (9988776655)',
      status: 'PENDING_WITHDRAW',
      transfer_proof: null,
      created_at: '2026-12-09T09:15:00Z',
    },
  ],
};
