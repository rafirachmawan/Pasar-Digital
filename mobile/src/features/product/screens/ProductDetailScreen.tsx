import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { FormatBadge } from '../../../core/components/FormatBadge';
import { AppErrorView, AppLoadingView } from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah, formatShortDate } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { affiliateApi } from '../../affiliate/api/affiliateApi';
import { useCartStore } from '../../cart/hooks/useCartStore';
import { libraryApi } from '../../library/api/libraryApi';
import { useWishlistStore } from '../../wishlist/hooks/useWishlistStore';
import { ProductDetail, ProductReview, productApi } from '../api/productApi';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetail'>;

export function ProductDetailScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const { width } = useWindowDimensions();
  const user = useAuthStore((s) => s.user);
  const cartItems = useCartStore((s) => s.items);
  const addToCart = useCartStore((s) => s.addItem);
  const wishlisted = useWishlistStore((s) => s.isWishlisted(productId));
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhotos, setReviewPhotos] = useState<
    Array<{ uri: string; base64: string }>
  >([]);
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [sellerReplyDraft, setSellerReplyDraft] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [isOwned, setIsOwned] = useState(false);
  const [myAffiliateCode, setMyAffiliateCode] = useState<string | null>(null);
  const [isJoiningAffiliate, setIsJoiningAffiliate] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [data, reviewList, entitlements] = await Promise.all([
        productApi.fetchDetail(productId),
        productApi.fetchReviews(productId).catch(() => []),
        user ? libraryApi.fetchMyEntitlements().catch(() => []) : Promise.resolve([]),
      ]);
      setProduct(data);
      setReviews(reviewList);
      setIsOwned(entitlements.some((e) => e.product_id === data.id));
      if (user && data.affiliate_enabled) {
        affiliateApi
          .getMyLink(data.id)
          .then((res) => setMyAffiliateCode(res.link?.code ?? null))
          .catch(() => {});
      } else {
        setMyAffiliateCode(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat detail produk'
      );
    } finally {
      setIsLoading(false);
    }
  }, [productId, user]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingSafe}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.loadingSafe}>
        <AppErrorView
          message={error ?? 'Produk tidak ditemukan'}
          onRetry={loadDetail}
        />
      </SafeAreaView>
    );
  }

  const previewUrls = product.preview_urls ?? [];
  const mediaWidth = Math.min(width - Spacing.lg * 2, 640);
  const inCart = cartItems.some((c) => c.id === product.id);
  const isOwnProduct = Boolean(user?.store_id && user.store_id === product.store_id);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Clean Top App Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.circleIconBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          Detail Produk
        </Text>
        <View style={styles.topBarRight}>
          <Pressable
            onPress={() => {
              if (!user) {
                navigation.navigate('Login');
                return;
              }
              void toggleWishlist(product);
            }}
            style={({ pressed }) => [styles.circleIconBtn, pressed && styles.pressed]}
            accessibilityLabel="Favorit"
          >
            <Ionicons
              name={wishlisted ? 'heart' : 'heart-outline'}
              size={20}
              color={wishlisted ? '#EF4444' : Colors.textPrimary}
            />
          </Pressable>
          <Pressable
            onPress={() =>
              navigation.navigate('MainTabs', { screen: 'Cart' } as never)
            }
            style={({ pressed }) => [styles.circleIconBtn, pressed && styles.pressed]}
            accessibilityLabel="Keranjang"
          >
            <Ionicons name="cart-outline" size={20} color={Colors.textPrimary} />
            {cartItems.length > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {cartItems.length > 9 ? '9+' : cartItems.length}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerMax}>
          {/* Full-Width Preview Media Card */}
          <View style={styles.mediaCard}>
            {previewUrls.length > 1 ? (
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(
                    e.nativeEvent.contentOffset.x / Math.max(mediaWidth, 1)
                  );
                  setActivePreviewIdx(idx);
                }}
              >
                {previewUrls.map((url, idx) => (
                  <Image
                    key={`${url}-${idx}`}
                    source={{ uri: url }}
                    style={{ width: mediaWidth, height: '100%' }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
            ) : previewUrls[0] ? (
              <Image
                source={{ uri: previewUrls[0] }}
                style={styles.previewImage}
                resizeMode="cover"
              />
            ) : (
              <Ionicons
                name="document-text-outline"
                size={48}
                color={Colors.primary}
              />
            )}
            <View style={styles.mediaFormatOverlay}>
              <FormatBadge format={product.file_format} accent />
            </View>
            {previewUrls.length > 1 ? (
              <View style={styles.mediaCountOverlay}>
                <Text style={styles.mediaCountText}>
                  {activePreviewIdx + 1}/{previewUrls.length}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Price & Title Card */}
          <View style={styles.infoCard}>
            <View style={styles.priceRow}>
              <View style={{ gap: 2 }}>
                {product.original_price && product.original_price > product.price ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        color: Colors.textSecondary,
                        textDecorationLine: 'line-through',
                      }}
                    >
                      {formatRupiah(product.original_price)}
                    </Text>
                    <View
                      style={{
                        backgroundColor: Colors.errorSurface,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 6,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: Colors.error,
                        }}
                      >
                        -{Math.round(((product.original_price - product.price) / product.original_price) * 100)}%
                      </Text>
                    </View>
                  </View>
                ) : null}
                <Text style={styles.priceValue}>
                  {formatRupiah(product.price)}
                </Text>
              </View>
              <View style={styles.trustPill}>
                <Ionicons
                  name="shield-checkmark"
                  size={12}
                  color={Colors.primary}
                />
                <Text style={styles.trustText}>Akses Permanen</Text>
              </View>
            </View>

            <Text style={styles.productTitle}>{product.title}</Text>

            <View style={styles.categoryRow}>
              <View style={styles.categoryPill}>
                <Text style={styles.categoryPillText}>
                  {product.category_name ?? product.category_id}
                </Text>
              </View>
              {product.rating_avg ? (
                <View style={styles.inlineStat}>
                  <Ionicons name="star" size={13} color="#F59E0B" />
                  <Text style={styles.inlineStatText}>
                    {product.rating_avg} ({product.review_count ?? 0})
                  </Text>
                </View>
              ) : null}
              <Text style={styles.sizeHint}>
                • Terjual {product.sold_count ?? 0}
              </Text>
            </View>
          </View>

          {/* Store Card */}
          <Pressable
            onPress={() =>
              navigation.navigate('StoreProfile', { storeId: product.store_id })
            }
            style={({ pressed }) => [styles.storeCard, pressed && styles.pressed]}
          >
            <View style={styles.storeIcon}>
              {product.store?.logo_url || product.store_logo ? (
                <Image
                  source={{
                    uri: (product.store?.logo_url || product.store_logo) as string,
                  }}
                  style={styles.storeLogoImg}
                  resizeMode="cover"
                />
              ) : (
                <Ionicons
                  name="storefront-outline"
                  size={20}
                  color={Colors.primary}
                />
              )}
            </View>
            <View style={styles.storeInfo}>
              <Text style={styles.storeName}>
                {product.store?.name ?? product.store_name}
              </Text>
              <Text style={styles.storeSub}>
                Lihat katalog toko • Komisi platform 0%
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.textSecondary}
            />
          </Pressable>

          {/* Program Affiliate Card (hanya tampil jika pemilik mengaktifkan affiliate) */}
          {product.affiliate_enabled &&
          Number(product.affiliate_commission_pct || 0) > 0 &&
          !isOwnProduct ? (
            <View style={styles.affiliateCard}>
              <View style={styles.affiliateHeader}>
                <View style={styles.affiliateIconWrap}>
                  <Ionicons
                    name="megaphone"
                    size={18}
                    color={Colors.success}
                  />
                </View>
                <View style={styles.storeInfo}>
                  <Text style={styles.affiliateTitle}>
                    Program Affiliate Aktif • Komisi{' '}
                    {product.affiliate_commission_pct}%
                  </Text>
                  <Text style={styles.affiliateSub}>
                    Dapatkan{' '}
                    {formatRupiah(
                      Math.round(
                        product.price *
                          (Number(product.affiliate_commission_pct || 0) / 100)
                      )
                    )}{' '}
                    setiap penjualan memakai kode Anda
                  </Text>
                </View>
              </View>

              {myAffiliateCode ? (
                <View style={styles.affiliateCodeRow}>
                  <View>
                    <Text style={styles.affiliateCodeLabel}>
                      Kode Affiliate Anda
                    </Text>
                    <Text style={styles.affiliateCodeValue} selectable>
                      {myAffiliateCode}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      Share.share({
                        message: `Cek produk "${product.title}" di Digimart! Gunakan kode affiliate saya saat checkout: ${myAffiliateCode}`,
                      }).catch(() => {})
                    }
                    style={styles.affiliateActionBtn}
                  >
                    <Ionicons
                      name="share-social-outline"
                      size={15}
                      color="#FFFFFF"
                    />
                    <Text style={styles.affiliateActionText}>Bagikan</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  disabled={isJoiningAffiliate}
                  onPress={async () => {
                    if (!user) {
                      navigation.navigate('Login');
                      return;
                    }
                    setIsJoiningAffiliate(true);
                    try {
                      const created = await affiliateApi.joinProduct(product.id);
                      setMyAffiliateCode(created.code);
                    } catch (err) {
                      Alert.alert(
                        'Gagal Bergabung',
                        err instanceof Error
                          ? err.message
                          : 'Tidak dapat mengaktifkan affiliate'
                      );
                    } finally {
                      setIsJoiningAffiliate(false);
                    }
                  }}
                  style={styles.affiliateJoinBtn}
                >
                  {isJoiningAffiliate ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons
                        name="sparkles-outline"
                        size={16}
                        color="#FFFFFF"
                      />
                      <Text style={styles.affiliateActionText}>
                        Promosikan Produk Ini
                      </Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>
          ) : null}

          {/* Spec Grid Card */}
          <View style={styles.specCard}>
            <Text style={styles.sectionTitle}>Detail Aset Digital</Text>
            <View style={styles.specRow}>
              <View style={styles.specChip}>
                <Text style={styles.specChipLabel}>Format</Text>
                <Text style={styles.specChipValue}>{product.file_format}</Text>
              </View>
              <View style={styles.specChip}>
                <Text style={styles.specChipLabel}>Ukuran</Text>
                <Text style={styles.specChipValue}>
                  {product.file_size_mb.toFixed(1)} MB
                </Text>
              </View>
              <View style={styles.specChipHighlight}>
                <Text style={styles.specChipLabelHighlight}>Lisensi</Text>
                <Text style={styles.specChipValueHighlight}>Permanen</Text>
              </View>
            </View>
            {product.has_story ? (
              <View
                style={{
                  marginTop: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: Colors.primaryLight,
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Ionicons name="book-outline" size={16} color={Colors.primary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: Colors.primaryDark,
                    flex: 1,
                  }}
                >
                  Mendukung Pembaca Storybook + Suara (Text-to-Speech)
                </Text>
              </View>
            ) : null}
            {product.category_id === 'worksheet' ||
            product.file_format?.toUpperCase() === 'WORKSHEET' ? (
              <View
                style={{
                  marginTop: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: '#FEF3C7',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Ionicons name="pencil-outline" size={16} color="#B45309" />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: '#92400E',
                    flex: 1,
                  }}
                >
                  Bisa dioret-oret langsung, hapus/reset, & diunduh di aplikasi
                </Text>
              </View>
            ) : null}
          </View>

          {/* Description Card */}
          <View style={styles.descCard}>
            <Text style={styles.sectionTitle}>Deskripsi Produk</Text>
            <Text style={styles.descText}>{product.description}</Text>
          </View>

          {/* Reviews Card */}
          <View style={styles.descCard}>
            <View style={styles.reviewHeaderRow}>
              <Text style={styles.sectionTitle}>
                Ulasan Pembeli ({reviews.length})
              </Text>
              {product.rating_avg ? (
                <View style={styles.inlineStat}>
                  <Ionicons name="star" size={14} color="#F59E0B" />
                  <Text style={styles.inlineStatText}>{product.rating_avg}</Text>
                </View>
              ) : null}
            </View>

            {isOwned ? (
              <View style={styles.reviewForm}>
                <Text style={styles.reviewFormLabel}>Beri Rating & Ulasan Anda</Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() => setReviewRating(star)}
                      hitSlop={6}
                    >
                      <Ionicons
                        name={star <= reviewRating ? 'star' : 'star-outline'}
                        size={24}
                        color={star <= reviewRating ? '#F59E0B' : '#CBD5E1'}
                      />
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={reviewComment}
                  onChangeText={setReviewComment}
                  placeholder="Tulis pengalaman Anda menggunakan aset digital ini..."
                  placeholderTextColor={Colors.textSecondary}
                  multiline
                  style={styles.reviewInput}
                />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {reviewPhotos.map((p, i) => (
                    <View key={`rp-${i}`} style={{ position: 'relative' }}>
                      <Image
                        source={{ uri: p.uri }}
                        style={{ width: 58, height: 58, borderRadius: 10 }}
                        resizeMode="cover"
                      />
                      <Pressable
                        onPress={() =>
                          setReviewPhotos((prev) => prev.filter((_, idx) => idx !== i))
                        }
                        style={{
                          position: 'absolute',
                          top: -5,
                          right: -5,
                          width: 18,
                          height: 18,
                          borderRadius: 9,
                          backgroundColor: Colors.error,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="close" size={11} color="#FFFFFF" />
                      </Pressable>
                    </View>
                  ))}
                  {reviewPhotos.length < 3 ? (
                    <Pressable
                      onPress={async () => {
                        const res = await ImagePicker.launchImageLibraryAsync({
                          mediaTypes: ['images'],
                          allowsMultipleSelection: true,
                          selectionLimit: 3 - reviewPhotos.length,
                          quality: 0.7,
                          base64: true,
                        });
                        if (res.canceled) return;
                        const added = res.assets
                          .filter((a) => Boolean(a.base64))
                          .map((a) => ({ uri: a.uri, base64: a.base64! }));
                        setReviewPhotos((prev) => [...prev, ...added].slice(0, 3));
                      }}
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 10,
                        borderWidth: 1.5,
                        borderStyle: 'dashed',
                        borderColor: Colors.primary,
                        backgroundColor: Colors.primaryLight,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 2,
                      }}
                    >
                      <Ionicons name="camera-outline" size={18} color={Colors.primary} />
                      <Text style={{ fontSize: 9, fontWeight: '700', color: Colors.primaryDark }}>
                        Foto
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                <AppButton
                  label="Kirim Ulasan"
                  iconName="send-outline"
                  isLoading={isSubmittingReview}
                  onPress={async () => {
                    setIsSubmittingReview(true);
                    try {
                      await productApi.submitReview(product.id, {
                        rating: reviewRating,
                        comment: reviewComment.trim(),
                        photo_base64_list: reviewPhotos.map((p) => p.base64),
                      });
                      setReviewComment('');
                      setReviewPhotos([]);
                      await loadDetail();
                    } catch (err) {
                      Alert.alert(
                        'Gagal Mengirim',
                        err instanceof Error ? err.message : 'Gagal menyimpan ulasan'
                      );
                    } finally {
                      setIsSubmittingReview(false);
                    }
                  }}
                />
              </View>
            ) : null}

            {reviews.length === 0 ? (
              <Text style={styles.noReviewText}>
                Belum ada ulasan untuk produk ini.
              </Text>
            ) : (
              reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewItem}>
                  <View style={styles.reviewTop}>
                    <Text style={styles.reviewAuthor}>{rev.user_name}</Text>
                    <View style={styles.inlineStat}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.inlineStatText}>{rev.rating}</Text>
                    </View>
                  </View>
                  {rev.comment ? (
                    <Text style={styles.reviewComment}>{rev.comment}</Text>
                  ) : null}
                  {rev.photo_urls && rev.photo_urls.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8, marginTop: 6 }}
                    >
                      {rev.photo_urls.map((url, pIdx) => (
                        <Pressable
                          key={`${rev.id}-p-${pIdx}`}
                          onPress={() => setZoomPhotoUrl(url)}
                        >
                          <Image
                            source={{ uri: url }}
                            style={{
                              width: 72,
                              height: 72,
                              borderRadius: 10,
                              backgroundColor: '#F1F5F9',
                            }}
                            resizeMode="cover"
                          />
                        </Pressable>
                      ))}
                    </ScrollView>
                  ) : null}
                  <Text style={styles.reviewDate}>
                    {formatShortDate(rev.created_at)}
                  </Text>

                  {rev.seller_reply ? (
                    <View
                      style={{
                        marginTop: 8,
                        backgroundColor: '#F8FAFC',
                        borderLeftWidth: 3,
                        borderLeftColor: Colors.primary,
                        borderRadius: 8,
                        padding: 10,
                        gap: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: Colors.primaryDark,
                        }}
                      >
                        Balasan Penjual
                      </Text>
                      <Text style={{ fontSize: 12.5, color: Colors.textPrimary }}>
                        {rev.seller_reply}
                      </Text>
                    </View>
                  ) : null}

                  {isOwnProduct ? (
                    replyingReviewId === rev.id ? (
                      <View style={{ marginTop: 8, gap: 6 }}>
                        <TextInput
                          value={sellerReplyDraft}
                          onChangeText={setSellerReplyDraft}
                          placeholder="Tulis balasan untuk pembeli..."
                          placeholderTextColor={Colors.textSecondary}
                          style={[styles.reviewInput, { minHeight: 54 }]}
                          multiline
                        />
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <Pressable
                            onPress={() => {
                              setReplyingReviewId(null);
                              setSellerReplyDraft('');
                            }}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: Colors.border,
                            }}
                          >
                            <Text style={{ fontSize: 12, color: Colors.textSecondary }}>
                              Batal
                            </Text>
                          </Pressable>
                          <Pressable
                            disabled={isSendingReply || !sellerReplyDraft.trim()}
                            onPress={async () => {
                              setIsSendingReply(true);
                              try {
                                await productApi.replyReview(
                                  product.id,
                                  rev.id,
                                  sellerReplyDraft.trim()
                                );
                                setReplyingReviewId(null);
                                setSellerReplyDraft('');
                                await loadDetail();
                              } catch (err) {
                                Alert.alert(
                                  'Gagal Membalas',
                                  err instanceof Error
                                    ? err.message
                                    : 'Terjadi kesalahan'
                                );
                              } finally {
                                setIsSendingReply(false);
                              }
                            }}
                            style={{
                              paddingHorizontal: 14,
                              paddingVertical: 6,
                              borderRadius: 8,
                              backgroundColor: Colors.primary,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '700',
                                color: '#FFFFFF',
                              }}
                            >
                              {isSendingReply ? 'Mengirim...' : 'Kirim Balasan'}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => {
                          setReplyingReviewId(rev.id);
                          setSellerReplyDraft(rev.seller_reply || '');
                        }}
                        style={{
                          marginTop: 6,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          alignSelf: 'flex-start',
                        }}
                      >
                        <Ionicons
                          name="chatbubble-ellipses-outline"
                          size={13}
                          color={Colors.primary}
                        />
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: '700',
                            color: Colors.primary,
                          }}
                        >
                          {rev.seller_reply ? 'Edit Balasan' : 'Balas Ulasan'}
                        </Text>
                      </Pressable>
                    )
                  ) : null}
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(zoomPhotoUrl)}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setZoomPhotoUrl(null)}
      >
        <Pressable
          onPress={() => setZoomPhotoUrl(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(2, 6, 23, 0.92)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          {zoomPhotoUrl ? (
            <Image
              source={{ uri: zoomPhotoUrl }}
              style={{ width: '100%', height: '80%' }}
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomInner}>
          <Pressable
            onPress={() =>
              navigation.navigate('StoreProfile', { storeId: product.store_id })
            }
            style={styles.bottomIconBtn}
            accessibilityLabel="Lihat Toko"
          >
            <Ionicons
              name="storefront-outline"
              size={20}
              color={Colors.textPrimary}
            />
          </Pressable>
          {!isOwnProduct ? (
            <Pressable
              onPress={() => {
                if (!user) {
                  navigation.navigate('Login');
                  return;
                }
                navigation.navigate('ChatRoom', {
                  storeId: product.store_id,
                  buyerId: user.id,
                  title: product.store?.name ?? product.store_name,
                  product: {
                    id: product.id,
                    title: product.title,
                    price: product.price,
                    file_format: product.file_format,
                    preview_url: product.preview_urls?.[0] || null,
                  },
                });
              }}
              style={styles.bottomIconBtn}
              accessibilityLabel="Chat Penjual"
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={20}
                color={Colors.textPrimary}
              />
            </Pressable>
          ) : null}
          {!isOwnProduct && !isOwned ? (
            <Pressable
              onPress={() => {
                if (inCart) {
                  navigation.navigate('MainTabs', { screen: 'Cart' } as never);
                  return;
                }
                addToCart(product);
              }}
              style={[styles.bottomIconBtn, inCart && styles.bottomCartAdded]}
              accessibilityLabel="Tambah ke Keranjang"
            >
              <Ionicons
                name={inCart ? 'checkmark-circle' : 'cart-outline'}
                size={21}
                color={inCart ? Colors.primary : Colors.textPrimary}
              />
            </Pressable>
          ) : null}
          <View style={styles.bottomCta}>
            {isOwnProduct ? (
              <AppButton
                label="Kelola di Toko Saya"
                iconName="storefront-outline"
                onPress={() => navigation.navigate('SellerDashboard')}
              />
            ) : isOwned ? (
              <AppButton
                label="Sudah Dimiliki • Buka Koleksi"
                iconName="folder-open-outline"
                onPress={() =>
                  navigation.navigate('MainTabs', { screen: 'Library' } as never)
                }
              />
            ) : (
              <AppButton
                label={user ? 'Beli Sekarang' : 'Masuk untuk Membeli'}
                iconName={user ? 'bag-check-outline' : 'log-in-outline'}
                onPress={() => {
                  if (!user) {
                    navigation.navigate('Login');
                    return;
                  }
                  navigation.navigate('Checkout', { product });
                }}
              />
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingSafe: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  topBarTitle: {
    ...Typography.headingMedium,
    fontSize: 16,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleIconBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
  },
  innerMax: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  mediaCard: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.soft,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  mediaFormatOverlay: {
    position: 'absolute',
    left: Spacing.md,
    bottom: Spacing.md,
  },
  mediaCountOverlay: {
    position: 'absolute',
    right: Spacing.md,
    bottom: Spacing.md,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  mediaCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  infoCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  productTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 25,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 2,
  },
  categoryPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  sizeHint: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.soft,
  },
  storeIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  storeLogoImg: {
    width: '100%',
    height: '100%',
  },
  affiliateCard: {
    backgroundColor: Colors.successSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  affiliateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  affiliateIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  affiliateTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
  },
  affiliateSub: {
    fontSize: 11.5,
    color: '#15803D',
  },
  affiliateCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
  },
  affiliateCodeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  affiliateCodeValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#166534',
  },
  affiliateActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  affiliateJoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    borderRadius: 12,
  },
  affiliateActionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  storeInfo: {
    flex: 1,
    gap: 2,
  },
  storeName: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  storeSub: {
    ...Typography.caption,
  },
  specCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.soft,
  },
  sectionTitle: {
    ...Typography.headingMedium,
    fontSize: 15,
  },
  specRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  specChip: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    paddingVertical: 11,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  specChipLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  specChipValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  specChipHighlight: {
    flex: 1,
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingVertical: 11,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  specChipLabelHighlight: {
    fontSize: 11,
    color: Colors.primaryDark,
  },
  specChipValueHighlight: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  descCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  descText: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  inlineStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  inlineStatText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewForm: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  reviewFormLabel: {
    ...Typography.captionBold,
    color: Colors.textPrimary,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  reviewInput: {
    minHeight: 72,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    textAlignVertical: 'top',
    ...Typography.body,
    fontSize: 13,
  },
  noReviewText: {
    ...Typography.caption,
  },
  reviewItem: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 4,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewAuthor: {
    ...Typography.bodyMedium,
    fontSize: 13,
  },
  reviewComment: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  reviewDate: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  bottomBar: {
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  bottomInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  bottomIconBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCartAdded: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  bottomCta: {
    flex: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
