import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { AppErrorView, AppLoadingView } from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';
import { ProductItem } from '../../home/api/homeTypes';
import { storeApi } from '../../store/api/storeApi';
import { PriorityPackage, priorityApi } from '../api/priorityApi';

export function PriorityPromoScreen() {
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const isCompact = width < 375;
  const [packages, setPackages] = useState<PriorityPackage[]>([]);
  const [storeProducts, setStoreProducts] = useState<ProductItem[]>([]);
  const [storeName, setStoreName] = useState('TOKO ANDA');
  const [storeBalance, setStoreBalance] = useState<number>(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [targetProductId, setTargetProductId] = useState<string | null>(null);
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerUri, setBannerUri] = useState<string | null>(null);
  const [bannerBase64, setBannerBase64] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [pkgRes, dashRes] = await Promise.all([
        priorityApi.fetchPackages(),
        storeApi.fetchMyDashboard().catch(() => null),
      ]);
      setPackages(pkgRes);
      if (pkgRes.length > 0) setSelectedId(pkgRes[0].id);
      if (dashRes) {
        setStoreName(dashRes.store.name);
        setStoreBalance(dashRes.store.balance ?? 0);
        setStoreProducts(dashRes.products);
        if (dashRes.products[0]) {
          setTargetProductId(dashRes.products[0].id);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat paket prioritas'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePickBanner = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      base64: true,
    });
    if (res.canceled || !res.assets[0]) return;
    setBannerUri(res.assets[0].uri);
    setBannerBase64(res.assets[0].base64 ?? undefined);
  };

  const selectedPackage = packages.find((p) => p.id === selectedId) ?? null;

  const handleSubscribe = async () => {
    if (!selectedId) {
      Alert.alert('Pilih Paket', 'Silakan pilih paket promosi terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    try {
      await priorityApi.subscribe({
        package_id: selectedId,
        target_product_id: targetProductId,
        title: bannerTitle.trim() || `Promo ${storeName}`,
        banner_base64: bannerBase64,
        pay_with_balance: true,
      });
      Alert.alert(
        'Promosi Aktif',
        'Banner Toko Prioritas Anda sekarang tampil di slider Beranda.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert(
        'Aktivasi Gagal',
        err instanceof Error ? err.message : 'Saldo toko tidak mencukupi'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppErrorView message={error} onRetry={loadData} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerMaxWidth}>
          {/* Live Preview Banner Beranda */}
          <View style={styles.previewWrap}>
            <View style={styles.previewHeaderRow}>
              <Text style={styles.previewLabel}>Pratinjau di Beranda</Text>
              <Text style={styles.balanceHint}>
                Saldo Toko: {formatRupiah(storeBalance)}
              </Text>
            </View>
            <View style={styles.previewBannerCard}>
              <View style={styles.previewLeft}>
                <View style={styles.previewStorePill}>
                  <Text style={styles.previewStoreText}>
                    {storeName}
                  </Text>
                </View>
                <Text style={styles.previewTitle}>
                  {bannerTitle.trim() || 'Diskon Paket Script & Prompt AI'}
                </Text>
                <View style={styles.previewCta}>
                  <Text style={styles.previewCtaText}>Lihat Promo</Text>
                  <Ionicons name="arrow-forward" size={11} color="#1D4ED8" />
                </View>
              </View>
              <View
                style={[
                  styles.previewThumbBox,
                  isCompact && styles.previewThumbBoxCompact,
                ]}
              >
                {bannerUri ? (
                  <Image
                    source={{ uri: bannerUri }}
                    style={styles.previewThumbImg}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="sparkles-outline" size={28} color="#93C5FD" />
                )}
              </View>
            </View>
          </View>

          {/* Kartu Konten Banner */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Konten Banner</Text>
            <AppTextField
              label="Judul Banner Promosi"
              placeholder="Contoh: Diskon Paket Script & Prompt AI"
              value={bannerTitle}
              onChangeText={setBannerTitle}
              leftIcon="megaphone-outline"
            />

            <Pressable
              onPress={handlePickBanner}
              style={({ pressed }) => [
                styles.bannerPicker,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.pickerIconBox}>
                {bannerUri ? (
                  <Image
                    source={{ uri: bannerUri }}
                    style={styles.bannerThumb}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons
                    name="image-outline"
                    size={20}
                    color={Colors.primary}
                  />
                )}
              </View>
              <View style={styles.pickerTextCol}>
                <Text style={styles.bannerPickerTitle}>
                  {bannerUri
                    ? 'Gambar Banner Dipilih'
                    : 'Unggah Gambar Banner'}
                </Text>
                <Text style={styles.bannerPickerSub}>
                  Ketuk untuk memilih gambar dari galeri (rasio 1:1 / landscape)
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>
          </View>

          {/* Kartu Pilih Produk Target */}
          {storeProducts.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Produk yang Dipromosikan</Text>
              <Text style={styles.cardSub}>
                Pembeli diarahkan ke produk ini saat mengetuk banner.
              </Text>
              <View style={styles.productListWrap}>
                {storeProducts.map((prod) => {
                  const active = prod.id === targetProductId;
                  return (
                    <Pressable
                      key={prod.id}
                      onPress={() => setTargetProductId(prod.id)}
                      style={[
                        styles.productChip,
                        active && styles.productChipActive,
                      ]}
                    >
                      <View style={styles.productChipInfo}>
                        <Text
                          style={[
                            styles.productChipTitle,
                            active && styles.productChipTitleActive,
                          ]}
                        >
                          {prod.title}
                        </Text>
                        <Text
                          style={[
                            styles.productChipPrice,
                            active && styles.productChipPriceActive,
                          ]}
                        >
                          {formatRupiah(prod.price)}
                        </Text>
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={active ? Colors.primary : '#CBD5E1'}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Kartu Pilih Paket Langganan */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pilih Paket Langganan</Text>
            <View style={styles.pkgList}>
              {packages.map((pkg) => {
                const active = pkg.id === selectedId;
                const isBestValue = pkg.duration_days >= 30;
                return (
                  <Pressable
                    key={pkg.id}
                    onPress={() => setSelectedId(pkg.id)}
                    style={[styles.pkgCard, active && styles.pkgCardActive]}
                  >
                    <View style={styles.pkgInfo}>
                      <View style={styles.pkgTitleRow}>
                        <Text style={styles.pkgName}>{pkg.name}</Text>
                        {isBestValue ? (
                          <View style={styles.bestBadge}>
                            <Text style={styles.bestBadgeText}>Hemat</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.pkgPrice}>
                        {formatRupiah(pkg.price)}
                      </Text>
                      <Text style={styles.pkgDesc}>{pkg.description}</Text>
                    </View>
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={active ? Colors.primary : '#CBD5E1'}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomInner}>
          <AppButton
            label={
              selectedPackage
                ? `Aktifkan • ${formatRupiah(selectedPackage.price)}`
                : 'Aktifkan (Potong Saldo Toko)'
            }
            iconName="flash-outline"
            isLoading={isSubmitting}
            onPress={handleSubscribe}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  previewWrap: {
    gap: Spacing.xs,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  balanceHint: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  previewBannerCard: {
    minHeight: 136,
    borderRadius: 20,
    backgroundColor: '#1D4ED8',
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    ...Shadows.card,
  },
  previewLeft: {
    flex: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  previewStorePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  previewStoreText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E0E7FF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 21,
  },
  previewCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  previewCtaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  previewThumbBox: {
    width: 88,
    height: 88,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewThumbBoxCompact: {
    width: 70,
    height: 70,
  },
  previewThumbImg: {
    width: '100%',
    height: '100%',
  },
  card: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.soft,
  },
  cardTitle: {
    ...Typography.headingMedium,
    fontSize: 15,
  },
  cardSub: {
    ...Typography.caption,
    marginTop: -6,
  },
  bannerPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  pickerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bannerThumb: {
    width: '100%',
    height: '100%',
  },
  pickerTextCol: {
    flex: 1,
    gap: 2,
  },
  bannerPickerTitle: {
    ...Typography.bodyMedium,
    fontSize: 13.5,
  },
  bannerPickerSub: {
    ...Typography.caption,
    fontSize: 11,
  },
  productListWrap: {
    gap: Spacing.sm,
  },
  productChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  productChipInfo: {
    flex: 1,
    gap: 3,
  },
  productChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  productChipTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  productChipTitleActive: {
    color: Colors.primaryDark,
  },
  productChipPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  productChipPriceActive: {
    color: Colors.primary,
  },
  pkgList: {
    gap: Spacing.sm,
  },
  pkgCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  pkgCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  pkgInfo: {
    flex: 1,
    gap: 2,
  },
  pkgTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pkgName: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  bestBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  bestBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  pkgPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  pkgDesc: {
    ...Typography.caption,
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
    maxWidth: 540,
    alignSelf: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
