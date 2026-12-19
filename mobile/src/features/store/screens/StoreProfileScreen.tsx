import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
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
import { useCartStore } from '../../cart/hooks/useCartStore';
import { storeApi } from '../api/storeApi';
import { StoreProfileData } from '../api/storeTypes';

type Props = NativeStackScreenProps<RootStackParamList, 'StoreProfile'>;

export function StoreProfileScreen({ route, navigation }: Props) {
  const { storeId } = route.params;
  const { width } = useWindowDimensions();
  const numColumns = width >= 640 ? 3 : 2;
  const user = useAuthStore((s) => s.user);
  const cartItems = useCartStore((s) => s.items);
  const addToCart = useCartStore((s) => s.addItem);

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
            <View style={styles.storeCardWrap}>
              <View style={styles.storeCardTop}>
                {data.store.logo_url ? (
                  <Image
                    source={{ uri: data.store.logo_url }}
                    style={styles.logo}
                  />
                ) : null}
                <View style={styles.storeInfo}>
                  <Text style={styles.storeName}>{data.store.name}</Text>
                  <Text style={styles.storeDesc}>{data.store.description}</Text>
                  <Text style={styles.followerText}>
                    {data.store.follower_count ?? 0} Pengikut •{' '}
                    {data.products.length} Produk
                  </Text>
                </View>
              </View>

              <View style={styles.storeActionsRow}>
                <Pressable
                  onPress={async () => {
                    if (!user) {
                      navigation.navigate('Login');
                      return;
                    }
                    try {
                      const res = await storeApi.toggleFollow(data.store.id);
                      setData((prev) =>
                        prev
                          ? {
                              ...prev,
                              store: {
                                ...prev.store,
                                follower_count: res.follower_count,
                                is_following: res.is_following,
                              },
                            }
                          : prev
                      );
                    } catch {
                      // Abaikan
                    }
                  }}
                  style={[
                    styles.followBtn,
                    data.store.is_following && styles.followBtnActive,
                  ]}
                >
                  <Ionicons
                    name={data.store.is_following ? 'checkmark' : 'add'}
                    size={16}
                    color={data.store.is_following ? Colors.primary : '#FFFFFF'}
                  />
                  <Text
                    style={[
                      styles.followBtnText,
                      data.store.is_following && styles.followBtnTextActive,
                    ]}
                  >
                    {data.store.is_following ? 'Mengikuti' : 'Ikuti Toko'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (!user) {
                      navigation.navigate('Login');
                      return;
                    }
                    navigation.navigate('ChatRoom', {
                      storeId: data.store.id,
                      buyerId: user.id,
                      title: data.store.name,
                    });
                  }}
                  style={styles.chatStoreBtn}
                >
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={16}
                    color={Colors.primary}
                  />
                  <Text style={styles.chatStoreBtnText}>Chat</Text>
                </Pressable>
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
              originalPrice={item.original_price}
              fileFormat={item.file_format}
              imageUrl={item.preview_urls[0]}
              soldCount={item.sold_count}
              ratingAvg={item.rating_avg}
              inCart={cartItems.some((c) => c.id === item.id)}
              onPressAdd={() => {
                if (user?.store_id && user.store_id === item.store_id) {
                  Alert.alert(
                    'Produk Toko Sendiri',
                    'Anda tidak dapat memasukkan produk toko Anda sendiri ke keranjang.'
                  );
                  return;
                }
                addToCart(item);
              }}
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
  storeCardWrap: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.soft,
  },
  storeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  followerText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  storeActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  followBtn: {
    flex: 1,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  followBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  followBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  followBtnTextActive: {
    color: Colors.primary,
  },
  chatStoreBtn: {
    paddingHorizontal: Spacing.lg,
    height: 40,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chatStoreBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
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
