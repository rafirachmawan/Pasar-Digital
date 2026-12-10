import { useCallback, useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../core/components/StateViews';
import { StatusBadge } from '../../core/components/StatusBadge';
import { formatRupiah } from '../../core/utils/formatters';
import { AdminProduct, moderationApi } from './moderationApi';

export function ModerationPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProducts(await moderationApi.fetchProducts());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar produk');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (id: string) => {
    setBusyId(id);
    try {
      await moderationApi.toggleProduct(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengubah status produk');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Moderasi Produk</h1>
        <p className="page-subtitle">
          Nonaktifkan produk yang melanggar kebijakan marketplace atau aktifkan kembali.
        </p>
      </div>

      {products.length === 0 ? (
        <EmptyState label="Belum ada produk di marketplace." />
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Produk</th>
                <th>Toko</th>
                <th>Format</th>
                <th>Harga</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.title}</strong>
                  </td>
                  <td>{p.store_name}</td>
                  <td>
                    <StatusBadge status={p.file_format} />
                  </td>
                  <td>{formatRupiah(p.price)}</td>
                  <td>
                    <StatusBadge status={p.is_active ? 'ACTIVE' : 'INACTIVE'} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn ${p.is_active ? 'btn-danger' : 'btn-primary'}`}
                      disabled={busyId === p.id}
                      onClick={() => handleToggle(p.id)}
                    >
                      {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
