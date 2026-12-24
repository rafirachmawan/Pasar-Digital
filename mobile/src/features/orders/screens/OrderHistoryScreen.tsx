import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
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
import { Ionicons } from '@expo/vector-icons';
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
import {
  DateFilterModal,
  DateFilterValue,
  getDateFilterLabel,
  matchesDateFilter,
} from '../../store/components/DateFilterModal';
import { BuyerOrderItem, OrderDisputeItem, ordersApi } from '../api/ordersApi';

const EMPTY_DATE_FILTER: DateFilterValue = {
  preset: 'ALL',
  startDate: null,
  endDate: null,
};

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
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'PAID' | 'FAILED'>('ALL');
  const [dateFilter, setDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [showDateModal, setShowDateModal] = useState(false);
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

  const ordersByDate = orders.filter((o) =>
    matchesDateFilter(o.paid_at || o.created_at, dateFilter)
  );
  const filteredOrders = ordersByDate.filter((o) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'PAID') return o.status === 'PAID';
    if (statusFilter === 'PENDING') return o.status === 'PENDING';
    return (
      o.status === 'EXPIRED' ||
      o.status === 'CANCELLED' ||
      o.status === 'REFUNDED'
    );
  });
  const isDateFiltered = dateFilter.preset !== 'ALL';

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadOrders(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.filterBar}>
            {(
              [
                { id: 'ALL', label: `Semua (${ordersByDate.length})` },
                {
                  id: 'PENDING',
                  label: `Belum Bayar (${ordersByDate.filter((o) => o.status === 'PENDING').length})`,
                },
                {
                  id: 'PAID',
                  label: `Lunas (${ordersByDate.filter((o) => o.status === 'PAID').length})`,
                },
                {
                  id: 'FAILED',
                  label: `Batal (${ordersByDate.filter((o) => o.status !== 'PAID' && o.status !== 'PENDING').length})`,
                },
              ] as const
            ).map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <Pressable
                  key={chip.id}
                  onPress={() => setStatusFilter(chip.id)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => setShowDateModal(true)}
              style={[
                styles.dateFilterBtn,
                isDateFiltered && styles.dateFilterBtnActive,
              ]}
            >
              <Ionicons
                name="calendar-outline"
                size={13}
                color={isDateFiltered ? '#FFFFFF' : Colors.primary}
              />
              <Text
                style={[
                  styles.dateFilterText,
                  isDateFiltered && styles.dateFilterTextActive,
                ]}
              >
                {getDateFilterLabel(dateFilter)}
              </Text>
              {isDateFiltered ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setDateFilter(EMPTY_DATE_FILTER);
                  }}
                  hitSlop={6}
                >
                  <Ionicons name="close-circle" size={13} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="receipt-outline"
            title="Belum ada pesanan"
            subtitle={
              statusFilter !== 'ALL' || isDateFiltered
                ? 'Tidak ada pesanan yang cocok dengan filter ini.'
                : 'Transaksi pembelian produk digital Anda akan tercatat di sini.'
            }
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
          const statusLabel = isPaid
            ? 'LUNAS'
            : isPending
            ? 'BELUM BAYAR'
            : item.status;
          const pillStyle = isPaid
            ? styles.statusPaid
            : isFailed
            ? { backgroundColor: Colors.errorSurface }
            : styles.statusPending;
          const pillColor = isPaid
            ? '#15803D'
            : isFailed
            ? Colors.error
            : '#B45309';
          const thumbUrl = item.preview_urls?.[0] || null;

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
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              {/* Store & Status Header */}
              <View style={styles.cardHeader}>
                <View style={styles.storeRow}>
                  <Ionicons
                    name="storefront-outline"
                    size={14}
                    color={Colors.textSecondary}
                  />
                  <Text style={styles.storeName} numberOfLines={1}>
                    {item.store_name}
                  </Text>
                </View>
                <View style={[styles.statusPill, pillStyle]}>
                  <Text style={[styles.statusText, { color: pillColor }]}>
                    {statusLabel}
                  </Text>
                </View>
              </View>

              {/* Product Row with Thumbnail */}
              <View style={styles.productRow}>
                {thumbUrl ? (
                  <Image
                    source={{ uri: thumbUrl }}
                    style={styles.thumb}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.thumb, styles.thumbFallback]}>
                    <Ionicons
                      name="document-text-outline"
                      size={22}
                      color={Colors.primary}
                    />
                  </View>
                )}
                <View style={styles.productBody}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.product_title}
                  </Text>
                  <View style={styles.metaRow}>
                    <FormatBadge format={item.file_format} />
                    <Text style={styles.meta} numberOfLines={1}>
                      {item.payment_method} • {formatShortDate(item.created_at)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.cardDivider} />

              {/* Footer: Total & CTA */}
              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.totalLabel}>Total Pembayaran</Text>
                  <Text style={styles.amount}>{formatRupiah(item.amount)}</Text>
                </View>

                {isPending ? (
                  <Pressable
                    onPress={() =>
                      navigation.navigate('Checkout', { orderId: item.id })
                    }
                    style={styles.payNowBtn}
                  >
                    <Text style={styles.payNowText}>Bayar Sekarang</Text>
                  </Pressable>
                ) : isPaid && !dispute ? (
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
                ) : null}
              </View>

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
              ) : null}
            </Pressable>
          );
        }}
      />

      <DateFilterModal
        visible={showDateModal}
        value={dateFilter}
        onClose={() => setShowDateModal(false)}
        onApply={setDateFilter}
      />

      <Modal
        visible={Boolean(disputeOrder)}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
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
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: Colors.surface,
  },
  filterChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  dateFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: Colors.primaryLight,
  },
  dateFilterBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  dateFilterText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  dateFilterTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
    ...Shadows.soft,
  },
  cardPressed: {
    opacity: 0.88,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  storeRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  storeName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  thumbFallback: {
    backgroundColor: Colors.primaryLight,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productBody: {
    flex: 1,
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  totalLabel: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  payNowBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    ...Shadows.button,
  },
  payNowText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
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
