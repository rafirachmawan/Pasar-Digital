import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ProductCard } from '../../../core/components/ProductCard';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { storeApi } from '../api/storeApi';
import { StoreProfileData } from '../api/storeTypes';

type Props = NativeStackScreenProps<RootStackParamList, 'StoreProfile'>;

export function StoreProfileScreen({ route, navigation }: Props) {
  const { storeId } = route.params;
  const { width } = useWindowDimensions();
  const numColumns = width >= 640 ? 3 : 2;

  const [data, setData] = useState<StoreProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStore = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await storeApi.fetchStoreProfile(storeId);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat profil toko');
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppErrorView
          message={error ?? 'Toko tidak ditemukan'}
          onRetry={loadStore}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        key={`store-${numColumns}`}
        data={data.products}
        numColumns={numColumns}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.columnWrap}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.storeCard}>
              {data.store.logo_url ? (
                <Image
                  source={{ uri: data.store.logo_url }}
                  style={styles.logo}
                />
              ) : null}
              <View style={styles.storeInfo}>
                <Text style={styles.storeName}>{data.store.name}</Text>
                <Text style={styles.storeDesc}>{data.store.description}</Text>
              </View>
            </View>
            <Text style={styles.catalogTitle}>
              Katalog Toko ({data.products.length})
            </Text>
          </View>
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="storefront-outline"
            title="Belum ada produk"
            subtitle="Toko ini belum mengunggah produk digital."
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
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  content: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    padding: Spacing.lg,
  },
  headerWrap: {
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.lg,
    ...Shadows.card,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceSubtle,
  },
  storeInfo: {
    flex: 1,
    gap: 4,
  },
  storeName: {
    ...Typography.headingMedium,
  },
  storeDesc: {
    ...Typography.caption,
  },
  catalogTitle: {
    ...Typography.headingMedium,
  },
  columnWrap: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  gridItem: {
    flex: 1,
  },
});
