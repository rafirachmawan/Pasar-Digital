import { useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '../../core/components/StateViews';
import { formatRupiah } from '../../core/utils/formatters';
import { AdminOverview, overviewApi } from './overviewApi';

export function OverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await overviewApi.fetchOverview());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (error || !data) {
    return <ErrorState message={error ?? 'Data tidak tersedia'} onRetry={load} />;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Ringkasan Aplikasi</h1>
        <p className="page-subtitle">
          Pantau metrik marketplace dan antrean approval Super Admin.
        </p>
      </div>

      <div className="stats-grid">
        <div className="card">
          <div className="stat-label">Antrean Withdraw</div>
          <div className="stat-value primary">{data.pending_withdraw_count}</div>
          <div className="stat-label">{formatRupiah(data.pending_withdraw_amount)}</div>
        </div>
        <div className="card">
          <div className="stat-label">Total Toko & Pengguna</div>
          <div className="stat-value">{data.total_stores} Toko</div>
          <div className="stat-label">{data.total_users} Pengguna</div>
        </div>
        <div className="card">
          <div className="stat-label">Produk Aktif</div>
          <div className="stat-value">
            {data.active_products} / {data.total_products}
          </div>
          <div className="stat-label">Katalog Digital</div>
        </div>
        <div className="card">
          <div className="stat-label">Transaksi Berhasil</div>
          <div className="stat-value">{data.total_paid_orders}</div>
          <div className="stat-label">GMV {formatRupiah(data.total_gmv)}</div>
        </div>
      </div>
    </div>
  );
}
