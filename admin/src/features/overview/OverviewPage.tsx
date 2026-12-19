import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Coins,
  Layers,
  PackageCheck,
  RefreshCw,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../../core/components/StateViews';
import { formatDateTime, formatRupiah } from '../../core/utils/formatters';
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

  const maxCatCount = Math.max(
    1,
    ...(data.category_breakdown || []).map((c) => c.product_count)
  );
  const maxStoreScore = Math.max(
    1,
    ...(data.top_stores || []).map((s) => Math.max(s.revenue, s.balance))
  );

  return (
    <div className="overview-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Dashboard Statistika</h1>
          <p className="page-subtitle">
            Ringkasan performa marketplace Digimart, pertumbuhan toko, kategori produk, dan transaksi terkini.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={load}>
          <RefreshCw size={15} />
          Perbarui Data
        </button>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total GMV Transaksi</span>
            <div className="stat-icon stat-icon-blue">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="stat-value primary">{formatRupiah(data.total_gmv)}</div>
          <div className="stat-foot">
            <ArrowUpRight size={14} />
            <span>{data.total_paid_orders} pesanan lunas</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">
              Saldo Aplikasi (Fee {data.withdraw_fee_percent ?? 3}%)
            </span>
            <div className="stat-icon stat-icon-green">
              <Coins size={18} />
            </div>
          </div>
          <div className="stat-value primary">
            {formatRupiah(data.app_balance ?? 0)}
          </div>
          <div className="stat-foot">
            <span>
              Pending: +{formatRupiah(data.pending_app_fee ?? 0)} dari withdraw
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Antrean Withdraw</span>
            <div className="stat-icon stat-icon-amber">
              <Wallet size={18} />
            </div>
          </div>
          <div className="stat-value">{data.pending_withdraw_count} Permintaan</div>
          <div className="stat-foot">
            <span>Nominal: {formatRupiah(data.pending_withdraw_amount)}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Ekosistem Toko & User</span>
            <div className="stat-icon stat-icon-indigo">
              <Store size={18} />
            </div>
          </div>
          <div className="stat-value">{data.total_stores} Toko</div>
          <div className="stat-foot">
            <span>
              {data.total_users} pengguna • Saldo {formatRupiah(data.total_store_balance)}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Katalog & Promosi</span>
            <div className="stat-icon stat-icon-green">
              <PackageCheck size={18} />
            </div>
          </div>
          <div className="stat-value">
            {data.active_products} / {data.total_products} Produk
          </div>
          <div className="stat-foot">
            <span>{data.active_priority_banners} banner prioritas aktif</span>
          </div>
        </div>
      </div>

      {/* 2-Column Analytics: Category Breakdown & Top Stores */}
      <div className="analytics-grid">
        <div className="card">
          <div className="card-header-row">
            <div>
              <h2 className="card-title">Distribusi Kategori Produk</h2>
              <p className="card-sub">
                Sebaran aset digital aktif berdasarkan kategori
              </p>
            </div>
            <div className="stat-icon stat-icon-blue">
              <Layers size={16} />
            </div>
          </div>

          <div className="bar-list">
            {data.category_breakdown.map((cat) => {
              const pct = Math.round((cat.product_count / maxCatCount) * 100);
              return (
                <div key={cat.category_id} className="bar-item">
                  <div className="bar-meta">
                    <span className="bar-name">{cat.category_name}</span>
                    <span className="bar-val">{cat.product_count} produk</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.max(pct, cat.product_count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header-row">
            <div>
              <h2 className="card-title">Performa Toko Teratas</h2>
              <p className="card-sub">
                Berdasarkan penjualan (GMV) & saldo aktif toko
              </p>
            </div>
            <div className="stat-icon stat-icon-indigo">
              <Store size={16} />
            </div>
          </div>

          <div className="bar-list">
            {data.top_stores.map((store, index) => {
              const score = Math.max(store.revenue, store.balance);
              const pct = Math.round((score / maxStoreScore) * 100);
              return (
                <div key={store.id} className="store-stat-row">
                  <div className="store-rank">{index + 1}</div>
                  <div className="store-stat-body">
                    <div className="bar-meta">
                      <span className="bar-name">{store.name}</span>
                      <span className="bar-val">
                        Saldo {formatRupiah(store.balance)}
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill bar-fill-indigo"
                        style={{ width: `${Math.max(pct, 10)}%` }}
                      />
                    </div>
                    <div className="store-stat-sub">
                      {store.product_count} produk • {store.paid_orders} terjual (GMV{' '}
                      {formatRupiah(store.revenue)})
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="card">
        <div className="card-header-row">
          <div>
            <h2 className="card-title">Transaksi Terbaru</h2>
            <p className="card-sub">
              6 pesanan terakhir di seluruh toko Digimart
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Produk</th>
                <th>Toko</th>
                <th>Pembeli</th>
                <th>Metode</th>
                <th>Nominal</th>
                <th>Status</th>
                <th>Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_orders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                    Belum ada transaksi pesanan.
                  </td>
                </tr>
              ) : (
                data.recent_orders.map((ord) => (
                  <tr key={ord.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{ord.product_title}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>#{ord.id}</div>
                    </td>
                    <td>{ord.store_name}</td>
                    <td>{ord.buyer_name}</td>
                    <td>
                      <span className="badge badge-neutral">{ord.payment_method}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{formatRupiah(ord.amount)}</td>
                    <td>
                      <span
                        className={`badge ${
                          ord.status === 'PAID' ? 'badge-success' : 'badge-warning'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td>{formatDateTime(ord.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
