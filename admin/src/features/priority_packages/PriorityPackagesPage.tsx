import { useCallback, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { ErrorState, LoadingState } from '../../core/components/StateViews';
import { formatDateTime, formatRupiah } from '../../core/utils/formatters';
import { AdminStoreItem, storesApi } from '../stores/storesApi';
import {
  PriorityPackage,
  PrioritySubscription,
  priorityPackagesApi,
} from './priorityPackagesApi';

export function PriorityPackagesPage() {
  const [packages, setPackages] = useState<PriorityPackage[]>([]);
  const [subscriptions, setSubscriptions] = useState<PrioritySubscription[]>([]);
  const [stores, setStores] = useState<AdminStoreItem[]>([]);
  const [editingPrices, setEditingPrices] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showAddBanner, setShowAddBanner] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [durationDays, setDurationDays] = useState('7');
  const [isCreatingBanner, setIsCreatingBanner] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pkgList, subList, storeList] = await Promise.all([
        priorityPackagesApi.fetchAll(),
        priorityPackagesApi.fetchSubscriptions(),
        storesApi.fetchStores(),
      ]);
      setPackages(pkgList);
      setSubscriptions(subList);
      setStores(storeList);

      const map: Record<string, string> = {};
      pkgList.forEach((p) => {
        map[p.id] = String(p.price);
      });
      setEditingPrices(map);

      if (storeList.length > 0 && !selectedStoreId) {
        setSelectedStoreId(storeList[0].id);
        const firstProd = storeList[0].products[0];
        if (firstProd) {
          setSelectedProductId(firstProd.id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat paket prioritas');
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSavePrice = async (id: string) => {
    const newPrice = Number(editingPrices[id] ?? 0);
    if (!newPrice || newPrice < 1000) {
      alert('Masukkan harga valid minimal Rp1.000');
      return;
    }
    setBusyId(id);
    try {
      await priorityPackagesApi.update(id, { price: newPrice });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui harga');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBanner = async (id: string) => {
    setBusyId(id);
    try {
      await priorityPackagesApi.toggleSubscription(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengubah status banner');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStoreId || !bannerTitle.trim()) return;
    setIsCreatingBanner(true);
    try {
      await priorityPackagesApi.createSubscription({
        store_id: selectedStoreId,
        target_product_id: selectedProductId || null,
        title: bannerTitle.trim(),
        duration_days: Number(durationDays || 7),
      });
      setBannerTitle('');
      setShowAddBanner(false);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menambahkan banner');
    } finally {
      setIsCreatingBanner(false);
    }
  };

  const activeStore = stores.find((s) => s.id === selectedStoreId) ?? stores[0];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Paket & Banner Toko Prioritas</h1>
        <p className="page-subtitle">
          Atur tarif paket promosi dan kelola banner slider utama yang aktif di Beranda aplikasi.
        </p>
      </div>

      <div className="stats-grid">
        {packages.map((pkg) => (
          <div key={pkg.id} className="card form-grid">
            <div>
              <strong>{pkg.name}</strong>
              <p className="page-subtitle">
                Durasi {pkg.duration_days} hari • Saat ini {formatRupiah(pkg.price)}
              </p>
            </div>
            <div className="field">
              <label>Harga Baru (Rp)</label>
              <input
                type="number"
                value={editingPrices[pkg.id] ?? ''}
                onChange={(e) =>
                  setEditingPrices((prev) => ({
                    ...prev,
                    [pkg.id]: e.target.value,
                  }))
                }
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busyId === pkg.id}
              onClick={() => handleSavePrice(pkg.id)}
            >
              Simpan Harga
            </button>
          </div>
        ))}
      </div>

      {/* Daftar Banner Promo yang Tampil di Slider Beranda */}
      <div className="card">
        <div className="card-header-row">
          <div>
            <h2 className="card-title">
              Banner Promo Beranda ({subscriptions.length})
            </h2>
            <p className="card-sub">
              Daftar toko yang berlangganan paket prioritas beserta produk yang ditautkan ke banner slider.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddBanner((prev) => !prev)}
          >
            {showAddBanner ? <X size={15} /> : <Plus size={15} />}
            {showAddBanner ? 'Tutup Form' : 'Tambah Banner'}
          </button>
        </div>

        {showAddBanner ? (
          <form className="inline-product-form" onSubmit={handleCreateBanner}>
            <div className="form-grid-2">
              <div className="field-group">
                <label>Pilih Toko</label>
                <select
                  className="input"
                  value={selectedStoreId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedStoreId(nextId);
                    const found = stores.find((s) => s.id === nextId);
                    setSelectedProductId(found?.products[0]?.id || '');
                  }}
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.owner_email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label>Produk yang Ditampilkan di Banner</label>
                <select
                  className="input"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                >
                  <option value="">-- Tanpa Produk Spesifik --</option>
                  {(activeStore?.products ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({formatRupiah(p.price)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label>Judul Promo Banner</label>
                <input
                  className="input"
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  placeholder="Contoh: Paket Script Otomasi & Prompter AI"
                  required
                />
              </div>
              <div className="field-group">
                <label>Durasi Tayang</label>
                <select
                  className="input"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                >
                  <option value="7">7 Hari</option>
                  <option value="30">30 Hari</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isCreatingBanner}
              >
                {isCreatingBanner ? 'Menyimpan...' : 'Aktifkan Banner'}
              </button>
            </div>
          </form>
        ) : null}

        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Judul Banner</th>
                <th>Toko</th>
                <th>Produk Target</th>
                <th>Berakhir Pada</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((sub) => {
                const isActive = sub.status === 'ACTIVE';
                return (
                  <tr key={sub.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sub.title}</div>
                    </td>
                    <td>{sub.store_name}</td>
                    <td>
                      {sub.target_product_title ? (
                        <span>{sub.target_product_title}</span>
                      ) : (
                        <span style={{ color: 'var(--muted)' }}>-</span>
                      )}
                    </td>
                    <td>{formatDateTime(sub.end_date)}</td>
                    <td>
                      <span
                        className={`badge ${
                          isActive ? 'badge-success' : 'badge-error'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busyId === sub.id}
                        onClick={() => handleToggleBanner(sub.id)}
                      >
                        {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
