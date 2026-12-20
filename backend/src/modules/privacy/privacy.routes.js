const PRIVACY_HTML = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Kebijakan Privasi — Digimart</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      line-height: 1.65;
    }
    .wrap {
      max-width: 780px;
      margin: 0 auto;
      padding: 32px 20px 64px;
    }
    .hero {
      background: linear-gradient(135deg, #1e3a8a, #2563eb);
      color: #fff;
      border-radius: 20px;
      padding: 28px 24px;
      margin-bottom: 20px;
    }
    .hero h1 { margin: 0 0 6px; font-size: 26px; }
    .hero p { margin: 0; opacity: 0.9; font-size: 14px; }
    .card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 22px 24px;
      margin-bottom: 14px;
    }
    h2 { margin: 0 0 8px; font-size: 17px; color: #1e3a8a; }
    p, li { font-size: 14.5px; color: #334155; }
    ul { margin: 6px 0 0; padding-left: 20px; }
    footer {
      text-align: center;
      color: #64748b;
      font-size: 12.5px;
      margin-top: 28px;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1>Kebijakan Privasi Digimart</h1>
      <p>Terakhir diperbarui: 20 Desember 2026 • Aplikasi Marketplace Produk Digital</p>
    </div>

    <div class="card">
      <h2>1. Informasi yang Kami Kumpulkan</h2>
      <ul>
        <li><strong>Data Akun:</strong> Nama, alamat email, foto profil, dan kredensial login (termasuk Login Google OAuth bila digunakan).</li>
        <li><strong>Data Toko &amp; Penjual:</strong> Nama toko, deskripsi, logo, produk digital yang diunggah, serta informasi rekening bank untuk pencairan saldo.</li>
        <li><strong>Data Transaksi:</strong> Riwayat pembelian, metode pembayaran, status transaksi, komisi affiliate, serta komunikasi chat pembeli-penjual dan CS.</li>
      </ul>
    </div>

    <div class="card">
      <h2>2. Penggunaan Informasi</h2>
      <ul>
        <li>Menyediakan layanan belanja, pengunduhan file digital, pembaca Storybook (TTS), dan lembar Worksheet interaktif.</li>
        <li>Memproses pembayaran secara aman melalui mitra payment gateway (<strong>Midtrans</strong>).</li>
        <li>Menjalankan fitur keamanan akun, pencegahan penipuan, penyelesaian komplain/refund, serta notifikasi pesanan dan penarikan dana.</li>
      </ul>
    </div>

    <div class="card">
      <h2>3. Keamanan &amp; Penyimpanan Data</h2>
      <p>Data disimpan pada infrastruktur database cloud terenkripsi (Neon Postgres) dan file produk disimpan di penyimpanan objek privat (Neon Object Storage) yang diakses menggunakan tautan sementara (<em>signed URL</em>). Kata sandi disimpan dalam bentuk hash yang aman dan tidak pernah disimpan sebagai teks polos.</p>
    </div>

    <div class="card">
      <h2>4. Pembagian Data kepada Pihak Ketiga</h2>
      <p>Digimart tidak menjual data pribadi pengguna. Data hanya dibagikan secara terbatas kepada penyedia layanan tepercaya yang diperlukan untuk menjalankan aplikasi, seperti Midtrans (verifikasi pembayaran) dan Google (autentikasi Login Google).</p>
    </div>

    <div class="card">
      <h2>5. Hak Pengguna &amp; Penghapusan Data</h2>
      <p>Anda berhak memperbarui informasi profil/toko, meminta salinan data akun, atau mengajukan penghapusan akun beserta data pribadi melalui fitur <strong>Chat CS Digimart</strong> di dalam aplikasi.</p>
    </div>

    <div class="card">
      <h2>6. Hubungi Kami</h2>
      <p>Jika Anda memiliki pertanyaan terkait Kebijakan Privasi ini, silakan hubungi tim kami melalui menu <strong>Chat CS Digimart</strong> di halaman Akun Saya atau email pengembang Digimart.</p>
    </div>

    <footer>&copy; 2026 Digimart. Seluruh hak dilindungi.</footer>
  </div>
</body>
</html>`;

export function registerPrivacyRoutes(router) {
  const sendHtml = ({ res }) => {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    });
    res.end(PRIVACY_HTML);
  };

  router.get('/privacy-policy', sendHtml);
  router.get('/kebijakan-privasi', sendHtml);
}
