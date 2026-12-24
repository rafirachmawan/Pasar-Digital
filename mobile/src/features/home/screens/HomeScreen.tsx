import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "../../../core/components/ProductCard";
import { FlashSaleSection } from "../components/FlashSaleSection";
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from "../../../core/components/StateViews";
import {
  Colors,
  Radius,
  Shadows,
  Spacing,
  Typography,
} from "../../../core/theme";
import { RootStackParamList } from "../../../navigation/RootNavigator";
import { useAuthStore } from "../../auth/hooks/useAuthStore";
import { useCartStore } from "../../cart/hooks/useCartStore";
import { notificationApi } from "../../notifications/api/notificationApi";
import { HomeSortOption, homeApi } from "../api/homeApi";
import { HomeFeed, ProductItem } from "../api/homeTypes";
import { HomeNavbar } from "./components/HomeNavbar";

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  all: "flash-outline",
  pdf: "book-outline",
  storybook: "volume-high-outline",
  worksheet: "document-text-outline",
  apk: "phone-portrait-outline",
  script: "code-slash-outline",
  prompt: "sparkles-outline",
  template: "layers-outline",
};

export function HomeScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const searchFocusTrigger = useAuthStore((s) => s.searchFocusTrigger);
  const cartItems = useCartStore((s) => s.items);
  const addToCart = useCartStore((s) => s.addItem);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortOption, setSortOption] = useState<HomeSortOption>("popular");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const bannerScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const PAGE_SIZE = 10;

  const numColumns = width >= 1024 ? 4 : width >= 640 ? 3 : 2;
  const contentWidth = Math.min(width, 960);
  const bannerWidth = contentWidth - Spacing.lg * 2;

  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      setDebouncedSearch("");
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadHome = useCallback(
    async (refresh = false, silent = false) => {
      if (refresh) setIsRefreshing(true);
      else if (!silent) setIsLoading(true);
      setError(null);
      try {
        const data = await homeApi.fetchHome({
          q: debouncedSearch || undefined,
          category: selectedCategory,
          sort: sortOption,
          limit: PAGE_SIZE,
          offset: 0,
        });
        setFeed(data);
        setHasMore(Boolean(data.pagination?.has_more));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat beranda");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [debouncedSearch, selectedCategory, sortOption],
  );

  const handleLoadMore = useCallback(async () => {
    if (isLoading || isRefreshing || isLoadingMore || !hasMore || !feed) return;
    setIsLoadingMore(true);
    try {
      const next = await homeApi.fetchHome({
        q: debouncedSearch || undefined,
        category: selectedCategory,
        sort: sortOption,
        limit: PAGE_SIZE,
        offset: feed.products.length,
      });
      setFeed((prev) => {
        if (!prev) return next;
        const existingIds = new Set(prev.products.map((p) => p.id));
        const merged = [
          ...prev.products,
          ...next.products.filter((p) => !existingIds.has(p.id)),
        ];
        return { ...prev, products: merged };
      });
      setHasMore(Boolean(next.pagination?.has_more));
    } catch {
      // Abaikan error load more sementara
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    isLoading,
    isRefreshing,
    isLoadingMore,
    hasMore,
    feed,
    debouncedSearch,
    selectedCategory,
    sortOption,
  ]);

  useEffect(() => {
    loadHome(false, false);
  }, [loadHome]);

  useFocusEffect(
    useCallback(() => {
      loadHome(false, true);
      if (user) {
        notificationApi
          .fetchAll()
          .then((list) => {
            setUnreadCount(list.filter((n) => !n.is_read).length);
          })
          .catch(() => {});
      } else {
        setUnreadCount(0);
      }
    }, [loadHome, user]),
  );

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
    if (banners.length > 0 && activeBannerIdx >= banners.length) {
      setActiveBannerIdx(0);
    }
  }, [banners.length, activeBannerIdx]);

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
      <SafeAreaView style={styles.loadingSafe} edges={["top"]}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && !feed) {
    return (
      <SafeAreaView style={styles.loadingSafe} edges={["top"]}>
        <AppErrorView message={error} onRetry={() => loadHome()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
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
        onEndReached={() => void handleLoadMore()}
        onEndReachedThreshold={0.4}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews
        ListFooterComponent={
          products.length > 0 ? (
            <View style={styles.footerLoader}>
              {isLoadingMore ? (
                <View style={styles.footerLoadingRow}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={styles.footerLoaderText}>
                    Memuat produk lainnya...
                  </Text>
                </View>
              ) : !hasMore ? (
                <Text style={styles.footerEndText}>
                  Semua produk telah ditampilkan
                </Text>
              ) : null}
            </View>
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadHome(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            {/* Clean Light Header (profesional, kontras tinggi, selaras footer) */}
            <View style={styles.cleanHeader}>
              <HomeNavbar
                unreadCount={unreadCount}
                onPressNotification={() => {
                  if (!user) {
                    Alert.alert(
                      "Notifikasi Digimart",
                      "Masuk ke akun Anda untuk melihat pembaruan pesanan, penjualan, dan pesan masuk."
                    );
                    return;
                  }
                  navigation.navigate("Notifications");
                }}
              />

              {/* Clean Search Pill */}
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
                    <Pressable onPress={() => setSearch("")} hitSlop={8}>
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => setShowFilterModal(true)}
                  style={styles.filterBtn}
                  accessibilityLabel="Urutkan dan Filter"
                >
                  <Ionicons
                    name="options-outline"
                    size={18}
                    color={
                      sortOption !== "popular" || selectedCategory !== "all"
                        ? Colors.primary
                        : Colors.textPrimary
                    }
                  />
                  {sortOption !== "popular" || selectedCategory !== "all" ? (
                    <View style={styles.filterActiveDot} />
                  ) : null}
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
                        e.nativeEvent.contentOffset.x /
                          Math.max(bannerWidth, 1),
                      );
                      setActiveBannerIdx(idx);
                    }}
                  >
                    {banners.map((banner) => (
                      <Pressable
                        key={banner.id}
                        onPress={() => {
                          if (banner.target_product_id) {
                            navigation.navigate("ProductDetail", {
                              productId: banner.target_product_id,
                            });
                          }
                        }}
                        style={({ pressed }) => [
                          styles.heroCard,
                          { width: bannerWidth },
                          pressed && styles.heroCardPressed,
                        ]}
                      >
                        <View style={styles.heroLeft}>
                          <View style={styles.heroStorePill}>
                            <Text style={styles.heroStore} numberOfLines={1}>
                              {banner.store_name}
                            </Text>
                          </View>
                          <Text style={styles.heroTitle} numberOfLines={2}>
                            {banner.title}
                          </Text>
                          <View style={styles.heroCta}>
                            <Text style={styles.heroCtaText}>Lihat Promo</Text>
                            <Ionicons
                              name="arrow-forward"
                              size={12}
                              color="#1D4ED8"
                            />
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
                  const iconName = CATEGORY_ICONS[cat.id] ?? "pricetag-outline";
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
                          color={active ? "#FFFFFF" : Colors.primary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryLabel,
                          active && styles.categoryLabelActive,
                        ]}
                        numberOfLines={2}
                      >
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <FlashSaleSection
                onPressProduct={(pid) =>
                  navigation.navigate("ProductDetail", { productId: pid })
                }
              />

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeading}>Produk Populer</Text>
                <Pressable onPress={() => setSelectedCategory("all")}>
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
        renderItem={({ item }) => {
          const inCart = cartItems.some((c) => c.id === item.id);
          return (
            <View style={styles.gridItem}>
              <ProductCard
                title={item.title}
                storeName={item.store_name}
                price={item.price}
                originalPrice={item.original_price}
                fileFormat={item.file_format}
                imageUrl={item.preview_urls[0]}
                soldCount={item.sold_count}
                ratingAvg={item.rating_avg}
                inCart={inCart}
                onPressAdd={() => {
                  if (user?.store_id && user.store_id === item.store_id) {
                    Alert.alert(
                      "Produk Toko Sendiri",
                      "Anda tidak dapat membeli atau memasukkan produk dari toko Anda sendiri ke keranjang."
                    );
                    return;
                  }
                  addToCart(item);
                }}
                onPress={() =>
                  navigation.navigate("ProductDetail", { productId: item.id })
                }
              />
            </View>
          );
        }}
      />

      <Modal
        visible={showFilterModal}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowFilterModal(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 16) + Spacing.md },
            ]}
            onPress={() => {}}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Urutkan & Filter Produk</Text>
              <Pressable onPress={() => setShowFilterModal(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </Pressable>
            </View>

            {(
              [
                { id: "popular", label: "Terlaris (Paling Banyak Terjual)", icon: "flame-outline" },
                { id: "newest", label: "Terbaru", icon: "time-outline" },
                {
                  id: "price_asc",
                  label: "Harga Termurah",
                  icon: "arrow-down-outline",
                },
                {
                  id: "price_desc",
                  label: "Harga Termahal",
                  icon: "arrow-up-outline",
                },
              ] as const
            ).map((opt) => {
              const active = sortOption === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    setSortOption(opt.id);
                    setShowFilterModal(false);
                  }}
                  style={[styles.sortRow, active && styles.sortRowActive]}
                >
                  <Ionicons
                    name={opt.icon}
                    size={18}
                    color={active ? Colors.primary : Colors.textSecondary}
                  />
                  <Text
                    style={[styles.sortLabel, active && styles.sortLabelActive]}
                  >
                    {opt.label}
                  </Text>
                  {active ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={Colors.primary}
                    />
                  ) : null}
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => {
                setSearch("");
                setDebouncedSearch("");
                setSelectedCategory("all");
                setSortOption("popular");
                setShowFilterModal(false);
              }}
              style={styles.resetFilterBtn}
            >
              <Text style={styles.resetFilterText}>Reset Semua Filter</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
    backgroundColor: Colors.background,
  },
  listContent: {
    width: "100%",
    maxWidth: 960,
    alignSelf: "center",
    backgroundColor: Colors.surface,
    flexGrow: 1,
  },
  header: {
    marginBottom: Spacing.md,
  },
  cleanHeader: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF2F7",
    gap: Spacing.md,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  searchPill: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    ...Typography.body,
    color: Colors.textPrimary,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  heroWrapper: {
    gap: Spacing.sm,
  },
  heroCard: {
    height: 148,
    borderRadius: 20,
    backgroundColor: "#1D4ED8",
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
    overflow: "hidden",
    ...Shadows.card,
  },
  heroCardPressed: {
    opacity: 0.92,
  },
  heroLeft: {
    flex: 1,
    gap: 6,
    alignItems: "flex-start",
  },
  heroStorePill: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  heroStore: {
    fontSize: 10,
    fontWeight: "700",
    color: "#E0E7FF",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#FFFFFF",
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  heroCta: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  heroCtaText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1D4ED8",
  },
  heroImage: {
    width: 102,
    height: 102,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.25)",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: "#CBD5E1",
  },
  dotActive: {
    width: 18,
    backgroundColor: Colors.primary,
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
    alignItems: "center",
    width: 78,
    gap: 6,
  },
  categoryTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  categoryTileActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
    ...Shadows.button,
  },
  categoryLabel: {
    ...Typography.caption,
    fontSize: 11,
    textAlign: "center",
  },
  categoryLabelActive: {
    color: Colors.primary,
    fontWeight: "700",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  filterActiveDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  footerLoader: {
    paddingVertical: Spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  footerLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  footerLoaderText: {
    ...Typography.caption,
    color: Colors.primary,
  },
  footerEndText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 11.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.56)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.sm,
    width: "100%",
    maxWidth: 540,
    alignSelf: "center",
    ...Shadows.card,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: "#CBD5E1",
    alignSelf: "center",
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  modalTitle: {
    ...Typography.headingMedium,
    fontSize: 16,
  },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  sortRowActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  sortLabel: {
    flex: 1,
    ...Typography.bodyMedium,
    fontSize: 14,
  },
  sortLabelActive: {
    color: Colors.primaryDark,
    fontWeight: "700",
  },
  resetFilterBtn: {
    marginTop: Spacing.xs,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resetFilterText: {
    ...Typography.captionBold,
    color: Colors.textSecondary,
  },
});
