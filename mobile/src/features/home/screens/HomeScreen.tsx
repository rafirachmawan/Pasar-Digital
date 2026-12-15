import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ProductCard } from '../../../core/components/ProductCard';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { homeApi } from '../api/homeApi';
import { HomeFeed, ProductItem } from '../api/homeTypes';
import { HomeNavbar } from './components/HomeNavbar';

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  all: 'flash-outline',
  pdf: 'book-outline',
  worksheet: 'document-text-outline',
  apk: 'phone-portrait-outline',
  script: 'code-slash-outline',
  prompt: 'sparkles-outline',
  template: 'layers-outline',
};

export function HomeScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const searchFocusTrigger = useAuthStore((s) => s.searchFocusTrigger);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const bannerScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numColumns = width >= 1024 ? 4 : width >= 640 ? 3 : 2;
  const contentWidth = Math.min(width, 960);
  const bannerWidth = contentWidth - Spacing.lg * 2;

  const loadHome = useCallback(
    async (refresh = false) => {
      if (refresh) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);
      try {
        const data = await homeApi.fetchHome({
          q: search.trim() || undefined,
          category: selectedCategory,
        });
        setFeed(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat beranda');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [search, selectedCategory]
  );

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  useEffect(() => {
    if (searchFocusTrigger > 0) {
      const id = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(id);
    }
  }, [searchFocusTrigger]);

  const products = feed?.products ?? [];
  const banners = feed?.banners ?? [];

  useEffect(() => {
    if (banners.length <= 1 || bannerWidth <= 0) return;
    const timer = setInterval(() => {
      setActiveBannerIdx((prev) => {
        const next = (prev + 1) % banners.length;
        bannerScrollRef.current?.scrollTo({
          x: next * bannerWidth,
          animated: true,
        });
        return next;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length, bannerWidth]);

  if (isLoading && !feed) {
    return (
      <SafeAreaView style={styles.loadingSafe} edges={['top']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && !feed) {
    return (
      <SafeAreaView style={styles.loadingSafe} edges={['top']}>
        <AppErrorView message={error} onRetry={() => loadHome()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        key={`grid-${numColumns}`}
        data={products}
        numColumns={numColumns}
        keyExtractor={(item: ProductItem) => item.id}
        columnWrapperStyle={styles.columnWrap}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 112 + insets.bottom },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadHome(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            {/* Dark Navy-Blue Curved Header (mengacu referensi Shopify Layar 3) */}
            <View style={styles.darkHeroHeader}>
              <HomeNavbar
                user={user}
                onPressStore={() => {
                  if (!user) {
                    navigation.navigate('Login');
                    return;
                  }
                  navigation.navigate(
                    user.has_store ? 'SellerDashboard' : 'OpenStore'
                  );
                }}
                onPressLibrary={() =>
                  navigation.navigate('MainTabs', { screen: 'Library' } as never)
                }
                onPressProfile={() =>
                  navigation.navigate('MainTabs', { screen: 'Profile' } as never)
                }
              />

              {/* White Search Pill inside dark header */}
              <View style={styles.searchRow}>
                <View style={styles.searchPill}>
                  <Ionicons
                    name="search-outline"
                    size={18}
                    color={Colors.textSecondary}
                  />
                  <TextInput
                    ref={searchInputRef}
                    value={search}
                    onChangeText={setSearch}
                    onSubmitEditing={() => loadHome()}
                    placeholder="Cari PDF, worksheet, .apk, script..."
                    placeholderTextColor={Colors.textSecondary}
                    returnKeyType="search"
                    style={styles.searchInput}
                  />
                  {search.length > 0 ? (
                    <Pressable onPress={() => setSearch('')} hitSlop={8}>
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => {
                    setSearch('');
                    setSelectedCategory('all');
                  }}
                  style={styles.filterBtn}
                >
                  <Ionicons
                    name="options-outline"
                    size={18}
                    color={Colors.textPrimary}
                  />
                </Pressable>
              </View>

              {/* Hero Promo Auto-Slider */}
              {banners.length > 0 ? (
                <View style={styles.heroWrapper}>
                  <ScrollView
                    ref={bannerScrollRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={(e) => {
                      const idx = Math.round(
                        e.nativeEvent.contentOffset.x / Math.max(bannerWidth, 1)
                      );
                      setActiveBannerIdx(idx);
                    }}
                  >
                    {banners.map((banner) => (
                      <Pressable
                        key={banner.id}
                        onPress={() => {
                          if (banner.target_product_id) {
                            navigation.navigate('ProductDetail', {
                              productId: banner.target_product_id,
                            });
                          }
                        }}
                        style={[styles.heroCard, { width: bannerWidth }]}
                      >
                        <View style={styles.heroLeft}>
                          <Text style={styles.heroStore}>{banner.store_name}</Text>
                          <Text style={styles.heroTitle} numberOfLines={2}>
                            {banner.title}
                          </Text>
                          <View style={styles.heroCta}>
                            <Text style={styles.heroCtaText}>Lihat Promo</Text>
                          </View>
                        </View>
                        <Image
                          source={{ uri: banner.banner_url }}
                          style={styles.heroImage}
                          resizeMode="cover"
                        />
                      </Pressable>
                    ))}
                  </ScrollView>

                  {banners.length > 1 ? (
                    <View style={styles.dotsRow}>
                      {banners.map((b, i) => (
                        <View
                          key={b.id}
                          style={[
                            styles.dot,
                            i === activeBannerIdx && styles.dotActive,
                          ]}
                        />
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* White Body Content */}
            <View style={styles.bodyHeader}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryList}
              >
                {(feed?.categories ?? []).map((cat) => {
                  const active = cat.id === selectedCategory;
                  const iconName = CATEGORY_ICONS[cat.id] ?? 'pricetag-outline';
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setSelectedCategory(cat.id)}
                      style={styles.categoryItem}
                    >
                      <View
                        style={[
                          styles.categoryTile,
                          active && styles.categoryTileActive,
                        ]}
                      >
                        <Ionicons
                          name={iconName}
                          size={20}
                          color={active ? '#FFFFFF' : Colors.primary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryLabel,
                          active && styles.categoryLabelActive,
                        ]}
                        numberOfLines={1}
                      >
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeading}>Produk Populer</Text>
                <Pressable onPress={() => setSelectedCategory('all')}>
                  <Text style={styles.viewAllText}>Lihat Semua</Text>
                </Pressable>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="cube-outline"
            title="Produk tidak ditemukan"
            subtitle="Coba ubah kata kunci pencarian atau pilih kategori lain."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.gridItem}>
            <ProductCard
              title={item.title}
              storeName={item.store_name}
              price={item.price}
              fileFormat={item.file_format}
              imageUrl={item.preview_urls[0]}
              onPress={() =>
                navigation.navigate('ProductDetail', { productId: item.id })
              }
            />
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingSafe: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  listContent: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    flexGrow: 1,
  },
  header: {
    marginBottom: Spacing.md,
  },
  darkHeroHeader: {
    backgroundColor: '#0F172A',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.lg,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: Spacing.md,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  searchPill: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    ...Typography.body,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroWrapper: {
    gap: Spacing.sm,
  },
  heroCard: {
    height: 148,
    borderRadius: 18,
    backgroundColor: '#1E3A8A',
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    overflow: 'hidden',
  },
  heroLeft: {
    flex: 1,
    gap: Spacing.xs,
    alignItems: 'flex-start',
  },
  heroStore: {
    fontSize: 10,
    fontWeight: '700',
    color: '#93C5FD',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 21,
  },
  heroCta: {
    marginTop: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  heroCtaText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroImage: {
    width: 102,
    height: 102,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#60A5FA',
  },
  bodyHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    gap: Spacing.lg,
  },
  categoryList: {
    gap: Spacing.md,
    paddingVertical: 2,
  },
  categoryItem: {
    alignItems: 'center',
    width: 64,
    gap: 6,
  },
  categoryTile: {
    width: 50,
    height: 50,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTileActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
    ...Shadows.button,
  },
  categoryLabel: {
    ...Typography.caption,
    fontSize: 11,
    textAlign: 'center',
  },
  categoryLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: {
    ...Typography.headingMedium,
    fontSize: 16,
  },
  viewAllText: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  columnWrap: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  gridItem: {
    flex: 1,
  },
});
