import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppLoadingView } from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { ChatMessageItem, chatApi } from '../api/chatApi';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRoom'>;
type AttachedProduct = NonNullable<RootStackParamList['ChatRoom']['product']>;

const PRODUCT_PREFIX = '[[PRODUK::';

function parseProductMessage(raw: string): {
  product: AttachedProduct | null;
  text: string;
} {
  if (!raw.startsWith(PRODUCT_PREFIX)) {
    return { product: null, text: raw };
  }
  const endIdx = raw.indexOf(']]');
  if (endIdx === -1) {
    return { product: null, text: raw };
  }
  const meta = raw.slice(PRODUCT_PREFIX.length, endIdx).split('::');
  const rest = raw.slice(endIdx + 2).trim();
  if (meta.length < 4) {
    return { product: null, text: raw };
  }
  return {
    product: {
      id: meta[0],
      title: meta[1],
      price: Number(meta[2] || 0),
      file_format: meta[3],
      preview_url: meta[4] || null,
    },
    text: rest,
  };
}

export function ChatRoomScreen({ route, navigation }: Props) {
  const { storeId, buyerId, title, product: initialProduct } = route.params;
  const user = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [storeOwnerId, setStoreOwnerId] = useState<string | null>(null);
  const [attachedProduct, setAttachedProduct] = useState<AttachedProduct | null>(
    initialProduct ?? null
  );
  const [attachedImage, setAttachedImage] = useState<{
    uri: string;
    base64: string;
  } | null>(null);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef<React.ComponentRef<typeof FlatList<ChatMessageItem>>>(null);

  useEffect(() => {
    if (title) {
      navigation.setOptions({ title });
    }
  }, [navigation, title]);

  const loadMessages = useCallback(async () => {
    try {
      const res = await chatApi.fetchMessages(storeId, buyerId);
      setMessages(res.messages);
      setStoreOwnerId(res.store.user_id);
      if (!title && res.store.name) {
        navigation.setOptions({ title: res.store.name });
      }
    } finally {
      setIsLoading(false);
    }
  }, [storeId, buyerId, title, navigation]);

  useEffect(() => {
    void loadMessages();
    const timer = setInterval(() => {
      chatApi
        .fetchMessages(storeId, buyerId)
        .then((res) => {
          setMessages(res.messages);
        })
        .catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [loadMessages, storeId, buyerId]);

  const handlePickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      base64: true,
    });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setAttachedImage({
      uri: res.assets[0].uri,
      base64: res.assets[0].base64,
    });
  };

  const sendPayload = async (
    rawMessage: string,
    clearAttached = false,
    imageBase64?: string
  ) => {
    if ((!rawMessage.trim() && !imageBase64) || isSending) return;
    setIsSending(true);
    try {
      const sent = await chatApi.sendMessage(storeId, {
        message: rawMessage.trim(),
        buyer_id: buyerId,
        image_base64: imageBase64,
      });
      setMessages((prev) => [...prev, sent]);
      setText('');
      if (clearAttached) {
        setAttachedProduct(null);
      }
      if (imageBase64) {
        setAttachedImage(null);
      }
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } finally {
      setIsSending(false);
    }
  };

  const formatAttachedPrefix = (p: AttachedProduct) =>
    `${PRODUCT_PREFIX}${p.id}::${p.title.replace(/::|\]\]/g, ' ')}::${p.price}::${p.file_format}::${p.preview_url || ''}]]`;

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed && !attachedProduct && !attachedImage) return;
    if (attachedProduct) {
      const combined = `${formatAttachedPrefix(attachedProduct)}${
        trimmed ? `\n${trimmed}` : ''
      }`;
      await sendPayload(combined, true, attachedImage?.base64);
      return;
    }
    await sendPayload(trimmed, false, attachedImage?.base64);
  };

  const handleSendProductCard = async () => {
    if (!attachedProduct) return;
    const msg = `${formatAttachedPrefix(attachedProduct)}\nHalo, apakah produk "${attachedProduct.title}" masih tersedia?`;
    await sendPayload(msg, true);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  const viewerRole = user?.id === storeOwnerId ? 'SELLER' : 'BUYER';

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Mulai percakapan dengan mengirim pesan pertama Anda.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isMine = item.sender_role === viewerRole;
            const parsed = parseProductMessage(item.message);
            return (
              <View
                style={[
                  styles.bubbleWrap,
                  isMine ? styles.bubbleRight : styles.bubbleLeft,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isMine ? styles.bubbleMine : styles.bubbleOther,
                  ]}
                >
                  {parsed.product ? (
                    <Pressable
                      onPress={() =>
                        navigation.navigate('ProductDetail', {
                          productId: parsed.product!.id,
                        })
                      }
                      style={[
                        styles.bubbleProductCard,
                        isMine
                          ? styles.bubbleProductMine
                          : styles.bubbleProductOther,
                      ]}
                    >
                      {parsed.product.preview_url ? (
                        <Image
                          source={{ uri: parsed.product.preview_url }}
                          style={styles.bubbleProductImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.bubbleProductFallback}>
                          <Ionicons
                            name="document-text-outline"
                            size={18}
                            color={Colors.primary}
                          />
                        </View>
                      )}
                      <View style={styles.bubbleProductInfo}>
                        <Text
                          style={styles.bubbleProductTitle}
                          numberOfLines={2}
                        >
                          {parsed.product.title}
                        </Text>
                        <Text style={styles.bubbleProductPrice}>
                          {formatRupiah(parsed.product.price)}
                        </Text>
                      </View>
                    </Pressable>
                  ) : null}
                  {item.image_url ? (
                    <Pressable
                      onPress={() => setPreviewModalUrl(item.image_url || null)}
                      style={{ marginBottom: parsed.text ? 6 : 0 }}
                    >
                      <Image
                        source={{ uri: item.image_url }}
                        style={{
                          width: 210,
                          height: 180,
                          borderRadius: 12,
                          backgroundColor: '#E2E8F0',
                        }}
                        resizeMode="cover"
                      />
                    </Pressable>
                  ) : null}
                  {parsed.text ? (
                    <Text
                      style={[
                        styles.bubbleText,
                        isMine ? styles.bubbleTextMine : styles.bubbleTextOther,
                      ]}
                    >
                      {parsed.text}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          }}
        />

        {attachedProduct ? (
          <View style={styles.attachedBanner}>
            {attachedProduct.preview_url ? (
              <Image
                source={{ uri: attachedProduct.preview_url }}
                style={styles.attachedThumb}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.attachedThumbFallback}>
                <Ionicons
                  name="cube-outline"
                  size={20}
                  color={Colors.primary}
                />
              </View>
            )}
            <View style={styles.attachedInfo}>
              <Text style={styles.attachedLabel}>Kamu menanyakan produk ini</Text>
              <Text style={styles.attachedTitle} numberOfLines={1}>
                {attachedProduct.title}
              </Text>
              <Text style={styles.attachedPrice}>
                {formatRupiah(attachedProduct.price)}
              </Text>
            </View>
            <Pressable
              onPress={() => void handleSendProductCard()}
              disabled={isSending}
              style={styles.attachedSendBtn}
            >
              <Text style={styles.attachedSendText}>Kirim Produk</Text>
            </Pressable>
            <Pressable
              onPress={() => setAttachedProduct(null)}
              hitSlop={8}
              style={styles.attachedCloseBtn}
            >
              <Ionicons name="close" size={16} color={Colors.textSecondary} />
            </Pressable>
          </View>
        ) : null}

        {attachedImage ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 14,
              paddingVertical: 8,
              backgroundColor: Colors.surface,
              borderTopWidth: 1,
              borderTopColor: Colors.border,
            }}
          >
            <Image
              source={{ uri: attachedImage.uri }}
              style={{ width: 48, height: 48, borderRadius: 10 }}
              resizeMode="cover"
            />
            <Text style={{ flex: 1, fontSize: 12, color: Colors.textSecondary }}>
              Lampiran gambar siap dikirim
            </Text>
            <Pressable onPress={() => setAttachedImage(null)} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={Colors.error} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.inputBar}>
          <Pressable
            onPress={() => void handlePickImage()}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: Colors.primaryLight,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            hitSlop={4}
          >
            <Ionicons name="image-outline" size={20} color={Colors.primary} />
          </Pressable>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={
              attachedProduct
                ? 'Tulis pertanyaan tentang produk ini...'
                : 'Tulis pesan...'
            }
            placeholderTextColor={Colors.textSecondary}
            style={styles.input}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <Pressable
            onPress={handleSend}
            disabled={isSending || (!text.trim() && !attachedProduct && !attachedImage)}
            style={({ pressed }) => [
              styles.sendBtn,
              (!text.trim() && !attachedProduct && !attachedImage || isSending) &&
                styles.sendBtnDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="send" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={Boolean(previewModalUrl)}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setPreviewModalUrl(null)}
      >
        <Pressable
          onPress={() => setPreviewModalUrl(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(2, 6, 23, 0.92)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          {previewModalUrl ? (
            <Image
              source={{ uri: previewModalUrl }}
              style={{ width: '100%', height: '80%' }}
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    flexGrow: 1,
  },
  emptyBox: {
    paddingTop: Spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...Typography.caption,
    textAlign: 'center',
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleRight: {
    justifyContent: 'flex-end',
  },
  bubbleLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleMine: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  bubbleTextMine: {
    color: '#FFFFFF',
  },
  bubbleTextOther: {
    color: Colors.textPrimary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  input: {
    flex: 1,
    minHeight: 42,
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.8,
  },
  bubbleProductCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 10,
    marginBottom: 6,
  },
  bubbleProductMine: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  bubbleProductOther: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bubbleProductImg: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  bubbleProductFallback: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleProductInfo: {
    flex: 1,
    gap: 2,
  },
  bubbleProductTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  bubbleProductPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  attachedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.xs,
    padding: 10,
    borderRadius: 14,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    ...Shadows.soft,
  },
  attachedThumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
  },
  attachedThumbFallback: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachedInfo: {
    flex: 1,
    gap: 1,
  },
  attachedLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
  },
  attachedTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  attachedPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  attachedSendBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  attachedSendText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  attachedCloseBtn: {
    padding: 4,
  },
});
