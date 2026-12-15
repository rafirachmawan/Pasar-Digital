import { useEffect, useState } from 'react';
import { KeyRound, Plus, Search, Store, X } from 'lucide-react';
import { AdminStoreItem, storesApi } from './storesApi';

function formatRupiah(amount: number) {
  return `Rp${Number(amount || 0).toLocaleString('id-ID')}`;
}

export function StoresPage() {
  const [stores, setStores] = useState<AdminStoreItem[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('35000');
  const [categoryId, setCategoryId] = useState('pdf');
  const [fileFormat, setFileFormat] = useState('PDF');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newPassword, setNewPassword] = useState('digimart123');
  const [isResettingPw, setIsResettingPw] = useState(false);
  const [pwNotice, setPwNotice] = useState<string | null>(null);

  const loadStores = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await storesApi.fetchStores();
      setStores(data);
      if (data.length > 0) {
        setSelectedStoreId((prev) =>
          prev && data.some((s) => s.id === prev) ? prev : data[0].id
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar toko');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadStores();
  }, []);

  const filteredStores = stores.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.owner_email.toLowerCase().includes(q) ||
      s.owner_name.toLowerCase().includes(q)
    );
  });

  const selectedStore =
    stores.find((s) => s.id === selectedStoreId) ?? filteredStores[0] ?? null;

  const handleToggleProduct = async (productId: string) => {
    try {
      const updated = await storesApi.toggleProduct(productId);
      setStores((prev) =>
        prev.map((store) => ({
          ...store,
          products: store.products.map((p) =>
            p.id === productId ? { ...p, is_active: updated.is_active } : p
          ),
        }))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengubah status produk');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore || !title.trim()) return;
    setIsSubmitting(true);
    try {
      const created = await storesApi.createStoreProduct(selectedStore.id, {
        title: title.trim(),
        description: description.trim() || `Produk digital dari ${selectedStore.name}`,
        price: Number(price || 25000),
        category_id: categoryId,
        file_format: fileFormat,
      });
      setStores((prev) =>
        prev.map((s) =>
          s.id === selectedStore.id
            ? {
                ...s,
                total_products: s.total_products + 1,
                products: [created, ...s.products],
              }
            : s
        )
      );
      setTitle('');
      setDescription('');
      setShowAddForm(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menambah produk');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) return;
    if (newPassword.trim().length < 6) {
      alert('Password minimal 6 karakter');
      return;
    }
    setIsResettingPw(true);
    setPwNotice(null);
    try {
      await storesApi.resetPassword(selectedStore.id, newPassword.trim());
      setPwNotice(
        `Password login untuk ${selectedStore.owner_email} berhasil diset ke "${newPassword.trim()}"`
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui password');
    } finally {
      setIsResettingPw(false);
    }
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Toko & Produk Terdaftar</h1>
          <p className="page-subtitle">
            Kelola seluruh toko vendor, akun login mobile (password demo: <code>digimart123</code>), dan produk tiap toko.
          </p>
        </div>

        <div className="search-input-wrap">
          <Search size={16} />
          <input
            type="text"
            placeholder="Cari nama toko atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="state-box">Memuat daftar toko...</div>
      ) : error ? (
        <div className="state-box">{error}</div>
      ) : (
        <div className="stores-layout">
          {/* Daftar Toko */}
          <div className="card">
            <div className="card-header-row">
              <div>
                <h2 className="card-title">Daftar Toko ({filteredStores.length})</h2>
                <p className="card-sub">Pilih toko untuk mengelola produknya</p>
              </div>
            </div>

            <div className="store-list">
              {filteredStores.map((store) => {
                const isSelected = selectedStore?.id === store.id;
                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => {
                      setSelectedStoreId(store.id);
                      setShowAddForm(false);
                      setPwNotice(null);
                    }}
                    className={`store-row-btn ${isSelected ? 'active' : ''}`}
                  >
                    <div className="store-avatar">
                      {store.logo_url ? (
                        <img src={store.logo_url} alt={store.name} />
                      ) : (
                        <Store size={18} />
                      )}
                    </div>
                    <div className="store-row-info">
                      <div className="store-row-top">
                        <strong>{store.name}</strong>
                        <span className="badge badge-neutral">
                          {store.total_products} produk
                        </span>
                      </div>
                      <div className="store-row-email">{store.owner_email}</div>
                      <div className="store-row-meta">
                        <span>Saldo: {formatRupiah(store.balance)}</span>
                        {store.active_promos > 0 ? (
                          <span className="badge badge-success">
                            {store.active_promos} Promo Aktif
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Toko & List Produk */}
          {selectedStore ? (
            <div className="card">
              <div className="card-header-row">
                <div>
                  <h2 className="card-title">{selectedStore.name}</h2>
                  <p className="card-sub">
                    Pemilik: {selectedStore.owner_name} ({selectedStore.owner_email}) • Rekening:{' '}
                    {selectedStore.bank_info?.bank_name || '-'}{' '}
                    {selectedStore.bank_info?.account_number || ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowAddForm((prev) => !prev)}
                >
                  {showAddForm ? <X size={15} /> : <Plus size={15} />}
                  {showAddForm ? 'Tutup Form' : 'Tambah Produk'}
                </button>
              </div>

              {/* Akses Login Mobile & Atur Password Toko */}
              <form
                className="inline-product-form"
                onSubmit={handleResetPassword}
                style={{ marginBottom: 14 }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ fontSize: 13 }}>
                    <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <KeyRound size={14} />
                      Akses Login Mobile Toko
                    </div>
                    <div style={{ color: 'var(--muted)', marginTop: 2 }}>
                      Email: <strong>{selectedStore.owner_email}</strong> • Password default awal:{' '}
                      <code>digimart123</code>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      className="input"
                      type="text"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Password baru (min 6)"
                      style={{ width: 175 }}
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-outline"
                      disabled={isResettingPw}
                    >
                      {isResettingPw ? 'Menyimpan...' : 'Set Password'}
                    </button>
                  </div>
                </div>
                {pwNotice ? (
                  <div
                    style={{
                      marginTop: 8,
                      fontSize: 12,
                      color: 'var(--success-text)',
                      fontWeight: 600,
                    }}
                  >
                    {pwNotice}
                  </div>
                ) : null}
              </form>

              {showAddForm ? (
                <form className="inline-product-form" onSubmit={handleCreateProduct}>
                  <div className="form-grid-2">
                    <div className="field-group">
                      <label>Judul Produk</label>
                      <input
                        className="input"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Contoh: Template Keuangan UMKM"
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label>Harga (Rp)</label>
                      <input
                        className="input"
                        type="number"
                        min={1000}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label>Kategori</label>
                      <select
                        className="input"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                      >
                        <option value="pdf">PDF & E-Book</option>
                        <option value="worksheet">Worksheet</option>
                        <option value="apk">Aplikasi (.apk)</option>
                        <option value="script">Script</option>
                        <option value="prompt">Prompter</option>
                        <option value="template">Template</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label>Format File</label>
                      <select
                        className="input"
                        value={fileFormat}
                        onChange={(e) => setFileFormat(e.target.value)}
                      >
                        <option value="PDF">PDF</option>
                        <option value="APK">APK</option>
                        <option value="SCRIPT">SCRIPT</option>
                        <option value="PROMPT">PROMPT</option>
                        <option value="TEMPLATE">TEMPLATE</option>
                        <option value="ZIP">ZIP</option>
                      </select>
                    </div>
                  </div>
                  <div className="field-group" style={{ marginTop: 10 }}>
                    <label>Deskripsi Singkat</label>
                    <input
                      className="input"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Deskripsi produk digital..."
                    />
                  </div>
                  <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      {isSubmitting ? 'Menyimpan...' : 'Simpan Produk ke Toko'}
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="table-wrap" style={{ marginTop: 16 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Produk</th>
                      <th>Format</th>
                      <th>Harga</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStore.products.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                          Belum ada produk di toko ini.
                        </td>
                      </tr>
                    ) : (
                      selectedStore.products.map((prod) => (
                        <tr key={prod.id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{prod.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                              Kategori: {prod.category_id} • {prod.file_size_mb} MB
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-neutral">{prod.file_format}</span>
                          </td>
                          <td>{formatRupiah(prod.price)}</td>
                          <td>
                            <span
                              className={`badge ${
                                prod.is_active ? 'badge-success' : 'badge-error'
                              }`}
                            >
                              {prod.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-outline"
                              onClick={() => handleToggleProduct(prod.id)}
                            >
                              {prod.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
