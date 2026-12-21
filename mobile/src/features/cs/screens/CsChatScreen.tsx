import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatShortDate } from '../../../core/utils/formatters';
import { CsMessage, csApi } from '../api/csApi';

export function CsChatScreen() {
  const [messages, setMessages] = useState<CsMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef<FlatList<CsMessage>>(null);

  const loadMessages = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const rows = await csApi.fetchMessages();
      setMessages(rows);
    } catch (err) {
      if (!silent) {
        Alert.alert(
          'Gagal Memuat CS',
          err instanceof Error ? err.message : 'Terjadi kesalahan'
        );
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMessages();
    const timer = setInterval(() => {
      void loadMessages(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [loadMessages]);

  const handleSend = async () => {
    const clean = draft.trim();
    if (!clean || isSending) return;
    setIsSending(true);
    try {
      const created = await csApi.sendMessage(clean);
      setMessages((prev) => [...prev, created]);
      setDraft('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (err) {
      Alert.alert(
        'Gagal Mengirim',
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
      >
        <View style={styles.bannerInfo}>
          <View style={styles.csIconWrap}>
            <Ionicons name="headset" size={18} color={Colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.bannerTitle}>Customer Service Digimart</Text>
            <Text style={styles.bannerSub}>
              Pesan Anda masuk langsung ke tim Super Admin.
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Ionicons
                  name="chatbubbles-outline"
                  size={36}
                  color={Colors.textSecondary}
                />
                <Text style={styles.emptyTitle}>Mulai Percakapan dengan CS</Text>
                <Text style={styles.emptySub}>
                  Tanyakan kendala toko, penarikan dana, produk, atau pembayaran di sini.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isUser = item.sender_role === 'USER';
              return (
                <View
                  style={[
                    styles.bubble,
                    isUser ? styles.bubbleUser : styles.bubbleAdmin,
                  ]}
                >
                  {!isUser ? (
                    <Text style={styles.senderTag}>CS Super Admin</Text>
                  ) : null}
                  <Text
                    style={[
                      styles.bubbleText,
                      isUser ? styles.bubbleTextUser : styles.bubbleTextAdmin,
                    ]}
                  >
                    {item.message}
                  </Text>
                  <Text
                    style={[
                      styles.timeText,
                      isUser ? styles.timeUser : styles.timeAdmin,
                    ]}
                  >
                    {formatShortDate(item.created_at)}
                  </Text>
                </View>
              );
            }}
          />
        )}

        <View style={styles.inputBar}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Tulis pesan ke Customer Service..."
            placeholderTextColor={Colors.textSecondary}
            style={styles.input}
            multiline
          />
          <Pressable
            onPress={() => void handleSend()}
            disabled={isSending || !draft.trim()}
            style={({ pressed }) => [
              styles.sendBtn,
              (!draft.trim() || isSending) && styles.sendBtnDisabled,
              pressed && { opacity: 0.85 },
            ]}
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={18} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  bannerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  csIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  bannerSub: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    flexGrow: 1,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xs,
  },
  emptyTitle: {
    ...Typography.headingMedium,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  emptySub: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    ...Shadows.soft,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleAdmin: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
  },
  senderTag: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 2,
  },
  bubbleText: {
    ...Typography.body,
    lineHeight: 20,
  },
  bubbleTextUser: {
    color: '#FFFFFF',
  },
  bubbleTextAdmin: {
    color: Colors.textPrimary,
  },
  timeText: {
    fontSize: 10,
    marginTop: 4,
  },
  timeUser: {
    color: 'rgba(255, 255, 255, 0.78)',
    textAlign: 'right',
  },
  timeAdmin: {
    color: Colors.textSecondary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    ...Typography.body,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
});
