import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import {
  formatRupiah,
  formatRupiahInput,
  formatShortDate,
  parseRupiahInput,
} from '../../../core/utils/formatters';
import { WalletSummary, walletApi } from '../api/walletApi';

function formatTxStatus(status: string) {
  if (status === 'PENDING_WITHDRAW') {
    return { label: 'Menunggu Verifikasi', bg: Colors.warningSurface, color: Colors.warning };
  }
  if (status === 'COMPLETED') {
    return { label: 'Selesai', bg: Colors.successSurface, color: Colors.success };
  }
  if (status === 'REJECTED') {
    return { label: 'Ditolak', bg: Colors.errorSurface, color: Colors.error };
  }
  return { label: status, bg: Colors.primaryLight, color: Colors.primary };
}

export function WalletScreen() {
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    amount?: number;
    feeAmount?: number;
    netAmount?: number;
  } | null>(null);

  const loadWallet = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const res = await walletApi.fetchWallet();
      setWallet(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dompet');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const feePercent = wallet?.withdraw_fee_percent ?? 3;
  const parsedAmount = parseRupiahInput(amountInput);
  const previewFee = Math.round(parsedAmount * (feePercent / 100));
  const previewNet = Math.max(0, parsedAmount - previewFee);

  const handleWithdraw = async () => {
    const amount = parsedAmount;
    if (amount < 50000) {
      setDialog({
        type: 'error',
        title: 'Nominal Tidak Valid',
        message: 'Minimal penarikan saldo toko adalah Rp50.000.',
      });
      return;
    }

    setIsWithdrawing(true);
    try {
      const res = await walletApi.requestWithdraw(amount);
      const feeAmount = Number(res.transaction?.fee_amount ?? Math.round(amount * (feePercent / 100)));
      const netAmount = Number(res.transaction?.net_amount ?? amount - feeAmount);
      setAmountInput('');
      await loadWallet(true);
      setDialog({
        type: 'success',
        title: 'Permintaan Terkirim',
        message:
          `Permintaan tarik dana Anda sedang menunggu verifikasi Super Admin. Biaya aplikasi ${feePercent}% dipotong dari nominal penarikan.`,
        amount,
        feeAmount,
        netAmount,
      });
    } catch (err) {
      setDialog({
        type: 'error',
        title: 'Penarikan Gagal',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan',
      });
    } finally {
      setIsWithdrawing(false);
    }
  };

  if (isLoading && !wallet) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && !wallet) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppErrorView message={error} onRetry={() => loadWallet()} />
      </SafeAreaView>
    );
  }

  const bank = wallet?.bank_info;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={wallet?.transactions ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadWallet(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.balanceCard}>
              <Text style={styles.label}>Saldo Aktif Toko</Text>
              <Text style={styles.balanceAmount}>
                {formatRupiah(wallet?.balance ?? 0)}
              </Text>
              {bank ? (
                <Text style={styles.bankInfo}>
                  Rekening tujuan: {bank.bank_name} • {bank.account_number} ({bank.account_holder})
                </Text>
              ) : null}
            </View>

            <View style={styles.withdrawCard}>
              <AppTextField
                label="Nominal Penarikan (Minimal Rp50.000)"
                placeholder="Contoh: Rp100.000"
                value={amountInput}
                onChangeText={(text) => setAmountInput(formatRupiahInput(text))}
                keyboardType="numeric"
                leftIcon="cash-outline"
              />
              <View style={styles.quickAmountRow}>
                {[50000, 100000, 250000].map((preset) => (
                  <Pressable
                    key={preset}
                    onPress={() => setAmountInput(formatRupiah(preset))}
                    style={styles.quickAmountChip}
                  >
                    <Text style={styles.quickAmountText}>
                      {formatRupiah(preset)}
                    </Text>
                  </Pressable>
                ))}
                {(wallet?.balance ?? 0) >= 50000 ? (
                  <Pressable
                    onPress={() =>
                      setAmountInput(formatRupiah(wallet?.balance ?? 0))
                    }
                    style={[styles.quickAmountChip, styles.quickAmountAll]}
                  >
                    <Text
                      style={[
                        styles.quickAmountText,
                        { color: Colors.primaryDark },
                      ]}
                    >
                      Semua
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              {parsedAmount > 0 ? (
                <View style={styles.feeBreakdownBox}>
                  <View style={styles.feeRow}>
                    <Text style={styles.feeLabel}>Nominal Penarikan</Text>
                    <Text style={styles.feeValue}>
                      {formatRupiah(parsedAmount)}
                    </Text>
                  </View>
                  <View style={styles.feeRow}>
                    <Text style={styles.feeLabel}>
                      Fee Aplikasi ({feePercent}%)
                    </Text>
                    <Text style={[styles.feeValue, { color: Colors.error }]}>
                      -{formatRupiah(previewFee)}
                    </Text>
                  </View>
                  <View style={styles.feeDivider} />
                  <View style={styles.feeRow}>
                    <Text style={styles.feeNetLabel}>Diterima Bersih</Text>
                    <Text style={styles.feeNetValue}>
                      {formatRupiah(previewNet)}
                    </Text>
                  </View>
                </View>
              ) : (
                <Text style={styles.feeHintText}>
                  Penarikan dikenakan fee aplikasi {feePercent}% dari nominal yang ditarik.
                </Text>
              )}
              <AppButton
                label="Ajukan Tarik Dana"
                iconName="send-outline"
                isLoading={isWithdrawing}
                onPress={handleWithdraw}
              />
            </View>

            <Text style={styles.sectionTitle}>Riwayat Transaksi Dompet</Text>
          </View>
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="receipt-outline"
            title="Belum ada transaksi"
            subtitle="Riwayat penjualan dan penarikan dana muncul di sini."
          />
        }
        renderItem={({ item }) => {
          const isCredit = item.type === 'CREDIT';
          const statusMeta = formatTxStatus(item.status);
          return (
            <View style={styles.txCard}>
              <View
                style={[
                  styles.txIconWrap,
                  {
                    backgroundColor: isCredit
                      ? Colors.successSurface
                      : Colors.warningSurface,
                  },
                ]}
              >
                <Ionicons
                  name={isCredit ? 'arrow-down-outline' : 'arrow-up-outline'}
                  size={18}
                  color={isCredit ? Colors.success : Colors.warning}
                />
              </View>
              <View style={styles.txLeft}>
                <Text style={styles.txDesc} numberOfLines={2}>
                  {item.description}
                </Text>
                <View style={styles.txMetaRow}>
                  <Text style={styles.txMeta}>
                    {formatShortDate(item.created_at)}
                  </Text>
                  <View
                    style={[
                      styles.txStatusPill,
                      { backgroundColor: statusMeta.bg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.txStatusText,
                        { color: statusMeta.color },
                      ]}
                    >
                      {statusMeta.label}
                    </Text>
                  </View>
                </View>
                {!isCredit && Number(item.fee_amount || 0) > 0 ? (
                  <Text style={styles.txFeeNote}>
                    Fee 3%: {formatRupiah(Number(item.fee_amount))} • Bersih:{' '}
                    {formatRupiah(Number(item.net_amount || 0))}
                  </Text>
                ) : null}
              </View>
              <Text
                style={[
                  styles.txAmount,
                  { color: isCredit ? Colors.success : Colors.textPrimary },
                ]}
              >
                {isCredit ? '+' : '-'}
                {formatRupiah(item.amount)}
              </Text>
            </View>
          );
        }}
      />

      <Modal
        visible={Boolean(dialog)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setDialog(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setDialog(null)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View
              style={[
                styles.modalIconWrap,
                dialog?.type === 'success'
                  ? styles.modalIconSuccess
                  : styles.modalIconError,
              ]}
            >
              <Ionicons
                name={
                  dialog?.type === 'success'
                    ? 'checkmark-circle'
                    : 'alert-circle'
                }
                size={34}
                color={
                  dialog?.type === 'success' ? Colors.success : Colors.error
                }
              />
            </View>

            <Text style={styles.modalTitle}>{dialog?.title}</Text>
            <Text style={styles.modalMessage}>{dialog?.message}</Text>

            {dialog?.type === 'success' && dialog.amount ? (
              <View style={styles.modalSummaryBox}>
                <View style={styles.modalAmountBanner}>
                  <Text style={styles.modalAmountLabel}>Diterima Bersih</Text>
                  <Text style={styles.modalAmountValue}>
                    {formatRupiah(dialog.netAmount ?? dialog.amount)}
                  </Text>
                </View>
                <View style={styles.modalDivider} />
                <View style={styles.modalSummaryRow}>
                  <Text style={styles.modalSummaryLabel}>Nominal Diminta</Text>
                  <Text style={styles.modalSummaryValue}>
                    {formatRupiah(dialog.amount)}
                  </Text>
                </View>
                {Number(dialog.feeAmount || 0) > 0 ? (
                  <View style={styles.modalSummaryRow}>
                    <Text style={styles.modalSummaryLabel}>
                      Fee Aplikasi ({feePercent}%)
                    </Text>
                    <Text
                      style={[
                        styles.modalSummaryValue,
                        { color: Colors.error },
                      ]}
                    >
                      -{formatRupiah(Number(dialog.feeAmount))}
                    </Text>
                  </View>
                ) : null}
                {bank ? (
                  <>
                    <View style={styles.modalSummaryRow}>
                      <Text style={styles.modalSummaryLabel}>Bank Tujuan</Text>
                      <Text style={styles.modalSummaryValue} numberOfLines={1}>
                        {bank.bank_name} • {bank.account_number}
                      </Text>
                    </View>
                    <View style={styles.modalSummaryRow}>
                      <Text style={styles.modalSummaryLabel}>Atas Nama</Text>
                      <Text style={styles.modalSummaryValue} numberOfLines={1}>
                        {bank.account_holder}
                      </Text>
                    </View>
                  </>
                ) : null}
                <View style={styles.modalSummaryRow}>
                  <Text style={styles.modalSummaryLabel}>Status</Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>Menunggu Verifikasi</Text>
                  </View>
                </View>
              </View>
            ) : null}

            <View style={styles.modalBtnWrap}>
              <AppButton
                label={dialog?.type === 'success' ? 'Selesai' : 'Mengerti'}
                onPress={() => setDialog(null)}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexGrow: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  headerWrap: {
    gap: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  balanceCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  label: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  bankInfo: {
    ...Typography.caption,
    marginTop: 2,
  },
  withdrawCard: {
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.lg,
    ...Shadows.card,
  },
  sectionTitle: {
    ...Typography.headingMedium,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: Spacing.md,
    ...Shadows.soft,
  },
  quickAmountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickAmountChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  quickAmountAll: {
    borderColor: '#BFDBFE',
    backgroundColor: Colors.primaryLight,
  },
  quickAmountText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  txIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txLeft: {
    flex: 1,
    gap: 4,
  },
  txDesc: {
    ...Typography.bodyMedium,
    fontSize: 13,
  },
  txMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  txMeta: {
    ...Typography.caption,
  },
  txStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  txStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  txAmount: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.card,
  },
  modalIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  modalIconSuccess: {
    backgroundColor: Colors.successSurface,
  },
  modalIconError: {
    backgroundColor: Colors.errorSurface,
  },
  modalTitle: {
    ...Typography.headingMedium,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  modalMessage: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalSummaryBox: {
    width: '100%',
    marginTop: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  modalAmountBanner: {
    alignItems: 'center',
    paddingVertical: 4,
    gap: 2,
  },
  modalAmountLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  modalAmountValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
  },
  modalDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  modalSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  modalSummaryLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  modalSummaryValue: {
    ...Typography.captionBold,
    color: Colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  statusBadge: {
    backgroundColor: Colors.warningSurface,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  statusBadgeText: {
    ...Typography.captionBold,
    fontSize: 11,
    color: Colors.warning,
  },
  modalBtnWrap: {
    width: '100%',
    marginTop: Spacing.lg,
  },
  feeBreakdownBox: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 6,
  },
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  feeLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  feeValue: {
    ...Typography.captionBold,
    color: Colors.textPrimary,
  },
  feeDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  feeNetLabel: {
    ...Typography.bodyMedium,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  feeNetValue: {
    ...Typography.bodyMedium,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
  },
  feeHintText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  txFeeNote: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
