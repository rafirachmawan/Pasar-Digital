import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { FormatBadge } from '../../../core/components/FormatBadge';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatShortDate } from '../../../core/utils/formatters';
import { EntitlementItem, libraryApi } from '../api/libraryApi';

export function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<EntitlementItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async (refresh = false) => {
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
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLibrary();
    }, [loadLibrary])
  );

  const handleDownload = async (productId: string) => {
    try {
      const info = await libraryApi.requestSignedUrl(productId);
      Alert.alert(
        `Akses File (${info.file_format})`,
        `${info.title} (${info.file_size_mb.toFixed(1)} MB)\n\nTemporary Signed URL (5 menit):\n${info.signed_url}`
      );
    } catch (err) {
      Alert.alert(
        'Gagal Mengakses File',
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      );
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
        renderItem={({ item }) => (
          <View style={styles.card}>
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
            </View>
            <Pressable
              onPress={() => handleDownload(item.product.id)}
              style={styles.accessBtn}
            >
              <Ionicons
                name="download-outline"
                size={20}
                color={Colors.onPrimary}
              />
            </Pressable>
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
