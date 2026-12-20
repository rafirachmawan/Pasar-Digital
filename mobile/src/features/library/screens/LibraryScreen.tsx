import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { FormatBadge } from '../../../core/components/FormatBadge';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatShortDate } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { EntitlementItem, libraryApi } from '../api/libraryApi';

export function LibraryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<EntitlementItem[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async (refresh = false) => {
    if (!user) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const data = await libraryApi.fetchMyEntitlements();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat koleksi');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadLibrary();
    }, [loadLibrary])
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.guestWrap}>
          <View style={styles.guestIconBox}>
            <Ionicons
              name="folder-open-outline"
              size={34}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.guestTitle}>Koleksi Saya</Text>
          <Text style={styles.guestSub}>
            Masuk terlebih dahulu untuk melihat dan mengunduh produk digital yang sudah Anda beli.
          </Text>
          <View style={styles.guestBtnWrap}>
            <AppButton
              label="Masuk / Daftar"
              iconName="log-in-outline"
              onPress={() => navigation.navigate('Login')}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const handleDownload = async (productId: string) => {
    setDownloadingId(productId);
    try {
      const info = await libraryApi.requestSignedUrl(productId);
      if (Platform.OS === 'web') {
        await Linking.openURL(info.signed_url);
        return;
      }

      const ext = info.file_format.toLowerCase();
      const safeName = `${info.product_id}.${ext}`;
      const targetUri = `${FileSystem.cacheDirectory}${safeName}`;
      const result = await FileSystem.downloadAsync(info.signed_url, targetUri);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(result.uri, {
          dialogTitle: `Buka / Simpan ${info.title}`,
        });
      } else {
        Alert.alert('Unduhan Selesai', `File tersimpan di:\n${result.uri}`);
      }
    } catch (err) {
      Alert.alert(
        'Gagal Mengakses File',
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading && items.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && items.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <AppErrorView message={error} onRetry={() => loadLibrary()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 96 + insets.bottom },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadLibrary(true)}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.navbar}>
            <View style={styles.navLeft}>
              <View style={styles.navIcon}>
                <Ionicons
                  name="folder-open-outline"
                  size={20}
                  color={Colors.onPrimary}
                />
              </View>
              <View style={styles.navTitleWrap}>
                <Text style={styles.pageTitle} numberOfLines={1}>
                  Koleksi Saya
                </Text>
                <Text style={styles.pageSubtitle} numberOfLines={1}>
                  Aset digital permanen siap unduh
                </Text>
              </View>
            </View>

            <View style={styles.navRight}>
              <View style={styles.countPill}>
                <Text style={styles.countText}>{items.length} Aset</Text>
              </View>
              <Pressable
                onPress={() => loadLibrary(true)}
                style={({ pressed }) => [
                  styles.refreshBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="refresh-outline"
                  size={18}
                  color={Colors.textPrimary}
                />
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="folder-open-outline"
            title="Koleksi masih kosong"
            subtitle="Produk digital yang sudah Anda beli akan tersimpan permanen di sini."
          />
        }
        renderItem={({ item }) => {
          const catId = (item.product.category_id || '').toLowerCase();
          const fmt = (item.product.file_format || '').toUpperCase();
          const isWorksheet = catId === 'worksheet' || fmt === 'WORKSHEET';
          const isStorybook = !isWorksheet && (catId === 'storybook' || fmt === 'STORYBOOK');
          const isPdf = !isWorksheet && !isStorybook && fmt === 'PDF';
          const thumbnailUrl = item.product.preview_urls?.[0] || null;
          return (
            <View style={styles.card}>
              {thumbnailUrl ? (
                <Image
                  source={{ uri: thumbnailUrl }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.thumbnail, styles.thumbnailFallback]}>
                  <Ionicons
                    name={isStorybook ? 'book-outline' : 'document-text-outline'}
                    size={26}
                    color={Colors.primary}
                  />
                </View>
              )}
              <View style={styles.cardLeft}>
                <View style={styles.metaRow}>
                  <FormatBadge format={item.product.file_format} accent />
                  <Text style={styles.date}>{formatShortDate(item.granted_at)}</Text>
                </View>
                <Text style={styles.title} numberOfLines={2}>
                  {item.product.title}
                </Text>
                <Text style={styles.store} numberOfLines={1}>
                  {item.product.store_name}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {isStorybook || isPdf ? (
                    <Pressable
                      onPress={() =>
                        navigation.navigate('StorybookReader', {
                          productId: item.product.id,
                          title: item.product.title,
                          storyContent:
                            item.product.story_content?.trim() || '',
                          previewUrls: item.product.preview_urls,
                          storeName: item.product.store_name,
                        })
                      }
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: Radius.pill,
                        backgroundColor: Colors.primaryLight,
                      }}
                    >
                      <Ionicons
                        name={isStorybook ? 'volume-high-outline' : 'document-text-outline'}
                        size={14}
                        color={Colors.primary}
                      />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          color: Colors.primaryDark,
                        }}
                      >
                        {isStorybook ? 'Baca & Dengarkan' : 'Baca PDF'}
                      </Text>
                    </Pressable>
                  ) : null}
                  {isWorksheet ? (
                    <Pressable
                      onPress={() =>
                        navigation.navigate('WorksheetCanvas', {
                          productId: item.product.id,
                          title: item.product.title,
                          previewUrls: item.product.preview_urls,
                        })
                      }
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: Radius.pill,
                        backgroundColor: '#FEF3C7',
                      }}
                    >
                      <Ionicons
                        name="pencil-outline"
                        size={14}
                        color="#B45309"
                      />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          color: '#B45309',
                        }}
                      >
                        Kerjakan / Oret
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
              <Pressable
                onPress={() => handleDownload(item.product.id)}
                disabled={downloadingId === item.product.id}
                style={styles.accessBtn}
              >
                {downloadingId === item.product.id ? (
                  <ActivityIndicator size="small" color={Colors.onPrimary} />
                ) : (
                  <Ionicons
                    name="download-outline"
                    size={20}
                    color={Colors.onPrimary}
                  />
                )}
              </Pressable>
            </View>
          );
        }}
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
    maxWidth: 720,
    alignSelf: 'center',
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  navLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  navIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.button,
  },
  navTitleWrap: {
    flex: 1,
    gap: 1,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  pageSubtitle: {
    ...Typography.caption,
    fontSize: 12,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  countPill: {
    height: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    justifyContent: 'center',
  },
  countText: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.soft,
  },
  pressed: {
    opacity: 0.85,
  },
  guestWrap: {
    flex: 1,
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  guestIconBox: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    ...Typography.headingLarge,
    textAlign: 'center',
  },
  guestSub: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  guestBtnWrap: {
    width: '100%',
    marginTop: Spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.md,
    ...Shadows.card,
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  thumbnailFallback: {
    backgroundColor: Colors.primaryLight,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLeft: {
    flex: 1,
    gap: Spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  date: {
    ...Typography.caption,
  },
  title: {
    ...Typography.bodyMedium,
  },
  store: {
    ...Typography.caption,
  },
  accessBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.button,
  },
});
