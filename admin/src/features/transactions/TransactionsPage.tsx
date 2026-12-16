import { useCallback, useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../core/components/StateViews';
import { StatusBadge } from '../../core/components/StatusBadge';
import { formatDateTime, formatRupiah } from '../../core/utils/formatters';
import { AdminTransactionItem, transactionsApi } from './transactionsApi';

const STATUS_FILTERS = ['ALL', 'PAID', 'PENDING', 'EXPIRED', 'CANCELLED', 'REFUNDED'];

export function TransactionsPage() {
  const [items, setItems] = useState<AdminTransactionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await transactionsApi.fetchAll(statusFilter));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat transaksi');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const paidTotal = items
    .filter((i) => i.status === 'PAID')
    .reduce((sum, i) => sum + Number(i.amount || 0), 0);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Monitoring Transaksi Midtrans</h1>
        <p className="page-subtitle">
          Pantau seluruh order pembeli, metode pembayaran, biaya admin, dan status settlement Midtrans.
        </p>
      </div>

      <div className="card" style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn ${statusFilter === st ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '6px 12px', fontSize: 13 }}
            >
              {st === 'ALL' ? 'Semua' : st}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>
          Total Paid (Filter Ini): {formatRupiah(paidTotal)} ({items.length} baris)
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState label="Belum ada transaksi untuk filter status saat ini." />
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Ref Midtrans / Order</th>
                <th>Produk & Toko</th>
                <th>Pembeli</th>
                <th>Metode</th>
                <th>Nominal & Biaya</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{formatDateTime(item.created_at)}</td>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: 12 }}>
                      {item.checkout_group_id || item.id}
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>{item.id}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.product_title}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {item.store_name} • {item.file_format}
                    </div>
                  </td>
                  <td>
                    <div>{item.buyer_name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{item.buyer_email}</div>
                  </td>
                  <td>
                    {item.payment_method}
                    {item.bank_code ? ` (${item.bank_code.toUpperCase()})` : ''}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{formatRupiah(item.amount)}</div>
                    {Number(item.gateway_fee || 0) > 0 ? (
                      <div className="muted" style={{ fontSize: 11 }}>
                        Fee Gateway: {formatRupiah(item.gateway_fee)}
                      </div>
                    ) : null}
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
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
