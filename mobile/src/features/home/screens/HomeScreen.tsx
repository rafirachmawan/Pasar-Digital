import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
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
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { ProductCard } from "../../../core/components/ProductCard";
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
import { homeApi } from "../api/homeApi";
import { HomeFeed, ProductItem } from "../api/homeTypes";
import { HomeNavbar } from "./components/HomeNavbar";

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  all: "flash-outline",
  pdf: "book-outline",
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
  const [selectedCategory, setSelectedCategory] = useState("all");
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
    async (refresh = false, silent = false) => {
      if (refresh) setIsRefreshing(true);
      else if (!silent) setIsLoading(true);
      setError(null);
      try {
        const data = await homeApi.fetchHome({
          q: search.trim() || undefined,
          category: selectedCategory,
        });
        setFeed(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat beranda");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [search, selectedCategory],
  );

  useEffect(() => {
    loadHome(false, false);
  }, [loadHome]);

  useFocusEffect(
    useCallback(() => {
      loadHome(false, true);
    }, [loadHome]),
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
                onPressNotification={() => {
                  if (!user) {
                    Alert.alert(
                      "Notifikasi Digimart",
                      "Masuk ke akun Anda untuk melihat pembaruan pesanan dan promo terbaru."
                    );
                    return;
                  }
                  navigation.navigate("OrderHistory");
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
                  onPress={() => {
                    setSearch("");
                    setSelectedCategory("all");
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
                fileFormat={item.file_format}
                imageUrl={item.preview_urls[0]}
                inCart={inCart}
                onPressAdd={() => {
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
    width: 70,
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
});
