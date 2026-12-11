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
import { ProductDetail, productApi } from '../api/productApi';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetail'>;

export function ProductDetailScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const user = useAuthStore((s) => s.user);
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
      setError(err instanceof Error ? err.message : 'Gagal memuat detail produk');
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Soft-Tinted Hero Header (sesuai referensi kanan) */}
        <View style={styles.heroSection}>
          <View style={styles.heroTopBar}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.circleIconBtn}
            >
              <Ionicons
                name="chevron-back"
                size={20}
                color={Colors.textPrimary}
              />
            </Pressable>
            <Pressable
              onPress={() =>
                navigation.navigate('StoreProfile', { storeId: product.store_id })
              }
              style={styles.circleIconBtn}
            >
              <Ionicons
                name="storefront-outline"
                size={18}
                color={Colors.textPrimary}
              />
            </Pressable>
          </View>

          <Text style={styles.heroTitle}>{product.title}</Text>
          <Text style={styles.heroSubtitle}>
            {product.store?.name ?? product.store_name} •{' '}
            {product.category_name ?? product.category_id}
          </Text>

          <View style={styles.heroShowcaseRow}>
            <View style={styles.priceBlock}>
              <Text style={styles.priceLabel}>Harga</Text>
              <Text style={styles.priceValue}>{formatRupiah(product.price)}</Text>
            </View>
            <View style={styles.previewWrap}>
              {previewUrl ? (
                <Image
                  source={{ uri: previewUrl }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
              ) : (
                <Ionicons
                  name="document-text-outline"
                  size={44}
                  color={Colors.primary}
                />
              )}
            </View>
          </View>
        </View>

        {/* White Rounded-Top Sheet (sesuai referensi kanan) */}
        <View style={styles.sheetBody}>
          <View style={styles.descHeader}>
            <Text style={styles.sectionTitle}>Deskripsi</Text>
            <FormatBadge format={product.file_format} accent />
          </View>
          <Text style={styles.descText}>{product.description}</Text>

          <View style={styles.specSection}>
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
              <View style={styles.specChipActive}>
                <Text style={styles.specChipActiveLabel}>Akses</Text>
                <Text style={styles.specChipActiveValue}>Permanen</Text>
              </View>
            </View>
          </View>

          <Pressable
            onPress={() =>
              navigation.navigate('StoreProfile', { storeId: product.store_id })
            }
            style={styles.storeCard}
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
        </View>
      </ScrollView>

      {/* Bottom Action Bar (sesuai referensi kanan) */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={() =>
            navigation.navigate('StoreProfile', { storeId: product.store_id })
          }
          style={styles.bottomIconBtn}
        >
          <Ionicons
            name="storefront-outline"
            size={20}
            color={Colors.textPrimary}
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
    backgroundColor: Colors.primaryLight,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: Colors.surface,
  },
  heroSection: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 40,
    gap: Spacing.xs,
  },
  heroTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  circleIconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.soft,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 28,
  },
  heroSubtitle: {
    ...Typography.caption,
    fontSize: 13,
  },
  heroShowcaseRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  priceBlock: {
    gap: 2,
  },
  priceLabel: {
    ...Typography.caption,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primary,
  },
  previewWrap: {
    width: 170,
    height: 118,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  sheetBody: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -24,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  descHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...Typography.headingMedium,
  },
  descText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  specSection: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  specRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  specChip: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  specChipLabel: {
    ...Typography.caption,
    fontSize: 11,
  },
  specChipValue: {
    ...Typography.bodyMedium,
    fontSize: 13,
  },
  specChipActive: {
    flex: 1,
    backgroundColor: Colors.textPrimary,
    borderRadius: 12,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  specChipActiveLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.72)',
  },
  specChipActiveValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginTop: Spacing.xs,
  },
  storeIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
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
  },
  storeSub: {
    ...Typography.caption,
  },
  bottomBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  bottomIconBtn: {
    width: 50,
    height: 50,
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCta: {
    flex: 1,
  },
});
