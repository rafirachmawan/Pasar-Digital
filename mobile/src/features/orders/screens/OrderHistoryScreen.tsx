import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FormatBadge } from '../../../core/components/FormatBadge';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah, formatShortDate } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { BuyerOrderItem, ordersApi } from '../api/ordersApi';

export function OrderHistoryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [orders, setOrders] = useState<BuyerOrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      setOrders(await ordersApi.fetchMyOrders());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat riwayat pesanan'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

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
                <View
                  style={[
                    styles.statusPill,
                    isPaid ? styles.statusPaid : styles.statusPending,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: isPaid ? Colors.success : Colors.warning },
                    ]}
                  >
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
            </Pressable>
          );
        }}
      />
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
});
