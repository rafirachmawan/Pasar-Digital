import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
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
import { pickSquareAvatarBase64 } from '../../../core/utils/avatarPicker';
import { formatRupiah, formatShortDate } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { storeApi } from '../api/storeApi';
import { SellerDashboardData } from '../api/storeTypes';
import {
  DateFilterModal,
  DateFilterValue,
  getDateFilterLabel,
  matchesDateFilter,
} from '../components/DateFilterModal';
import { FlashSaleRequestModal } from '../components/FlashSaleRequestModal';
import { SalesAnalyticsCard } from '../components/SalesAnalyticsCard';

const PAGE_SIZE = 6;
const EMPTY_DATE_FILTER: DateFilterValue = {
  preset: 'ALL',
  startDate: null,
  endDate: null,
};

export function SellerDashboardScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, updateAvatar } = useAuthStore();
  const [data, setData] = useState<SellerDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'catalog' | 'sales'>('catalog');
  const [catalogQuery, setCatalogQuery] = useState('');
  const [salesFilter, setSalesFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [dateFilter, setDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [showDateModal, setShowDateModal] = useState(false);
  const [showFlashSaleModal, setShowFlashSaleModal] = useState(false);
  const [visibleCatalogCount, setVisibleCatalogCount] = useState(PAGE_SIZE);
  const [visibleSalesCount, setVisibleSalesCount] = useState(PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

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

  const filteredProducts = catalogQuery.trim()
    ? products.filter((p) =>
        p.title.toLowerCase().includes(catalogQuery.trim().toLowerCase())
      )
    : products;

  const salesByDate = sales.filter((s) =>
    matchesDateFilter(s.paid_at || s.created_at, dateFilter)
  );

  const filteredSales =
    salesFilter === 'ALL'
      ? salesByDate
      : salesByDate.filter((s) =>
          salesFilter === 'PAID' ? s.status === 'PAID' : s.status !== 'PAID'
        );

  const paidRevenueInFilter = filteredSales
    .filter((s) => s.status === 'PAID')
    .reduce((sum, s) => sum + Number(s.amount || 0), 0);

  const isDateFiltered = dateFilter.preset !== 'ALL';

  const totalTabItems =
    activeTab === 'catalog' ? filteredProducts.length : filteredSales.length;
  const visibleCount =
    activeTab === 'catalog' ? visibleCatalogCount : visibleSalesCount;
  const hasMore = visibleCount < totalTabItems;

  const listData =
    activeTab === 'catalog'
      ? filteredProducts.slice(0, visibleCatalogCount)
      : filteredSales.slice(0, visibleSalesCount);

  const handleLoadMore = () => {
    if (!hasMore || isLoadingMore) return;
    setIsLoadingMore(true);
    setTimeout(() => {
      if (activeTab === 'catalog') {
        setVisibleCatalogCount((c) => c + PAGE_SIZE);
      } else {
        setVisibleSalesCount((c) => c + PAGE_SIZE);
      }
      setIsLoadingMore(false);
    }, 180);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={listData as Array<(typeof products)[number] & (typeof sales)[number]>}
        keyExtractor={(item) => `${activeTab}-${item.id}`}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.35}
        onEndReached={handleLoadMore}
        ListFooterComponent={
          totalTabItems > 0 ? (
            <View style={styles.listFooter}>
              {isLoadingMore ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : null}
              <Text style={styles.listFooterText}>
                {hasMore
                  ? `Menampilkan ${Math.min(visibleCount, totalTabItems)} dari ${totalTabItems} ${activeTab === 'catalog' ? 'produk' : 'transaksi'} • Gulir untuk muat lagi`
                  : `Semua ${totalTabItems} ${activeTab === 'catalog' ? 'produk' : 'transaksi'} ditampilkan`}
              </Text>
            </View>
          ) : undefined
        }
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
                <View style={styles.storeIdentityRow}>
                  <Pressable
                    onPress={async () => {
                      const base64 = await pickSquareAvatarBase64();
                      if (!base64) return;
                      setIsUpdatingAvatar(true);
                      try {
                        await updateAvatar(base64);
                        await loadDashboard(true);
                      } catch (err) {
                        Alert.alert(
                          'Gagal Mengganti Foto',
                          err instanceof Error ? err.message : 'Terjadi kesalahan'
                        );
                      } finally {
                        setIsUpdatingAvatar(false);
                      }
                    }}
                    disabled={isUpdatingAvatar}
                    style={styles.storeAvatarWrap}
                    accessibilityLabel="Ganti Foto Toko & Profil"
                  >
                    {store?.logo_url || user?.avatar_url ? (
                      <Image
                        source={{ uri: store?.logo_url || user?.avatar_url }}
                        style={styles.storeAvatar}
                      />
                    ) : (
                      <View style={styles.storeAvatarFallback}>
                        <Ionicons name="storefront" size={20} color="#FFFFFF" />
                      </View>
                    )}
                    <View style={styles.storeCameraBadge}>
                      {isUpdatingAvatar ? (
                        <ActivityIndicator size={9} color="#1E3A8A" />
                      ) : (
                        <Ionicons name="camera" size={11} color="#1E3A8A" />
                      )}
                    </View>
                  </Pressable>
                  <View style={styles.storeTextWrap}>
                    <Text style={styles.storeName}>{store?.name ?? 'Toko Saya'}</Text>
                    <Text style={styles.balanceLabel}>Saldo Aktif</Text>
                  </View>
                </View>
                <View style={styles.promoPillRow}>
                  <View style={styles.promoPill}>
                    <Text style={styles.promoPillText}>
                      {data?.active_promos ?? 0} Promo
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => navigation.navigate('CsChat')}
                    style={styles.editStoreBtn}
                    accessibilityLabel="Hubungi CS Digimart"
                  >
                    <Ionicons name="headset-outline" size={16} color="#FFFFFF" />
                  </Pressable>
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

            {/* Unified Stats Strip */}
            <View style={styles.statsStrip}>
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{data?.total_products ?? 0}</Text>
                <Text style={styles.statLabel}>Produk</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{data?.total_sales ?? 0}</Text>
                <Text style={styles.statLabel}>Terjual</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{data?.active_promos ?? 0}</Text>
                <Text style={styles.statLabel}>Promo</Text>
              </View>
            </View>

            {/* Compact 2-Column Action Bar */}
            <View style={styles.actionRow}>
              <Pressable
                onPress={() => navigation.navigate('UploadProduct')}
                style={({ pressed }) => [
                  styles.primaryActionBtn,
                  pressed && styles.rowPressed,
                ]}
              >
                <Ionicons name="add-circle" size={18} color="#FFFFFF" />
                <Text style={styles.primaryActionText}>Unggah Produk</Text>
              </Pressable>

              {products.length > 0 ? (
                <Pressable
                  onPress={() => setShowFlashSaleModal(true)}
                  style={({ pressed }) => [
                    styles.flashActionBtn,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <Ionicons name="flash" size={16} color="#EA580C" />
                  <Text style={styles.flashActionText}>Ajukan Flash Sale</Text>
                </Pressable>
              ) : null}
            </View>

            <SalesAnalyticsCard />

            {/* Segmented Tab Switcher */}
            <View style={styles.tabSwitchWrap}>
              <Pressable
                onPress={() => setActiveTab('catalog')}
                style={[
                  styles.tabSwitchBtn,
                  activeTab === 'catalog' && styles.tabSwitchBtnActive,
                ]}
              >
                <Ionicons
                  name="cube-outline"
                  size={15}
                  color={
                    activeTab === 'catalog'
                      ? Colors.primary
                      : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.tabSwitchText,
                    activeTab === 'catalog' && styles.tabSwitchTextActive,
                  ]}
                >
                  Katalog Saya ({products.length})
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setActiveTab('sales')}
                style={[
                  styles.tabSwitchBtn,
                  activeTab === 'sales' && styles.tabSwitchBtnActive,
                ]}
              >
                <Ionicons
                  name="receipt-outline"
                  size={15}
                  color={
                    activeTab === 'sales'
                      ? Colors.primary
                      : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.tabSwitchText,
                    activeTab === 'sales' && styles.tabSwitchTextActive,
                  ]}
                >
                  Riwayat Pembeli ({sales.length})
                </Text>
              </Pressable>
            </View>

            {activeTab === 'catalog' ? (
              <View style={styles.tabSearchBox}>
                <Ionicons
                  name="search-outline"
                  size={16}
                  color={Colors.textSecondary}
                />
                <TextInput
                  value={catalogQuery}
                  onChangeText={(text) => {
                    setCatalogQuery(text);
                    setVisibleCatalogCount(PAGE_SIZE);
                  }}
                  placeholder="Cari produk di katalog toko..."
                  placeholderTextColor={Colors.textSecondary}
                  style={styles.tabSearchInput}
                />
                {catalogQuery ? (
                  <Pressable
                    onPress={() => {
                      setCatalogQuery('');
                      setVisibleCatalogCount(PAGE_SIZE);
                    }}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="close-circle"
                      size={16}
                      color={Colors.textSecondary}
                    />
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={styles.salesFilterWrap}>
                <View style={styles.filterChipRow}>
                  {(
                    [
                      { id: 'ALL', label: `Semua (${salesByDate.length})` },
                      {
                        id: 'PAID',
                        label: `Lunas (${salesByDate.filter((s) => s.status === 'PAID').length})`,
                      },
                      {
                        id: 'PENDING',
                        label: `Pending (${salesByDate.filter((s) => s.status !== 'PAID').length})`,
                      },
                    ] as const
                  ).map((chip) => {
                    const active = salesFilter === chip.id;
                    return (
                      <Pressable
                        key={chip.id}
                        onPress={() => {
                          setSalesFilter(chip.id);
                          setVisibleSalesCount(PAGE_SIZE);
                        }}
                        style={[
                          styles.filterChip,
                          active && styles.filterChipActive,
                        ]}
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
                      size={14}
                      color={isDateFiltered ? '#FFFFFF' : Colors.primary}
                    />
                    <Text
                      style={[
                        styles.dateFilterBtnText,
                        isDateFiltered && styles.dateFilterBtnTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {getDateFilterLabel(dateFilter)}
                    </Text>
                    {isDateFiltered ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          setDateFilter(EMPTY_DATE_FILTER);
                          setVisibleSalesCount(PAGE_SIZE);
                        }}
                        hitSlop={6}
                      >
                        <Ionicons name="close-circle" size={14} color="#FFFFFF" />
                      </Pressable>
                    ) : null}
                  </Pressable>
                </View>

                {isDateFiltered ? (
                  <View style={styles.dateSummaryBar}>
                    <Ionicons name="stats-chart" size={14} color={Colors.primary} />
                    <Text style={styles.dateSummaryText}>
                      <Text style={styles.dateSummaryBold}>
                        {filteredSales.length} transaksi
                      </Text>
                      {' • Total Lunas '}
                      <Text style={styles.dateSummaryAmount}>
                        {formatRupiah(paidRevenueInFilter)}
                      </Text>
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          activeTab === 'catalog' ? (
            <AppEmptyView
              iconName="cube-outline"
              title={
                catalogQuery.trim()
                  ? 'Produk tidak ditemukan'
                  : 'Belum ada produk'
              }
              subtitle={
                catalogQuery.trim()
                  ? 'Coba kata kunci lain untuk mencari di katalog toko Anda.'
                  : 'Unggah PDF, .apk, script, atau prompter pertama Anda.'
              }
            />
          ) : (
            <AppEmptyView
              iconName="receipt-outline"
              title="Belum ada transaksi"
              subtitle="Riwayat pembeli yang checkout produk Anda akan tampil di sini."
            />
          )
        }
        renderItem={({ item }) => {
          if (activeTab === 'catalog') {
            return (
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
            );
          }

          const isPaid = item.status === 'PAID';
          return (
            <View style={styles.saleCard}>
              <View style={styles.saleTopRow}>
                <View style={styles.buyerWrap}>
                  <Ionicons
                    name="person-circle-outline"
                    size={18}
                    color={Colors.primary}
                  />
                  <Text style={styles.buyerName} numberOfLines={1}>
                    {item.buyer_name}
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
                      isPaid ? styles.statusTextPaid : styles.statusTextPending,
                    ]}
                  >
                    {isPaid ? 'LUNAS' : item.status}
                  </Text>
                </View>
              </View>
              <Text style={styles.saleProductTitle} numberOfLines={2}>
                {item.product_title}
              </Text>
              <View style={styles.saleBottomRow}>
                <Text style={styles.saleMeta}>
                  {item.buyer_email} • {item.payment_method} •{' '}
                  {formatShortDate(item.paid_at || item.created_at)}
                </Text>
                <Text style={styles.saleAmount}>
                  +{formatRupiah(item.amount)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <DateFilterModal
        visible={showDateModal}
        value={dateFilter}
        onClose={() => setShowDateModal(false)}
        onApply={(next) => {
          setDateFilter(next);
          setVisibleSalesCount(PAGE_SIZE);
        }}
      />

      <FlashSaleRequestModal
        visible={showFlashSaleModal}
        products={products}
        onClose={() => setShowFlashSaleModal(false)}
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
  storeIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  storeAvatarWrap: {
    position: 'relative',
  },
  storeAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  storeAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeCameraBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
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
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    ...Shadows.soft,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryActionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...Shadows.button,
  },
  primaryActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  flashActionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  flashActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C2410C',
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
  tabSwitchWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  tabSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabSwitchBtnActive: {
    backgroundColor: Colors.background,
    ...Shadows.soft,
  },
  tabSwitchText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabSwitchTextActive: {
    fontWeight: '700',
    color: Colors.primary,
  },
  tabSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: Spacing.md,
    height: 40,
  },
  tabSearchInput: {
    flex: 1,
    ...Typography.body,
    fontSize: 13,
    paddingVertical: 0,
  },
  filterChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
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
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  salesFilterWrap: {
    gap: 8,
  },
  dateFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: Colors.primaryLight,
    maxWidth: 170,
  },
  dateFilterBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  dateFilterBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  dateFilterBtnTextActive: {
    color: '#FFFFFF',
  },
  dateSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  dateSummaryText: {
    fontSize: 12,
    color: '#334155',
    flex: 1,
  },
  dateSummaryBold: {
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  dateSummaryAmount: {
    fontWeight: '800',
    color: '#16A34A',
  },
  listFooter: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  listFooterText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
