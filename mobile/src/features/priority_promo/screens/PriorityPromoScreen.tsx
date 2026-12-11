import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { AppErrorView, AppLoadingView } from '../../../core/components/StateViews';
import { Colors, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';
import { PriorityPackage, priorityApi } from '../api/priorityApi';

export function PriorityPromoScreen() {
  const navigation = useNavigation();
  const [packages, setPackages] = useState<PriorityPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerUri, setBannerUri] = useState<string | null>(null);
  const [bannerBase64, setBannerBase64] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPackages = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await priorityApi.fetchPackages();
      setPackages(res);
      if (res.length > 0) setSelectedId(res[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat paket prioritas');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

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

  const handleSubscribe = async () => {
    if (!selectedId) {
      Alert.alert('Pilih Paket', 'Silakan pilih paket promosi terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    try {
      await priorityApi.subscribe({
        package_id: selectedId,
        title: bannerTitle.trim() || 'Promo Toko Unggulan',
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
        <AppErrorView message={error} onRetry={loadPackages} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.innerMaxWidth}>
          <Text style={styles.intro}>
            Tampilkan banner toko Anda di slider paling atas Beranda agar lebih mudah ditemukan pembeli.
          </Text>

          <AppTextField
            label="Judul Banner Promosi"
            placeholder="Contoh: Diskon Paket Script & Prompt AI"
            value={bannerTitle}
            onChangeText={setBannerTitle}
            leftIcon="megaphone-outline"
          />

          <Pressable onPress={handlePickBanner} style={styles.bannerPicker}>
            {bannerUri ? (
              <Image source={{ uri: bannerUri }} style={styles.bannerThumb} />
            ) : (
              <Ionicons name="image-outline" size={22} color={Colors.primary} />
            )}
            <Text style={styles.bannerPickerText}>
              {bannerUri ? 'Gambar Banner Dipilih' : 'Pilih Gambar Banner Promosi'}
            </Text>
          </Pressable>

          <View style={styles.pkgList}>
            <Text style={styles.sectionTitle}>Pilih Paket Langganan</Text>
            {packages.map((pkg) => {
              const active = pkg.id === selectedId;
              return (
                <Pressable
                  key={pkg.id}
                  onPress={() => setSelectedId(pkg.id)}
                  style={[styles.pkgCard, active && styles.pkgCardActive]}
                >
                  <View style={styles.pkgInfo}>
                    <Text style={styles.pkgName}>{pkg.name}</Text>
                    <Text style={styles.pkgPrice}>{formatRupiah(pkg.price)}</Text>
                    <Text style={styles.pkgDesc}>{pkg.description}</Text>
                  </View>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={22}
                    color={active ? Colors.primary : Colors.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>

          <AppButton
            label="Aktifkan (Potong Saldo Toko)"
            iconName="flash-outline"
            isLoading={isSubmitting}
            onPress={handleSubscribe}
          />
        </View>
      </ScrollView>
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
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  intro: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  bannerPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: Spacing.md,
  },
  bannerThumb: {
    width: 48,
    height: 32,
    borderRadius: 6,
  },
  bannerPickerText: {
    ...Typography.bodyMedium,
    color: Colors.primary,
    fontSize: 13,
  },
  pkgList: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.headingMedium,
    marginBottom: Spacing.xs,
  },
  pkgCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    ...Shadows.soft,
  },
  pkgCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  pkgInfo: {
    flex: 1,
    gap: 2,
  },
  pkgName: {
    ...Typography.bodyMedium,
  },
  pkgPrice: {
    ...Typography.headingMedium,
    color: Colors.primary,
  },
  pkgDesc: {
    ...Typography.caption,
  },
});
