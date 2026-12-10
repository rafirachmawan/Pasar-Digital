import { useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '../../core/components/StateViews';
import { formatRupiah } from '../../core/utils/formatters';
import {
  PriorityPackage,
  priorityPackagesApi,
} from './priorityPackagesApi';

export function PriorityPackagesPage() {
  const [packages, setPackages] = useState<PriorityPackage[]>([]);
  const [editingPrices, setEditingPrices] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await priorityPackagesApi.fetchAll();
      setPackages(list);
      const map: Record<string, string> = {};
      list.forEach((p) => {
        map[p.id] = String(p.price);
      });
      setEditingPrices(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat paket prioritas');
    } finally {
      setLoading(false);
    }
  }, []);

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

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Paket Harga Toko Prioritas</h1>
        <p className="page-subtitle">
          Atur tarif paket promosi banner slider utama bagi penjual.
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
    </div>
  );
}
