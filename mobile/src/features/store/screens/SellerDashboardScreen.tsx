import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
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
import { storeApi } from '../api/storeApi';
import { SellerDashboardData } from '../api/storeTypes';

export function SellerDashboardScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [data, setData] = useState<SellerDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const res = await storeApi.fetchMyDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard toko');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  if (isLoading && !data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && !data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppErrorView message={error} onRetry={() => loadDashboard()} />
      </SafeAreaView>
    );
  }

  const store = data?.store;
  const products = data?.products ?? [];
  const sales = data?.sales ?? [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadDashboard(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            {/* Dark Navy-Blue Hero Balance Card */}
            <View style={styles.balanceCard}>
              <View style={styles.balanceTop}>
                <View style={styles.storeTextWrap}>
                  <Text style={styles.storeName}>{store?.name ?? 'Toko Saya'}</Text>
                  <Text style={styles.balanceLabel}>
                    Saldo Aktif • Komisi Platform 0%
                  </Text>
                </View>
                <View style={styles.promoPillRow}>
                  <View style={styles.promoPill}>
                    <Text style={styles.promoPillText}>
                      {data?.active_promos ?? 0} Promo
                    </Text>
                  </View>
                  {store ? (
                    <Pressable
                      onPress={() => navigation.navigate('EditStore', { store })}
                      style={styles.editStoreBtn}
                      accessibilityLabel="Edit Profil Toko"
                    >
                      <Ionicons name="settings-outline" size={16} color="#FFFFFF" />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <Text style={styles.balanceAmount}>
                {formatRupiah(store?.balance ?? 0)}
              </Text>

              <View style={styles.quickRow}>
                <Pressable
                  onPress={() => navigation.navigate('Wallet')}
                  style={styles.quickBtnLight}
                >
                  <Ionicons
                    name="wallet-outline"
                    size={17}
                    color={Colors.textPrimary}
                  />
                  <Text style={styles.quickBtnLightText}>Saldo & Tarik</Text>
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate('PriorityPromo')}
                  style={styles.quickBtnBlue}
                >
                  <Ionicons
                    name="megaphone-outline"
                    size={17}
                    color="#FFFFFF"
                  />
                  <Text style={styles.quickBtnBlueText}>Toko Prioritas</Text>
                </Pressable>
              </View>
            </View>

            {/* 3-Column Mini Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.total_products ?? 0}</Text>
                <Text style={styles.statLabel}>Produk</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.total_sales ?? 0}</Text>
                <Text style={styles.statLabel}>Terjual</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.active_promos ?? 0}</Text>
                <Text style={styles.statLabel}>Promo</Text>
              </View>
            </View>

            <AppButton
              label="Unggah Produk Digital Baru"
              iconName="add-circle-outline"
              onPress={() => navigation.navigate('UploadProduct')}
            />

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Katalog Toko Saya</Text>
              <Text style={styles.sectionCount}>{products.length} item</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="cube-outline"
            title="Belum ada produk"
            subtitle="Unggah PDF, .apk, script, atau prompter pertama Anda."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              navigation.navigate('EditProduct', { product: item })
            }
            style={({ pressed }) => [
              styles.productRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.productThumbBox}>
              {item.preview_urls[0] ? (
                <Image
                  source={{ uri: item.preview_urls[0] }}
                  style={styles.productThumb}
                  resizeMode="cover"
                />
              ) : (
                <Ionicons
                  name="document-text-outline"
                  size={22}
                  color={Colors.primary}
                />
              )}
            </View>
            <View style={styles.productInfo}>
              <Text style={styles.productTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <View style={styles.productMetaRow}>
                <FormatBadge format={item.file_format} />
                <Text style={styles.productPrice}>
                  {formatRupiah(item.price)}
                </Text>
                {item.is_active === false ? (
                  <View style={styles.inactivePill}>
                    <Text style={styles.inactivePillText}>Nonaktif</Text>
                  </View>
                ) : null}
              </View>
            </View>
            <View style={styles.editIconWrap}>
              <Ionicons
                name="create-outline"
                size={18}
                color={Colors.primary}
              />
            </View>
          </Pressable>
        )}
        ListFooterComponent={
          <View style={styles.salesSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Riwayat Pembeli</Text>
              <Text style={styles.sectionCount}>{sales.length} transaksi</Text>
            </View>
            {sales.length === 0 ? (
              <View style={styles.emptySalesBox}>
                <Ionicons
                  name="receipt-outline"
                  size={24}
                  color={Colors.textSecondary}
                />
                <Text style={styles.emptySalesText}>
                  Belum ada transaksi pembelian di toko Anda.
                </Text>
              </View>
            ) : (
              sales.map((sale) => {
                const isPaid = sale.status === 'PAID';
                return (
                  <View key={sale.id} style={styles.saleCard}>
                    <View style={styles.saleTopRow}>
                      <View style={styles.buyerWrap}>
                        <Ionicons
                          name="person-circle-outline"
                          size={18}
                          color={Colors.primary}
                        />
                        <Text style={styles.buyerName} numberOfLines={1}>
                          {sale.buyer_name}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusPill,
                          isPaid ? styles.statusPaid : styles.statusPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            isPaid
                              ? styles.statusTextPaid
                              : styles.statusTextPending,
                          ]}
                        >
                          {isPaid ? 'LUNAS' : sale.status}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.saleProductTitle} numberOfLines={2}>
                      {sale.product_title}
                    </Text>
                    <View style={styles.saleBottomRow}>
                      <Text style={styles.saleMeta}>
                        {sale.buyer_email} • {sale.payment_method} •{' '}
                        {formatShortDate(sale.paid_at || sale.created_at)}
                      </Text>
                      <Text style={styles.saleAmount}>
                        +{formatRupiah(sale.amount)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        }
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
  headerWrap: {
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  balanceCard: {
    backgroundColor: '#1E3A8A',
    borderRadius: 20,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.card,
  },
  balanceTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  storeTextWrap: {
    flex: 1,
    gap: 2,
  },
  storeName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  balanceLabel: {
    fontSize: 12,
    color: '#BFDBFE',
  },
  promoPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  promoPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  balanceAmount: {
    fontSize: 30,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickBtnLight: {
    flex: 1,
    height: 42,
    borderRadius: Radius.pill,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickBtnLightText: {
    ...Typography.captionBold,
    color: Colors.textPrimary,
  },
  quickBtnBlue: {
    flex: 1,
    height: 42,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickBtnBlueText: {
    ...Typography.captionBold,
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.md,
    alignItems: 'center',
    gap: 2,
    ...Shadows.soft,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statLabel: {
    ...Typography.caption,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.headingMedium,
  },
  sectionCount: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  productRow: {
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
  productThumbBox: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  productThumb: {
    width: '100%',
    height: '100%',
  },
  rowPressed: {
    opacity: 0.85,
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productTitle: {
    ...Typography.bodyMedium,
  },
  productPrice: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  promoPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editStoreBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inactivePill: {
    backgroundColor: Colors.errorSurface,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: Radius.pill,
  },
  inactivePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.error,
  },
  editIconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  salesSection: {
    marginTop: Spacing.md,
    gap: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  emptySalesBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  emptySalesText: {
    ...Typography.caption,
    textAlign: 'center',
  },
  saleCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: Spacing.md,
    gap: 6,
    ...Shadows.soft,
  },
  saleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  buyerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  buyerName: {
    ...Typography.bodyMedium,
    fontSize: 13.5,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  statusPaid: {
    backgroundColor: '#DCFCE7',
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusTextPaid: {
    color: '#15803D',
  },
  statusTextPending: {
    color: '#B45309',
  },
  saleProductTitle: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  saleBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginTop: 2,
  },
  saleMeta: {
    ...Typography.caption,
    fontSize: 11,
    flex: 1,
  },
  saleAmount: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#16A34A',
  },
});
