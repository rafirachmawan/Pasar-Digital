import { useCallback, useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../core/components/StateViews';
import { StatusBadge } from '../../core/components/StatusBadge';
import { formatDateTime, formatRupiah } from '../../core/utils/formatters';
import { AdminDisputeItem, disputesApi } from './disputesApi';

export function DisputesPage() {
  const [items, setItems] = useState<AdminDisputeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await disputesApi.fetchAll());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar komplain');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleResolve = async (id: string, action: 'REFUND' | 'REJECT') => {
    const promptMsg =
      action === 'REFUND'
        ? 'Catatan refund (opsional, tampil ke pembeli):'
        : 'Alasan penolakan komplain (opsional):';
    const note = window.prompt(promptMsg, '') ?? '';
    setBusyId(id);
    try {
      await disputesApi.resolve(id, action, note);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memproses komplain');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pusat Komplain & Refund</h1>
        <p className="page-subtitle">
          Tinjau laporan pembeli mengenai file produk bermasalah. Refund akan memotong saldo toko dan mencabut akses file pembeli.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState label="Belum ada komplain masuk dari pembeli." />
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Produk & Toko</th>
                <th>Pembeli</th>
                <th>Alasan & Kronologi</th>
                <th>Nominal</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{formatDateTime(item.created_at)}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.product_title}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {item.store_name} • Order {item.order_id}
                    </div>
                  </td>
                  <td>
                    <div>{item.buyer_name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{item.buyer_email}</div>
                  </td>
                  <td style={{ maxWidth: 320 }}>
                    <div style={{ fontWeight: 600 }}>{item.reason}</div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      {item.description}
                    </div>
                    {item.admin_note ? (
                      <div style={{ fontSize: 11, marginTop: 4, color: '#475569' }}>
                        Catatan Admin: {item.admin_note}
                      </div>
                    ) : null}
                  </td>
                  <td style={{ fontWeight: 600 }}>{formatRupiah(item.amount)}</td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>
                    {item.status === 'OPEN' ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={busyId === item.id}
                          onClick={() => handleResolve(item.id, 'REFUND')}
                        >
                          Refund
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={busyId === item.id}
                          onClick={() => handleResolve(item.id, 'REJECT')}
                        >
                          Tolak
                        </button>
                      </div>
                    ) : (
                      <span className="muted" style={{ fontSize: 12 }}>
                        Selesai
                      </span>
                    )}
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
