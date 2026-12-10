import { useCallback, useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../core/components/StateViews';
import { StatusBadge } from '../../core/components/StatusBadge';
import { formatDateTime, formatRupiah } from '../../core/utils/formatters';
import { WithdrawItem, withdrawsApi } from './withdrawsApi';

export function WithdrawsPage() {
  const [items, setItems] = useState<WithdrawItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await withdrawsApi.fetchAll());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar withdraw');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (id: string) => {
    setBusyId(id);
    try {
      await withdrawsApi.approve(id, `TRF-${Date.now()}`);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyetujui withdraw');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    setBusyId(id);
    try {
      await withdrawsApi.reject(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menolak withdraw');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approval Withdraw Toko</h1>
        <p className="page-subtitle">
          Verifikasi permintaan pencairan dana penjual dan tandai selesai setelah transfer.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState label="Belum ada permintaan withdraw dari toko." />
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Toko</th>
                <th>Rekening Tujuan</th>
                <th>Nominal</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((tx) => {
                const isPending = tx.status === 'PENDING_WITHDRAW';
                const isBusy = busyId === tx.id;
                return (
                  <tr key={tx.id}>
                    <td>
                      <strong>{tx.store_name}</strong>
                    </td>
                    <td>
                      {tx.bank_info
                        ? `${tx.bank_info.bank_name} • ${tx.bank_info.account_number} (${tx.bank_info.account_holder})`
                        : tx.description}
                    </td>
                    <td>
                      <strong>{formatRupiah(tx.amount)}</strong>
                    </td>
                    <td>
                      <StatusBadge status={tx.status} />
                    </td>
                    <td>{formatDateTime(tx.created_at)}</td>
                    <td>
                      {isPending ? (
                        <div className="actions-row">
                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={isBusy}
                            onClick={() => handleApprove(tx.id)}
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={isBusy}
                            onClick={() => handleReject(tx.id)}
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="stat-label">
                          {tx.transfer_proof || 'Selesai'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
