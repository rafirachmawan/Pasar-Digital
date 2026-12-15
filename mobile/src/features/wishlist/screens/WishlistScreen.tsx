import React, { useCallback } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ProductCard } from '../../../core/components/ProductCard';
import { AppEmptyView, AppLoadingView } from '../../../core/components/StateViews';
import { Colors, Spacing } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useCartStore } from '../../cart/hooks/useCartStore';
import { useWishlistStore } from '../hooks/useWishlistStore';

export function WishlistScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { width } = useWindowDimensions();
  const { items, isLoading, loadWishlist } = useWishlistStore();
  const cartItems = useCartStore((s) => s.items);
  const addToCart = useCartStore((s) => s.addItem);

  const numColumns = width >= 1024 ? 4 : width >= 640 ? 3 : 2;

  useFocusEffect(
    useCallback(() => {
      void loadWishlist();
    }, [loadWishlist])
  );

  if (isLoading && items.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        key={`wish-${numColumns}`}
        data={items}
        numColumns={numColumns}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.columnWrap}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => loadWishlist()}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="heart-outline"
            title="Belum ada produk favorit"
            subtitle="Ketuk ikon hati di halaman Detail Produk untuk menyimpannya di sini."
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
              soldCount={item.sold_count}
              ratingAvg={item.rating_avg}
              inCart={cartItems.some((c) => c.id === item.id)}
              onPressAdd={() => {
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    flexGrow: 1,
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
