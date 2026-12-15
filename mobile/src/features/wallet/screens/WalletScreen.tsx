import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

export function WalletScreen() {
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleWithdraw = async () => {
    const amount = parseRupiahInput(amountInput);
    if (amount < 50000) {
      Alert.alert('Nominal Tidak Valid', 'Minimal penarikan adalah Rp50.000.');
      return;
    }

    setIsWithdrawing(true);
    try {
      await walletApi.requestWithdraw(amount);
      setAmountInput('');
      await loadWallet(true);
      Alert.alert(
        'Permintaan Terkirim',
        'Permintaan tarik dana berstatus PENDING_WITHDRAW dan siap diproses Admin.'
      );
    } catch (err) {
      Alert.alert(
        'Penarikan Gagal',
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      );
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
          return (
            <View style={styles.txCard}>
              <View style={styles.txLeft}>
                <Text style={styles.txDesc} numberOfLines={2}>
                  {item.description}
                </Text>
                <Text style={styles.txMeta}>
                  {formatShortDate(item.created_at)} • {item.status}
                </Text>
              </View>
              <Text
                style={[
                  styles.txAmount,
                  { color: isCredit ? Colors.success : Colors.warning },
                ]}
              >
                {isCredit ? '+' : '-'}
                {formatRupiah(item.amount)}
              </Text>
            </View>
          );
        }}
      />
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
    borderColor: '#F1F5F9',
    padding: Spacing.md,
    ...Shadows.soft,
  },
  txLeft: {
    flex: 1,
    gap: 2,
  },
  txDesc: {
    ...Typography.bodyMedium,
  },
  txMeta: {
    ...Typography.caption,
  },
  txAmount: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
});
