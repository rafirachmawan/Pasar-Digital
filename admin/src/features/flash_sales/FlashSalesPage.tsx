import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Flame, XCircle } from 'lucide-react';
import { apiGet, apiPost } from '../../core/network/apiClient';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../core/components/StateViews';
import { formatDateTime, formatRupiah } from '../../core/utils/formatters';

interface FlashSaleItem {
  id: string;
  store_id: string;
  store_name: string;
  product_id: string;
  product_title: string;
  preview_urls: string[];
  original_price: number;
  flash_price: number;
  quota: number;
  sold_count: number;
  duration_hours: number;
  start_at: string | null;
  end_at: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ENDED';
  admin_note: string | null;
  created_at: string;
}

export function FlashSalesPage() {
  const [items, setItems] = useState<FlashSaleItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<FlashSaleItem[]>(
        `/admin/flash-sales?status=${statusFilter}`
      );
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pengajuan Flash Sale');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReview = async (id: string, decision: 'APPROVE' | 'REJECT') => {
    let adminNote = '';
    if (decision === 'REJECT') {
      const input = window.prompt('Catatan penolakan (opsional):', 'Harga belum memenuhi promo Flash Sale');
      if (input === null) return;
      adminNote = input;
    }
    setProcessingId(id);
    try {
      await apiPost(`/admin/flash-sales/${id}/review`, {
        decision,
        admin_note: adminNote,
      });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memproses pengajuan');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={22} color="#EA580C" />
            Approval Flash Sale
          </h1>
          <p className="page-subtitle">
            Setujui atau tolak pengajuan slot promo Flash Sale berbatas waktu dari toko.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`btn ${statusFilter === s ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '7px 12px', fontSize: 12 }}
            >
              {s === 'ALL' ? 'Semua' : s === 'PENDING' ? 'Menunggu ACC' : s === 'APPROVED' ? 'Aktif' : 'Ditolak'}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState label="Belum ada pengajuan Flash Sale pada filter ini." />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Toko</th>
                  <th>Harga Flash</th>
                  <th>Kuota / Durasi</th>
                  <th>Status</th>
                  <th>Jadwal</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const discPct = Math.round(
                    ((item.original_price - item.flash_price) / item.original_price) * 100
                  );
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {item.preview_urls?.[0] ? (
                            <img
                              src={item.preview_urls[0]}
                              alt={item.product_title}
                              style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }}
                            />
                          ) : null}
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{item.product_title}</div>
                            <div style={{ fontSize: 11, color: '#64748B' }}>
                              Diajukan {formatDateTime(item.created_at)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{item.store_name}</td>
                      <td>
                        <div style={{ fontSize: 11, color: '#94A3B8', textDecoration: 'line-through' }}>
                          {formatRupiah(item.original_price)}
                        </div>
                        <div style={{ fontWeight: 800, color: '#DC2626' }}>
                          {formatRupiah(item.flash_price)}{' '}
                          <span className="badge badge-danger" style={{ fontSize: 10 }}>
                            -{discPct}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {item.sold_count} / {item.quota} terjual
                        </div>
                        <div style={{ fontSize: 11, color: '#64748B' }}>
                          Durasi: {item.duration_hours} jam
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            item.status === 'APPROVED'
                              ? 'badge-success'
                              : item.status === 'PENDING'
                              ? 'badge-warning'
                              : 'badge-danger'
                          }`}
                        >
                          {item.status === 'PENDING'
                            ? 'MENUNGGU ACC'
                            : item.status === 'APPROVED'
                            ? 'AKTIF'
                            : item.status}
                        </span>
                        {item.admin_note ? (
                          <div style={{ fontSize: 11, color: '#64748B', marginTop: 3 }}>
                            {item.admin_note}
                          </div>
                        ) : null}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {item.end_at ? (
                          <>s/d {formatDateTime(item.end_at)}</>
                        ) : (
                          <span style={{ color: '#94A3B8' }}>Dimulai saat ACC</span>
                        )}
                      </td>
                      <td>
                        {item.status === 'PENDING' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '6px 10px', fontSize: 12 }}
                              disabled={processingId === item.id}
                              onClick={() => void handleReview(item.id, 'APPROVE')}
                            >
                              <CheckCircle2 size={14} />
                              ACC
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '6px 10px', fontSize: 12, color: '#DC2626', borderColor: '#FECACA' }}
                              disabled={processingId === item.id}
                              onClick={() => void handleReview(item.id, 'REJECT')}
                            >
                              <XCircle size={14} />
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: '#94A3B8' }}>Selesai</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
