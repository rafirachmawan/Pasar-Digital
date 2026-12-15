import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { FormatBadge } from '../../../core/components/FormatBadge';
import { AppErrorView, AppLoadingView } from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { useCartStore } from '../../cart/hooks/useCartStore';
import { ProductDetail, productApi } from '../api/productApi';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetail'>;

export function ProductDetailScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const user = useAuthStore((s) => s.user);
  const cartItems = useCartStore((s) => s.items);
  const addToCart = useCartStore((s) => s.addItem);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await productApi.fetchDetail(productId);
      setProduct(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat detail produk'
      );
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingSafe}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.loadingSafe}>
        <AppErrorView
          message={error ?? 'Produk tidak ditemukan'}
          onRetry={loadDetail}
        />
      </SafeAreaView>
    );
  }

  const previewUrl = product.preview_urls[0];
  const inCart = cartItems.some((c) => c.id === product.id);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Clean Top App Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.circleIconBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          Detail Produk
        </Text>
        <Pressable
          onPress={() =>
            navigation.navigate('MainTabs', { screen: 'Cart' } as never)
          }
          style={({ pressed }) => [styles.circleIconBtn, pressed && styles.pressed]}
          accessibilityLabel="Keranjang"
        >
          <Ionicons name="cart-outline" size={20} color={Colors.textPrimary} />
          {cartItems.length > 0 ? (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>
                {cartItems.length > 9 ? '9+' : cartItems.length}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerMax}>
          {/* Full-Width Preview Media Card */}
          <View style={styles.mediaCard}>
            {previewUrl ? (
              <Image
                source={{ uri: previewUrl }}
                style={styles.previewImage}
                resizeMode="cover"
              />
            ) : (
              <Ionicons
                name="document-text-outline"
                size={48}
                color={Colors.primary}
              />
            )}
            <View style={styles.mediaFormatOverlay}>
              <FormatBadge format={product.file_format} accent />
            </View>
          </View>

          {/* Price & Title Card */}
          <View style={styles.infoCard}>
            <View style={styles.priceRow}>
              <Text style={styles.priceValue}>
                {formatRupiah(product.price)}
              </Text>
              <View style={styles.trustPill}>
                <Ionicons
                  name="shield-checkmark"
                  size={12}
                  color={Colors.primary}
                />
                <Text style={styles.trustText}>Akses Permanen</Text>
              </View>
            </View>

            <Text style={styles.productTitle}>{product.title}</Text>

            <View style={styles.categoryRow}>
              <View style={styles.categoryPill}>
                <Text style={styles.categoryPillText}>
                  {product.category_name ?? product.category_id}
                </Text>
              </View>
              <Text style={styles.sizeHint}>
                • Ukuran {product.file_size_mb.toFixed(1)} MB
              </Text>
            </View>
          </View>

          {/* Store Card */}
          <Pressable
            onPress={() =>
              navigation.navigate('StoreProfile', { storeId: product.store_id })
            }
            style={({ pressed }) => [styles.storeCard, pressed && styles.pressed]}
          >
            <View style={styles.storeIcon}>
              <Ionicons
                name="storefront-outline"
                size={20}
                color={Colors.primary}
              />
            </View>
            <View style={styles.storeInfo}>
              <Text style={styles.storeName}>
                {product.store?.name ?? product.store_name}
              </Text>
              <Text style={styles.storeSub}>
                Lihat katalog toko • Komisi platform 0%
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.textSecondary}
            />
          </Pressable>

          {/* Spec Grid Card */}
          <View style={styles.specCard}>
            <Text style={styles.sectionTitle}>Detail Aset Digital</Text>
            <View style={styles.specRow}>
              <View style={styles.specChip}>
                <Text style={styles.specChipLabel}>Format</Text>
                <Text style={styles.specChipValue}>{product.file_format}</Text>
              </View>
              <View style={styles.specChip}>
                <Text style={styles.specChipLabel}>Ukuran</Text>
                <Text style={styles.specChipValue}>
                  {product.file_size_mb.toFixed(1)} MB
                </Text>
              </View>
              <View style={styles.specChipHighlight}>
                <Text style={styles.specChipLabelHighlight}>Lisensi</Text>
                <Text style={styles.specChipValueHighlight}>Permanen</Text>
              </View>
            </View>
          </View>

          {/* Description Card */}
          <View style={styles.descCard}>
            <Text style={styles.sectionTitle}>Deskripsi Produk</Text>
            <Text style={styles.descText}>{product.description}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomInner}>
          <Pressable
            onPress={() =>
              navigation.navigate('StoreProfile', { storeId: product.store_id })
            }
            style={styles.bottomIconBtn}
            accessibilityLabel="Lihat Toko"
          >
            <Ionicons
              name="storefront-outline"
              size={20}
              color={Colors.textPrimary}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              if (inCart) {
                navigation.navigate('MainTabs', { screen: 'Cart' } as never);
                return;
              }
              addToCart(product);
            }}
            style={[styles.bottomIconBtn, inCart && styles.bottomCartAdded]}
            accessibilityLabel="Tambah ke Keranjang"
          >
            <Ionicons
              name={inCart ? 'checkmark-circle' : 'cart-outline'}
              size={21}
              color={inCart ? Colors.primary : Colors.textPrimary}
            />
          </Pressable>
          <View style={styles.bottomCta}>
            <AppButton
              label={user ? 'Beli Sekarang' : 'Masuk untuk Membeli'}
              iconName={user ? 'bag-check-outline' : 'log-in-outline'}
              onPress={() => {
                if (!user) {
                  navigation.navigate('Login');
                  return;
                }
                navigation.navigate('Checkout', { product });
              }}
            />
          </View>
        </View>
      </View>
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  topBarTitle: {
    ...Typography.headingMedium,
    fontSize: 16,
  },
  circleIconBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
  },
  innerMax: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  mediaCard: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.soft,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  mediaFormatOverlay: {
    position: 'absolute',
    left: Spacing.md,
    bottom: Spacing.md,
  },
  infoCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  productTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 25,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 2,
  },
  categoryPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  sizeHint: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.soft,
  },
  storeIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeInfo: {
    flex: 1,
    gap: 2,
  },
  storeName: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  storeSub: {
    ...Typography.caption,
  },
  specCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.soft,
  },
  sectionTitle: {
    ...Typography.headingMedium,
    fontSize: 15,
  },
  specRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  specChip: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    paddingVertical: 11,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  specChipLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  specChipValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  specChipHighlight: {
    flex: 1,
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingVertical: 11,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  specChipLabelHighlight: {
    fontSize: 11,
    color: Colors.primaryDark,
  },
  specChipValueHighlight: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  descCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  descText: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  bottomBar: {
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  bottomInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  bottomIconBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCartAdded: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  bottomCta: {
    flex: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
