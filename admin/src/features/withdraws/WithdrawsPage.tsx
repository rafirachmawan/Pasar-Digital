import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Landmark, X } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../core/components/StateViews';
import { StatusBadge } from '../../core/components/StatusBadge';
import { formatDateTime, formatRupiah } from '../../core/utils/formatters';
import { AppWalletSummary, WithdrawItem, withdrawsApi } from './withdrawsApi';

const BANK_OPTIONS = [
  { value: 'bca', label: 'BCA' },
  { value: 'bni', label: 'BNI' },
  { value: 'bri', label: 'BRI' },
  { value: 'mandiri', label: 'Mandiri' },
  { value: 'permata', label: 'Permata' },
  { value: 'gopay', label: 'GoPay' },
  { value: 'ovo', label: 'OVO' },
  { value: 'dana', label: 'DANA' },
];

export function WithdrawsPage() {
  const [items, setItems] = useState<WithdrawItem[]>([]);
  const [appWallet, setAppWallet] = useState<AppWalletSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [bankName, setBankName] = useState('bca');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [wdAmount, setWdAmount] = useState('');
  const [wdNotes, setWdNotes] = useState('');
  const [isSubmittingWd, setIsSubmittingWd] = useState(false);
  const [wdError, setWdError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [wdList, walletData] = await Promise.all([
        withdrawsApi.fetchAll(),
        withdrawsApi.fetchAppWallet(),
      ]);
      setItems(wdList);
      setAppWallet(walletData);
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

  const openWithdrawModal = () => {
    setWdError(null);
    setWdAmount(
      appWallet && appWallet.available_balance > 0
        ? String(appWallet.available_balance)
        : ''
    );
    setShowWithdrawModal(true);
  };

  const handleAppWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.round(Number(wdAmount || 0));
    if (!numericAmount || numericAmount <= 0) {
      setWdError('Masukkan nominal penarikan yang valid.');
      return;
    }
    if (appWallet && numericAmount > appWallet.available_balance) {
      setWdError(
        `Nominal melebihi Saldo Aplikasi tersedia (${formatRupiah(
          appWallet.available_balance
        )}).`
      );
      return;
    }
    if (!accountNumber.trim() || !accountHolder.trim()) {
      setWdError('Nomor rekening dan nama pemilik wajib diisi.');
      return;
    }

    setIsSubmittingWd(true);
    setWdError(null);
    try {
      const res = await withdrawsApi.withdrawAppBalance({
        amount: numericAmount,
        bank_name: bankName,
        account_number: accountNumber.trim(),
        account_holder: accountHolder.trim(),
        notes: wdNotes.trim(),
      });
      setAppWallet(res.wallet);
      setShowWithdrawModal(false);
      setWdNotes('');
      setWdAmount('');
    } catch (err) {
      setWdError(
        err instanceof Error ? err.message : 'Gagal menarik saldo aplikasi'
      );
    } finally {
      setIsSubmittingWd(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const availableBalance = appWallet?.available_balance ?? 0;
  const totalCollected = appWallet?.total_fees_collected ?? 0;
  const totalWithdrawn = appWallet?.total_withdrawn ?? 0;
  const pendingAppFee = appWallet?.pending_fees ?? 0;
  const appWithdraws = appWallet?.withdraws ?? [];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approval Withdraw Toko</h1>
        <p className="page-subtitle">
          Verifikasi pencairan dana penjual. Fee aplikasi 3% otomatis masuk ke Saldo Aplikasi dan dapat ditarik via Midtrans Payouts (Iris).
        </p>
      </div>

      {/* Ringkasan Saldo Aplikasi & Aksi Tarik */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 14,
          marginBottom: 18,
        }}
      >
        <div
          className="card"
          style={{
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              Saldo Aplikasi Tersedia
              <span
                className="badge"
                style={{
                  fontSize: 10,
                  background: appWallet?.iris_configured ? '#DCFCE7' : '#DBEAFE',
                  color: appWallet?.iris_configured ? '#15803D' : '#1D4ED8',
                }}
              >
                {appWallet?.iris_configured ? 'Midtrans Iris Live' : 'Midtrans Sandbox'}
              </span>
            </div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: 'var(--primary)',
                marginTop: 4,
              }}
            >
              {formatRupiah(availableBalance)}
            </div>
            <div className="stat-label" style={{ marginTop: 2 }}>
              Terkumpul {formatRupiah(totalCollected)} • Ditarik {formatRupiah(totalWithdrawn)}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={availableBalance <= 0}
            onClick={openWithdrawModal}
            style={{ whiteSpace: 'nowrap' }}
          >
            <ArrowUpRight size={15} />
            Tarik Saldo
          </button>
        </div>

        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="stat-label">Potensi Fee Pending</div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: '#B45309',
              marginTop: 4,
            }}
          >
            +{formatRupiah(pendingAppFee)}
          </div>
          <div className="stat-label" style={{ marginTop: 2 }}>
            Akan masuk setelah withdraw toko disetujui
          </div>
        </div>
      </div>

      {/* Tabel Approval Withdraw Toko */}
      <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
        Permintaan Withdraw Toko
      </h2>
      {items.length === 0 ? (
        <EmptyState label="Belum ada permintaan withdraw dari toko." />
      ) : (
        <div className="card table-wrap" style={{ marginBottom: 22 }}>
          <table>
            <thead>
              <tr>
                <th>Toko</th>
                <th>Rekening Tujuan</th>
                <th>Nominal Diminta</th>
                <th>Fee Aplikasi (3%)</th>
                <th>Transfer Bersih</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((tx) => {
                const isPending = tx.status === 'PENDING_WITHDRAW';
                const isBusy = busyId === tx.id;
                const feeAmount = Number(tx.fee_amount || 0);
                const netAmount =
                  feeAmount > 0 ? Number(tx.net_amount || 0) : Number(tx.amount);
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
                    <td style={{ color: '#2563EB', fontWeight: 600 }}>
                      {feeAmount > 0 ? formatRupiah(feeAmount) : 'Rp0'}
                    </td>
                    <td style={{ color: '#15803D', fontWeight: 700 }}>
                      {formatRupiah(netAmount)}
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

      {/* Riwayat Penarikan Saldo Aplikasi */}
      <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
        Riwayat Penarikan Saldo Aplikasi (Midtrans)
      </h2>
      {appWithdraws.length === 0 ? (
        <EmptyState label="Belum ada penarikan Saldo Aplikasi." />
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID & Referensi Midtrans</th>
                <th>Tujuan Transfer</th>
                <th>Nominal</th>
                <th>Mode Gateway</th>
                <th>Status</th>
                <th>Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {appWithdraws.map((aw) => (
                <tr key={aw.id}>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: 12 }}>
                      {aw.gateway_reference || aw.id}
                    </div>
                    <div className="stat-label" style={{ fontSize: 11 }}>
                      {aw.id}
                    </div>
                  </td>
                  <td>
                    {aw.bank_name} • {aw.account_number} ({aw.account_holder})
                  </td>
                  <td style={{ fontWeight: 700, color: '#0F172A' }}>
                    {formatRupiah(aw.amount)}
                  </td>
                  <td>
                    <span className="badge badge-neutral" style={{ fontSize: 11 }}>
                      {aw.gateway_provider === 'MIDTRANS_IRIS'
                        ? 'Midtrans Iris'
                        : 'Midtrans Sandbox (Sim)'}
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={aw.status} />
                  </td>
                  <td>{formatDateTime(aw.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Tarik Saldo Aplikasi */}
      {showWithdrawModal ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: 480,
              padding: 24,
              borderRadius: 16,
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.24)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 14,
                marginBottom: 16,
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: '#EFF6FF',
                    color: '#2563EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Landmark size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                    Tarik Saldo Aplikasi
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
                    Tersedia: <strong style={{ color: '#2563EB' }}>{formatRupiah(availableBalance)}</strong>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                aria-label="Tutup modal"
                style={{
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                  borderRadius: 8,
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#475569',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {!appWallet?.iris_configured ? (
              <div
                style={{
                  background: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  borderRadius: 10,
                  padding: '10px 12px',
                  fontSize: 12,
                  color: '#1E3A8A',
                  marginBottom: 16,
                  lineHeight: 1.5,
                }}
              >
                Mode <strong>Midtrans Sandbox</strong> aktif. Untuk transfer bank otomatis real-time, isi <code>MIDTRANS_IRIS_API_KEY</code> dari dashboard Midtrans Iris di <code>backend/.env</code>.
              </div>
            ) : null}

            <form
              onSubmit={handleAppWithdrawSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}
                >
                  <label className="stat-label" style={{ margin: 0 }}>
                    Nominal Penarikan (Rp)
                  </label>
                  <button
                    type="button"
                    onClick={() => setWdAmount(String(availableBalance))}
                    style={{
                      border: 'none',
                      background: '#EFF6FF',
                      color: '#2563EB',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '3px 8px',
                      borderRadius: 999,
                    }}
                  >
                    Tarik Semua
                  </button>
                </div>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={availableBalance}
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  placeholder="Contoh: 3000"
                  style={{ width: '100%', boxSizing: 'border-box', fontWeight: 700 }}
                  required
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '140px 1fr',
                  gap: 12,
                }}
              >
                <div>
                  <label className="stat-label" style={{ display: 'block', marginBottom: 6 }}>
                    Bank / E-Wallet
                  </label>
                  <select
                    className="input"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box' }}
                  >
                    {BANK_OPTIONS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="stat-label" style={{ display: 'block', marginBottom: 6 }}>
                    Nomor Rekening / E-Wallet
                  </label>
                  <input
                    className="input"
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Contoh: 1234567890"
                    style={{ width: '100%', boxSizing: 'border-box' }}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="stat-label" style={{ display: 'block', marginBottom: 6 }}>
                  Nama Pemilik Rekening
                </label>
                <input
                  className="input"
                  type="text"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder="Contoh: Rafi Rachmawan"
                  style={{ width: '100%', boxSizing: 'border-box' }}
                  required
                />
              </div>

              <div>
                <label className="stat-label" style={{ display: 'block', marginBottom: 6 }}>
                  Catatan (Opsional)
                </label>
                <input
                  className="input"
                  type="text"
                  value={wdNotes}
                  onChange={(e) => setWdNotes(e.target.value)}
                  placeholder="Pencairan fee aplikasi Digimart"
                  style={{ width: '100%', boxSizing: 'border-box' }}
                />
              </div>

              {wdError ? (
                <div
                  style={{
                    fontSize: 12,
                    color: '#DC2626',
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: 10,
                    padding: '9px 12px',
                  }}
                >
                  {wdError}
                </div>
              ) : null}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  paddingTop: 12,
                  marginTop: 4,
                  borderTop: '1px solid #E2E8F0',
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowWithdrawModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmittingWd}
                >
                  {isSubmittingWd ? 'Memproses...' : 'Proses Pencairan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
