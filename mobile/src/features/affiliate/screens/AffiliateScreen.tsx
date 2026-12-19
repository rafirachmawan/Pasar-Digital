import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah, formatShortDate } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import {
  AffiliateDashboard,
  AffiliateEarningItem,
  AffiliateLinkItem,
  affiliateApi,
} from '../api/affiliateApi';

export function AffiliateScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [data, setData] = useState<AffiliateDashboard | null>(null);
  const [activeTab, setActiveTab] = useState<'links' | 'earnings'>('links');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      setData(await affiliateApi.fetchDashboard());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat dashboard affiliate'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const handleShareCode = async (item: AffiliateLinkItem) => {
    try {
      await Share.share({
        message: `Cek produk "${item.product_title}" di Digimart! Gunakan kode affiliate saya saat checkout: ${item.code}`,
      });
    } catch {
      // Abaikan jika dibatalkan
    }
  };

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
        <AppErrorView message={error} onRetry={() => load()} />
      </SafeAreaView>
    );
  }

  const links = data?.links ?? [];
  const earnings = data?.earnings ?? [];
  const listData = activeTab === 'links' ? links : earnings;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={listData as Array<AffiliateLinkItem & AffiliateEarningItem>}
        keyExtractor={(item) => `${activeTab}-${item.id}`}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => load(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Saldo Upah Affiliate</Text>
              <Text style={styles.heroAmount}>
                {formatRupiah(data?.affiliate_balance ?? 0)}
              </Text>
              <Text style={styles.heroSub}>
                Masuk otomatis ke akun Anda setiap ada penjualan dengan kode affiliate Anda.
              </Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.total_links ?? 0}</Text>
                <Text style={styles.statLabel}>Produk</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.total_sales ?? 0}</Text>
                <Text style={styles.statLabel}>Terjual</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue} numberOfLines={1}>
                  {formatRupiah(data?.total_earned ?? 0)}
                </Text>
                <Text style={styles.statLabel}>Total Komisi</Text>
              </View>
            </View>

            <View style={styles.tabRow}>
              <Pressable
                onPress={() => setActiveTab('links')}
                style={[
                  styles.tabBtn,
                  activeTab === 'links' && styles.tabBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'links' && styles.tabTextActive,
                  ]}
                >
                  Produk ({links.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setActiveTab('earnings')}
                style={[
                  styles.tabBtn,
                  activeTab === 'earnings' && styles.tabBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'earnings' && styles.tabTextActive,
                  ]}
                >
                  Riwayat Komisi ({earnings.length})
                </Text>
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          activeTab === 'links' ? (
            <AppEmptyView
              iconName="megaphone-outline"
              title="Belum ada produk affiliate"
              subtitle="Buka produk yang mengaktifkan program affiliate, lalu tekan Promosikan untuk mendapatkan kode komisi."
            />
          ) : (
            <AppEmptyView
              iconName="cash-outline"
              title="Belum ada komisi masuk"
              subtitle="Bagikan kode affiliate Anda agar pembeli menggunakannya saat checkout."
            />
          )
        }
        renderItem={({ item }) => {
          if (activeTab === 'links') {
            const estCommission = Math.round(
              item.price * (item.affiliate_commission_pct / 100)
            );
            return (
              <View style={styles.card}>
                <Pressable
                  onPress={() =>
                    navigation.navigate('ProductDetail', {
                      productId: item.product_id,
                    })
                  }
                  style={styles.cardTop}
                >
                  <View style={styles.thumbBox}>
                    {item.preview_urls?.[0] ? (
                      <Image
                        source={{ uri: item.preview_urls[0] }}
                        style={styles.thumb}
                        resizeMode="cover"
                      />
                    ) : (
                      <Ionicons
                        name="document-text-outline"
                        size={20}
                        color={Colors.primary}
                      />
                    )}
                  </View>
                  <View style={styles.info}>
                    <Text style={styles.title} numberOfLines={2}>
                      {item.product_title}
                    </Text>
                    <Text style={styles.meta}>
                      {item.store_name} • {formatRupiah(item.price)}
                    </Text>
                    <Text style={styles.commissionTag}>
                      Komisi {item.affiliate_commission_pct}% (
                      {formatRupiah(estCommission)}/jual)
                    </Text>
                  </View>
                </Pressable>

                <View style={styles.codeFooter}>
                  <View>
                    <Text style={styles.codeLabel}>Kode Affiliate Anda</Text>
                    <Text style={styles.codeValue} selectable>
                      {item.code}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void handleShareCode(item)}
                    style={styles.shareBtn}
                  >
                    <Ionicons
                      name="share-social-outline"
                      size={15}
                      color="#FFFFFF"
                    />
                    <Text style={styles.shareBtnText}>Bagikan</Text>
                  </Pressable>
                </View>

                <Text style={styles.statsFoot}>
                  Terjual via kode ini: {item.sales_count} • Pendapatan:{' '}
                  {formatRupiah(item.total_earned)}
                </Text>
              </View>
            );
          }

          return (
            <View style={styles.earningCard}>
              <View style={styles.earningIcon}>
                <Ionicons
                  name="arrow-down-outline"
                  size={18}
                  color={Colors.success}
                />
              </View>
              <View style={styles.info}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.product_title}
                </Text>
                <Text style={styles.meta}>
                  {item.store_name} • Komisi {item.commission_pct}% •{' '}
                  {formatShortDate(item.created_at)}
                </Text>
              </View>
              <Text style={styles.earningAmount}>
                +{formatRupiah(item.amount)}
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
    backgroundColor: Colors.background,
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
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  heroCard: {
    backgroundColor: '#1E3A8A',
    borderRadius: 20,
    padding: Spacing.lg,
    gap: 4,
    ...Shadows.card,
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#BFDBFE',
  },
  heroAmount: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12,
    color: '#DBEAFE',
    lineHeight: 17,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: Colors.primaryLight,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  cardTop: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  thumbBox: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...Typography.bodyMedium,
    fontSize: 13.5,
  },
  meta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  commissionTag: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.success,
    marginTop: 2,
  },
  codeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  codeValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primaryDark,
    letterSpacing: 0.6,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  shareBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statsFoot: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  earningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  earningIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.successSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  earningAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.success,
  },
});
