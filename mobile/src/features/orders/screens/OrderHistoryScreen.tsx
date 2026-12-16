import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppButton } from '../../../core/components/AppButton';
import { FormatBadge } from '../../../core/components/FormatBadge';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah, formatShortDate } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { BuyerOrderItem, OrderDisputeItem, ordersApi } from '../api/ordersApi';

const DISPUTE_REASONS = [
  'File rusak / tidak bisa dibuka',
  'Link download bermasalah',
  'Tidak sesuai deskripsi',
];

export function OrderHistoryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [orders, setOrders] = useState<BuyerOrderItem[]>([]);
  const [disputeMap, setDisputeMap] = useState<Record<string, OrderDisputeItem>>({});
  const [disputeOrder, setDisputeOrder] = useState<BuyerOrderItem | null>(null);
  const [disputeReason, setDisputeReason] = useState(DISPUTE_REASONS[0]);
  const [disputeDesc, setDisputeDesc] = useState('');
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const [orderRows, disputeRows] = await Promise.all([
        ordersApi.fetchMyOrders(),
        ordersApi.fetchMyDisputes().catch(() => [] as OrderDisputeItem[]),
      ]);
      setOrders(orderRows);
      const nextMap: Record<string, OrderDisputeItem> = {};
      disputeRows.forEach((d) => {
        nextMap[d.order_id] = d;
      });
      setDisputeMap(nextMap);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat riwayat pesanan'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const handleSubmitDispute = async () => {
    if (!disputeOrder) return;
    if (!disputeDesc.trim()) {
      Alert.alert('Detail Diperlukan', 'Jelaskan singkat kendala pada produk ini.');
      return;
    }
    setIsSubmittingDispute(true);
    try {
      const created = await ordersApi.submitDispute(disputeOrder.id, {
        reason: disputeReason,
        description: disputeDesc.trim(),
      });
      setDisputeMap((prev) => ({ ...prev, [disputeOrder.id]: created }));
      setDisputeOrder(null);
      setDisputeDesc('');
      Alert.alert('Komplain Terkirim', 'Tim Super Admin akan meninjau laporan Anda.');
    } catch (err) {
      Alert.alert(
        'Gagal Mengirim Komplain',
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      );
    } finally {
      setIsSubmittingDispute(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  if (isLoading && orders.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && orders.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppErrorView message={error} onRetry={() => loadOrders()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadOrders(true)}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="receipt-outline"
            title="Belum ada pesanan"
            subtitle="Transaksi pembelian produk digital Anda akan tercatat di sini."
          />
        }
        renderItem={({ item }) => {
          const isPaid = item.status === 'PAID';
          const isPending = item.status === 'PENDING';
          const isFailed =
            item.status === 'EXPIRED' ||
            item.status === 'CANCELLED' ||
            item.status === 'REFUNDED';
          const dispute = disputeMap[item.id];
          const pillStyle = isPaid
            ? styles.statusPaid
            : isFailed
            ? { backgroundColor: Colors.errorSurface }
            : styles.statusPending;
          const pillColor = isPaid
            ? Colors.success
            : isFailed
            ? Colors.error
            : Colors.warning;
          return (
            <Pressable
              onPress={() => {
                if (isPending) {
                  navigation.navigate('Checkout', { orderId: item.id });
                  return;
                }
                navigation.navigate('ProductDetail', {
                  productId: item.product_id,
                });
              }}
              style={styles.card}
            >
              <View style={styles.topRow}>
                <FormatBadge format={item.file_format} />
                <View style={[styles.statusPill, pillStyle]}>
                  <Text style={[styles.statusText, { color: pillColor }]}>
                    {item.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.title} numberOfLines={2}>
                {item.product_title}
              </Text>
              <Text style={styles.meta}>
                {item.store_name} • {item.payment_method} •{' '}
                {formatShortDate(item.created_at)}
              </Text>
              <Text style={styles.amount}>{formatRupiah(item.amount)}</Text>
              {dispute ? (
                <View style={styles.disputeInfo}>
                  <Text style={styles.disputeInfoText}>
                    Komplain: {dispute.status} ({dispute.reason})
                  </Text>
                  {dispute.admin_note ? (
                    <Text style={styles.disputeNote}>
                      Catatan Admin: {dispute.admin_note}
                    </Text>
                  ) : null}
                </View>
              ) : isPaid ? (
                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => {
                      setDisputeReason(DISPUTE_REASONS[0]);
                      setDisputeDesc('');
                      setDisputeOrder(item);
                    }}
                    style={styles.disputeBtn}
                  >
                    <Text style={styles.disputeBtnText}>Ajukan Komplain</Text>
                  </Pressable>
                </View>
              ) : null}
            </Pressable>
          );
        }}
      />

      <Modal
        visible={Boolean(disputeOrder)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setDisputeOrder(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Ajukan Komplain / Refund</Text>
            <Text style={styles.modalSubtitle} numberOfLines={2}>
              {disputeOrder?.product_title}
            </Text>

            <View style={styles.reasonList}>
              {DISPUTE_REASONS.map((reason) => {
                const active = disputeReason === reason;
                return (
                  <Pressable
                    key={reason}
                    onPress={() => setDisputeReason(reason)}
                    style={[
                      styles.reasonChip,
                      active && styles.reasonChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.reasonChipText,
                        active && styles.reasonChipTextActive,
                      ]}
                    >
                      {reason}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={disputeDesc}
              onChangeText={setDisputeDesc}
              placeholder="Jelaskan kendala file / produk yang Anda alami..."
              placeholderTextColor={Colors.textSecondary}
              multiline
              numberOfLines={4}
              style={styles.textArea}
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setDisputeOrder(null)}
                style={styles.cancelModalBtn}
              >
                <Text style={styles.cancelModalText}>Batal</Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <AppButton
                  label="Kirim Komplain"
                  isLoading={isSubmittingDispute}
                  onPress={handleSubmitDispute}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    flexGrow: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.md,
    gap: Spacing.xs,
    ...Shadows.soft,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  statusPaid: {
    backgroundColor: Colors.successSurface,
  },
  statusPending: {
    backgroundColor: Colors.warningSurface,
  },
  statusText: {
    ...Typography.captionBold,
    fontSize: 11,
  },
  title: {
    ...Typography.bodyMedium,
    marginTop: Spacing.xs,
  },
  meta: {
    ...Typography.caption,
  },
  amount: {
    ...Typography.headingMedium,
    color: Colors.primary,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: Spacing.xs,
  },
  disputeBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  disputeBtnText: {
    ...Typography.captionBold,
    color: Colors.textSecondary,
  },
  disputeInfo: {
    marginTop: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
  },
  disputeInfoText: {
    ...Typography.captionBold,
    color: Colors.primaryDark,
  },
  disputeNote: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  modalTitle: {
    ...Typography.headingMedium,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  reasonList: {
    gap: Spacing.xs,
  },
  reasonChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  reasonChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  reasonChipText: {
    ...Typography.captionBold,
    color: Colors.textSecondary,
  },
  reasonChipTextActive: {
    color: Colors.primaryDark,
  },
  textArea: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Typography.body,
    textAlignVertical: 'top',
    backgroundColor: Colors.background,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cancelModalBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  cancelModalText: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
  },
});
