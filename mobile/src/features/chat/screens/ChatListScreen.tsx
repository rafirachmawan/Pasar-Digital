import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  AppEmptyView,
  AppErrorView,
  AppLoadingView,
} from '../../../core/components/StateViews';
import { Colors, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatShortDate } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { ChatThreadSummary, chatApi } from '../api/chatApi';

export function ChatListScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadThreads = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      setThreads(await chatApi.fetchThreads());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar chat');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadThreads();
    }, [loadThreads])
  );

  if (isLoading && threads.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error && threads.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppErrorView message={error} onRetry={() => loadThreads()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={threads}
        keyExtractor={(item) => `${item.store_id}-${item.buyer_id}`}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadThreads(true)}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <AppEmptyView
            iconName="chatbubbles-outline"
            title="Belum ada percakapan"
            subtitle="Ketuk tombol Chat Penjual pada halaman Detail Produk atau Profil Toko untuk memulai."
          />
        }
        renderItem={({ item }) => {
          const viewerIsSeller = user?.id === item.store_owner_id;
          const displayTitle = viewerIsSeller
            ? `${item.buyer_name} (Pembeli)`
            : item.store_name;
          const avatarUrl = viewerIsSeller
            ? item.buyer_avatar
            : item.store_logo;
          return (
            <Pressable
              onPress={() =>
                navigation.navigate('ChatRoom', {
                  storeId: item.store_id,
                  buyerId: item.buyer_id,
                  title: displayTitle,
                })
              }
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.avatarBox}>
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                ) : (
                  <Ionicons
                    name="chatbubble-outline"
                    size={20}
                    color={Colors.primary}
                  />
                )}
              </View>
              <View style={styles.info}>
                <View style={styles.topRow}>
                  <Text style={styles.title} numberOfLines={1}>
                    {displayTitle}
                  </Text>
                  <Text style={styles.date}>
                    {formatShortDate(item.last_at)}
                  </Text>
                </View>
                <Text style={styles.lastMsg} numberOfLines={1}>
                  {item.last_message}
                </Text>
              </View>
            </Pressable>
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
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.soft,
  },
  pressed: {
    opacity: 0.78,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    ...Typography.bodyMedium,
    fontWeight: '700',
    flex: 1,
  },
  date: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  lastMsg: {
    ...Typography.caption,
  },
});
