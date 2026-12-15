import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatShortDate } from '../../../core/utils/formatters';
import {
  NotificationItem,
  notificationApi,
} from '../api/notificationApi';

export function NotificationsScreen() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const list = await notificationApi.fetchAll();
      setItems(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat notifikasi'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadNotifications();
    }, [loadNotifications])
  );

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // Abaikan
    }
  };

  if (isLoading && items.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && items.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppErrorView message={error} onRetry={() => loadNotifications()} />
      </SafeAreaView>
    );
  }

  const unreadCount = items.filter((i) => !i.is_read).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {unreadCount > 0 ? (
        <View style={styles.actionHeader}>
          <Text style={styles.unreadHint}>{unreadCount} belum dibaca</Text>
          <Pressable onPress={handleMarkAllRead} style={styles.readAllBtn}>
            <Text style={styles.readAllText}>Tandai Semua Dibaca</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadNotifications(true)}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="notifications-off-outline"
            title="Belum ada notifikasi"
            subtitle="Info pembayaran, penjualan toko, dan pesan masuk akan muncul di sini."
          />
        }
        renderItem={({ item }) => {
          const iconName: keyof typeof Ionicons.glyphMap =
            item.type === 'CHAT'
              ? 'chatbubble-ellipses-outline'
              : item.type === 'NEW_SALE'
                ? 'cash-outline'
                : 'checkmark-circle-outline';
          return (
            <View style={[styles.card, !item.is_read && styles.cardUnread]}>
              <View style={styles.iconBox}>
                <Ionicons name={iconName} size={19} color={Colors.primary} />
              </View>
              <View style={styles.body}>
                <View style={styles.topRow}>
                  <Text style={styles.title} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.date}>
                    {formatShortDate(item.created_at)}
                  </Text>
                </View>
                <Text style={styles.desc}>{item.body}</Text>
              </View>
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
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  unreadHint: {
    ...Typography.captionBold,
    color: Colors.textSecondary,
  },
  readAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
  },
  readAllText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    flexGrow: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.soft,
  },
  cardUnread: {
    borderColor: '#BFDBFE',
    backgroundColor: '#F8FBFF',
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    ...Typography.bodyMedium,
    flex: 1,
    fontWeight: '700',
  },
  date: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  desc: {
    ...Typography.caption,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
