import React from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { FormatBadge } from '../../../core/components/FormatBadge';
import { AppEmptyView } from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { useCartStore } from '../hooks/useCartStore';

export function CartScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const {
    items,
    selectedIds,
    removeItem,
    toggleSelect,
    toggleSelectAll,
    clearCart,
  } = useCartStore();

  const selectedItems = items.filter((item) => selectedIds.includes(item.id));
  const totalSelected = selectedItems.reduce((sum, item) => sum + item.price, 0);
  const allSelected =
    items.length > 0 && selectedItems.length === items.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.headerBar}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconBadge}>
            <Ionicons name="cart" size={19} color={Colors.primary} />
          </View>
          <View style={styles.headerTextWrap}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.headerTitle}>Keranjang Saya</Text>
              {items.length > 0 ? (
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>{items.length}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.headerSub} numberOfLines={1}>
              {items.length > 0
                ? `${selectedIds.length} dari ${items.length} item dipilih untuk checkout`
                : 'Simpan produk digital favoritmu di sini'}
            </Text>
          </View>
        </View>
        {items.length > 0 ? (
          <Pressable
            onPress={clearCart}
            style={({ pressed }) => [
              styles.clearBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="trash-outline" size={14} color={Colors.error} />
            <Text style={styles.clearText}>Kosongkan</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: (items.length > 0 ? 185 : 120) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <AppEmptyView
              iconName="cart-outline"
              title="Keranjang masih kosong"
              subtitle="Tekan tombol + pada produk di Beranda atau Detail Produk untuk menyimpannya di sini."
            />
            <AppButton
              label="Jelajahi Produk"
              iconName="sparkles-outline"
              onPress={() =>
                navigation.navigate('MainTabs', { screen: 'Home' } as never)
              }
            />
          </View>
        }
        renderItem={({ item }) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <Pressable
              onPress={() => toggleSelect(item.id)}
              style={[styles.card, isSelected && styles.cardSelected]}
            >
              {/* Store Header inside Card (ala Shopee) */}
              <View style={styles.cardStoreHeader}>
                <View style={styles.storeLeft}>
                  <Ionicons
                    name="storefront-outline"
                    size={14}
                    color={Colors.primary}
                  />
                  <Text style={styles.storeName} numberOfLines={1}>
                    {item.store_name}
                  </Text>
                </View>
                <FormatBadge format={item.file_format} />
              </View>

              {/* Product Row */}
              <View style={styles.cardBodyRow}>
                <Pressable
                  onPress={() => toggleSelect(item.id)}
                  style={styles.radioWrap}
                  hitSlop={8}
                >
                  <Ionicons
                    name={isSelected ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={isSelected ? Colors.primary : '#CBD5E1'}
                  />
                </Pressable>

                <Pressable
                  onPress={() =>
                    navigation.navigate('ProductDetail', { productId: item.id })
                  }
                  style={styles.thumbBox}
                >
                  {item.preview_urls[0] ? (
                    <Image
                      source={{ uri: item.preview_urls[0] }}
                      style={styles.thumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <Ionicons
                      name="document-text-outline"
                      size={24}
                      color={Colors.textSecondary}
                    />
                  )}
                </Pressable>

                <View style={styles.info}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <View style={styles.priceActionRow}>
                    <Text style={styles.price}>{formatRupiah(item.price)}</Text>
                    <Pressable
                      onPress={() => removeItem(item.id)}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.removeBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color={Colors.error}
                      />
                    </Pressable>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      {items.length > 0 ? (
        <View
          style={[
            styles.checkoutBarWrap,
            { bottom: Math.max(insets.bottom, 10) + 84 },
          ]}
        >
          <View style={styles.checkoutFloatBar}>
            <Pressable
              onPress={toggleSelectAll}
              style={styles.selectAllBtn}
              hitSlop={8}
            >
              <Ionicons
                name={allSelected ? 'checkbox' : 'square-outline'}
                size={21}
                color={allSelected ? Colors.primary : '#94A3B8'}
              />
              <Text style={styles.selectAllText}>Semua</Text>
            </Pressable>

            <View style={styles.totalCol}>
              <Text style={styles.totalLabel}>
                Total ({selectedItems.length} item)
              </Text>
              <Text style={styles.totalValue} numberOfLines={1}>
                {formatRupiah(totalSelected)}
              </Text>
            </View>
            <View style={styles.checkoutBtnWrap}>
              <AppButton
                label={
                  user
                    ? `Checkout (${selectedItems.length})`
                    : 'Masuk & Beli'
                }
                iconName="bag-check-outline"
                disabled={selectedItems.length === 0}
                onPress={() => {
                  if (!user) {
                    navigation.navigate('Login');
                    return;
                  }
                  if (selectedItems.length === 0) return;
                  const ownItem = selectedItems.find(
                    (i) => user.store_id && i.store_id === user.store_id
                  );
                  if (ownItem) {
                    Alert.alert(
                      'Produk Toko Sendiri',
                      `"${ownItem.title}" adalah produk toko Anda sendiri. Hapus centangnya sebelum checkout.`
                    );
                    return;
                  }
                  navigation.navigate('Checkout', {
                    products: selectedItems,
                  });
                }}
              />
            </View>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
    backgroundColor: Colors.background,
    ...Shadows.soft,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  headerIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    ...Typography.headingMedium,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  countPill: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSub: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.error,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    flexGrow: 1,
    backgroundColor: Colors.surface,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  emptyWrap: {
    gap: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.soft,
  },
  cardSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#FAFCFF',
  },
  cardStoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FAFBFD',
  },
  storeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: Spacing.sm,
  },
  storeName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  cardBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  radioWrap: {
    padding: 2,
  },
  thumbBox: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EEF2F7',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: 8,
  },
  title: {
    ...Typography.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  priceActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  removeBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    backgroundColor: Colors.errorSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutBarWrap: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: 'center',
  },
  checkoutFloatBar: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.background,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    ...Shadows.card,
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  selectAllText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  totalCol: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  totalValue: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.primary,
  },
  checkoutBtnWrap: {
    minWidth: 136,
  },
  pressed: {
    opacity: 0.72,
  },
});
