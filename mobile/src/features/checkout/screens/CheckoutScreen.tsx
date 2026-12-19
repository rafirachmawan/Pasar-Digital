import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { FormatBadge } from '../../../core/components/FormatBadge';
import { AppErrorView, AppLoadingView } from '../../../core/components/StateViews';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useCartStore } from '../../cart/hooks/useCartStore';
import { affiliateApi } from '../../affiliate/api/affiliateApi';
import { ProductItem } from '../../home/api/homeTypes';
import { OrderModel, checkoutApi } from '../api/checkoutApi';

type Props = NativeStackScreenProps<RootStackParamList, 'Checkout'>;

const STEPS = [
  { num: 1, label: 'Ringkasan' },
  { num: 2, label: 'Pembayaran' },
  { num: 3, label: 'Selesai' },
];

const VA_BANKS: { id: 'bca' | 'bni' | 'bri'; label: string }[] = [
  { id: 'bca', label: 'BCA VA' },
  { id: 'bni', label: 'BNI VA' },
  { id: 'bri', label: 'BRI VA' },
];

function computeGatewayFee(subtotal: number, method: 'QRIS' | 'VA') {
  if (subtotal <= 0) return 0;
  return method === 'VA' ? 4000 : Math.ceil(subtotal * 0.007);
}

export function CheckoutScreen({ route, navigation }: Props) {
  const { product: initialProduct, products: initialProducts, orderId } =
    route.params;
  const removeManyFromCart = useCartStore((s) => s.removeMany);
  const [checkoutProducts, setCheckoutProducts] = useState<ProductItem[]>(() => {
    if (initialProducts && initialProducts.length > 0) return initialProducts;
    if (initialProduct) return [initialProduct];
    return [];
  });
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'VA'>('QRIS');
  const [bankCode, setBankCode] = useState<'bca' | 'bni' | 'bri'>('bca');
  const [affiliateCode, setAffiliateCode] = useState('');
  const [affiliateApplied, setAffiliateApplied] = useState<{
    code: string;
    product_title: string;
    affiliate_name: string;
    commission_pct: number;
  } | null>(null);
  const [affiliateError, setAffiliateError] = useState<string | null>(null);
  const [isValidatingAff, setIsValidatingAff] = useState(false);
  const [createdOrders, setCreatedOrders] = useState<OrderModel[]>([]);
  const [checkoutGroupId, setCheckoutGroupId] = useState<string | null>(null);
  const [isMidtransLive, setIsMidtransLive] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isFetchingOrder, setIsFetchingOrder] = useState(Boolean(orderId));
  const [statusModal, setStatusModal] = useState<{
    type: 'pending' | 'error';
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    setIsFetchingOrder(true);
    setError(null);
    checkoutApi
      .getOrder(orderId)
      .then((res) => {
        if (!active) return;
        setCreatedOrders(
          res.orders && res.orders.length > 0 ? res.orders : [res.order]
        );
        setCheckoutGroupId(res.order.checkout_group_id || res.order.id);
        setCheckoutProducts(
          res.products && res.products.length > 0
            ? res.products
            : res.product
            ? [res.product]
            : []
        );
        if (
          res.order.status === 'EXPIRED' ||
          res.order.status === 'CANCELLED'
        ) {
          setError(
            'Tagihan ini telah kedaluwarsa atau dibatalkan. Silakan buat checkout baru.'
          );
        }
        if (res.order.payment_method === 'VA') {
          setPaymentMethod('VA');
          if (
            res.order.bank_code === 'bca' ||
            res.order.bank_code === 'bni' ||
            res.order.bank_code === 'bri'
          ) {
            setBankCode(res.order.bank_code);
          }
        }
        if (res.order.status === 'PAID') {
          setIsCompleted(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Gagal memuat detail pesanan'
        );
      })
      .finally(() => {
        if (active) setIsFetchingOrder(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const primaryOrder = createdOrders[0] ?? null;
  const subtotal = checkoutProducts.reduce((sum, p) => sum + p.price, 0);
  const gatewayFee = primaryOrder
    ? createdOrders.reduce((sum, o) => sum + Number(o.gateway_fee || 0), 0)
    : computeGatewayFee(subtotal, paymentMethod);
  const totalAmount = subtotal + gatewayFee;
  const currentStep = isCompleted ? 3 : createdOrders.length > 0 ? 2 : 1;

  const markPaidSuccess = useCallback(
    (paidOrders: OrderModel[]) => {
      setCreatedOrders(paidOrders);
      removeManyFromCart(checkoutProducts.map((p) => p.id));
      setIsCompleted(true);
    },
    [checkoutProducts, removeManyFromCart]
  );

  const handleCheckStatus = useCallback(
    async (silent = false) => {
      const targetGroup = checkoutGroupId || primaryOrder?.id;
      if (!targetGroup) return;
      if (!silent) setIsCheckingStatus(true);
      try {
        const res = await checkoutApi.checkGroupStatus(targetGroup);
        if (res.status === 'PAID') {
          markPaidSuccess(res.orders);
        } else if (res.status === 'EXPIRED' || res.status === 'CANCELLED') {
          setCreatedOrders(res.orders);
          setError(
            'Tagihan ini telah kedaluwarsa atau dibatalkan. Silakan buat checkout baru.'
          );
          if (!silent) {
            setStatusModal({
              type: 'error',
              title: 'Tagihan Tidak Aktif',
              message:
                'Pembayaran telah kedaluwarsa atau dibatalkan oleh Midtrans. Silakan buat checkout baru.',
            });
          }
        } else if (!silent) {
          setStatusModal({
            type: 'pending',
            title: 'Menunggu Pembayaran',
            message:
              'Pembayaran belum masuk di Midtrans. Selesaikan pembayaran pada halaman Midtrans terlebih dahulu.',
          });
        }
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error ? err.message : 'Gagal memeriksa status'
          );
        }
      } finally {
        if (!silent) setIsCheckingStatus(false);
      }
    },
    [checkoutGroupId, primaryOrder?.id, markPaidSuccess]
  );

  // Auto-poll status setiap 5 detik saat menunggu pembayaran Midtrans di Step 2
  useEffect(() => {
    if (
      currentStep !== 2 ||
      !checkoutGroupId ||
      primaryOrder?.status === 'EXPIRED' ||
      primaryOrder?.status === 'CANCELLED'
    ) {
      return;
    }
    const timer = setInterval(() => {
      void handleCheckStatus(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [currentStep, checkoutGroupId, primaryOrder?.status, handleCheckStatus]);

  const handleValidateAffiliate = async () => {
    const clean = affiliateCode.trim().toUpperCase();
    if (!clean) {
      setAffiliateApplied(null);
      setAffiliateError(null);
      return;
    }
    setIsValidatingAff(true);
    setAffiliateError(null);
    try {
      const info = await affiliateApi.validateCode(
        clean,
        checkoutProducts.map((p) => p.id)
      );
      setAffiliateApplied(info);
    } catch (err) {
      setAffiliateApplied(null);
      setAffiliateError(
        err instanceof Error ? err.message : 'Kode affiliate tidak valid'
      );
    } finally {
      setIsValidatingAff(false);
    }
  };

  const handleCreateOrder = async () => {
    if (checkoutProducts.length === 0) return;
    setError(null);
    setIsLoading(true);
    try {
      const res = await checkoutApi.createGroupCheckout({
        product_ids: checkoutProducts.map((p) => p.id),
        payment_method: paymentMethod,
        bank_code: paymentMethod === 'VA' ? bankCode : undefined,
        affiliate_code: affiliateApplied?.code,
      });
      setCreatedOrders(res.orders);
      setCheckoutGroupId(res.checkout_group_id);
      setIsMidtransLive(Boolean(res.is_midtrans_live));
      const firstOrder = res.orders?.[0];
      if (
        firstOrder &&
        !firstOrder.qr_image_url &&
        !firstOrder.va_number &&
        firstOrder.payment_url
      ) {
        Linking.openURL(firstOrder.payment_url).catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tagihan');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulatePay = async () => {
    const targetId = checkoutGroupId || primaryOrder?.id;
    if (!targetId) return;
    setError(null);
    setIsLoading(true);
    try {
      const res = await checkoutApi.simulatePay(targetId);
      markPaidSuccess(res.orders && res.orders.length > 0 ? res.orders : [res.order]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulasi pembayaran gagal');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetchingOrder) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <AppLoadingView />
      </SafeAreaView>
    );
  }

  if (checkoutProducts.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <AppErrorView
          message={error || 'Data pesanan tidak ditemukan'}
          onRetry={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topHeader}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={Colors.textPrimary}
            />
          </Pressable>
          <Text style={styles.headerTitle}>
            {isCompleted ? 'Pesanan Selesai' : 'Checkout'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.stepperRow}>
          {STEPS.map((s, idx) => {
            const doneOrActive = currentStep >= s.num;
            return (
              <React.Fragment key={s.num}>
                <View style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      doneOrActive && styles.stepCircleActive,
                    ]}
                  >
                    {currentStep > s.num || isCompleted ? (
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                    ) : (
                      <Text
                        style={[
                          styles.stepNum,
                          doneOrActive && styles.stepNumActive,
                        ]}
                      >
                        {s.num}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      doneOrActive && styles.stepLabelActive,
                    ]}
                  >
                    {s.label}
                  </Text>
                </View>
                {idx < STEPS.length - 1 ? (
                  <View
                    style={[
                      styles.stepLine,
                      currentStep > s.num && styles.stepLineActive,
                    ]}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerMaxWidth}>
          {isCompleted && primaryOrder ? (
            <View style={styles.successWrap}>
              <View style={styles.successIconOuter}>
                <Ionicons name="checkmark" size={34} color="#FFFFFF" />
              </View>
              <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
              <Text style={styles.successSub}>
                {createdOrders.length > 1
                  ? `${createdOrders.length} pesanan telah dikonfirmasi.`
                  : `Order #${primaryOrder.id} telah dikonfirmasi.`}{' '}
                Aset digital Anda sekarang tersedia di Koleksi Saya.
              </Text>

              <View style={styles.timelineCard}>
                {[
                  {
                    title: 'Pesanan Dibuat',
                    sub:
                      checkoutProducts.length > 1
                        ? `${checkoutProducts.length} produk digital`
                        : checkoutProducts[0].title,
                  },
                  {
                    title: 'Pembayaran Dikonfirmasi',
                    sub: `${primaryOrder.payment_method} • ${formatRupiah(
                      totalAmount
                    )}`,
                  },
                  {
                    title: 'Akses Koleksi Terbuka',
                    sub: 'Siap diunduh permanen via Signed URL',
                  },
                ].map((step) => (
                  <View key={step.title} style={styles.timelineRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={Colors.success}
                    />
                    <View style={styles.timelineText}>
                      <Text style={styles.timelineTitle}>{step.title}</Text>
                      <Text style={styles.timelineSub} numberOfLines={2}>
                        {step.sub}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryCardHeader}>
                  Ringkasan Pesanan ({checkoutProducts.length} item)
                </Text>
                {checkoutProducts.map((item, idx) => (
                  <View
                    key={item.id}
                    style={[
                      styles.summaryItemRow,
                      idx > 0 && styles.summaryItemDivider,
                    ]}
                  >
                    <View style={styles.summaryThumbBox}>
                      {item.preview_urls[0] ? (
                        <Image
                          source={{ uri: item.preview_urls[0] }}
                          style={styles.summaryThumb}
                          resizeMode="cover"
                        />
                      ) : (
                        <Ionicons
                          name="document-text-outline"
                          size={18}
                          color={Colors.primary}
                        />
                      )}
                    </View>
                    <View style={styles.summaryItemMeta}>
                      <Text style={styles.productTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <View style={styles.badgeRow}>
                        <FormatBadge format={item.file_format} />
                        <Text style={styles.storeText} numberOfLines={1}>
                          {item.store_name}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.itemPrice}>
                      {formatRupiah(item.price)}
                    </Text>
                  </View>
                ))}

                <View style={styles.feeDivider} />

                <View style={styles.feeLine}>
                  <Text style={styles.feeLabel}>Subtotal Produk</Text>
                  <Text style={styles.feeValue}>{formatRupiah(subtotal)}</Text>
                </View>

                <View style={styles.feeLine}>
                  <Text style={styles.feeLabel}>
                    Biaya Admin ({paymentMethod === 'VA' ? 'VA' : 'QRIS 0.7%'})
                  </Text>
                  <Text style={styles.feeValue}>{formatRupiah(gatewayFee)}</Text>
                </View>

                <View style={styles.feeLine}>
                  <Text style={styles.feeLabel}>Komisi Platform</Text>
                  <Text style={styles.feeFree}>Gratis (0%)</Text>
                </View>

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total Pembayaran</Text>
                  <Text style={styles.price}>{formatRupiah(totalAmount)}</Text>
                </View>

                {!primaryOrder ? (
                  <View style={styles.affInputWrap}>
                    <Text style={styles.feeLabel}>Kode Affiliate (Opsional)</Text>
                    <View style={styles.affInputRow}>
                      <TextInput
                        value={affiliateCode}
                        onChangeText={(t) => {
                          setAffiliateCode(t.toUpperCase());
                          if (affiliateApplied) setAffiliateApplied(null);
                          if (affiliateError) setAffiliateError(null);
                        }}
                        placeholder="Contoh: AFF-A1B2C3"
                        placeholderTextColor={Colors.textSecondary}
                        autoCapitalize="characters"
                        style={styles.affInput}
                      />
                      <Pressable
                        onPress={() => void handleValidateAffiliate()}
                        disabled={isValidatingAff}
                        style={styles.affApplyBtn}
                      >
                        <Text style={styles.affApplyText}>
                          {isValidatingAff ? '...' : 'Terapkan'}
                        </Text>
                      </Pressable>
                    </View>
                    {affiliateApplied ? (
                      <Text style={styles.affSuccessText}>
                        Kode valid • Mendukung {affiliateApplied.affiliate_name} ({affiliateApplied.commission_pct}%)
                      </Text>
                    ) : affiliateError ? (
                      <Text style={styles.affErrorText}>{affiliateError}</Text>
                    ) : null}
                  </View>
                ) : null}
              </View>

              {!primaryOrder ? (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Metode Pembayaran</Text>

                  {(['QRIS', 'VA'] as const).map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <Pressable
                        key={method}
                        onPress={() => setPaymentMethod(method)}
                        style={[
                          styles.methodCard,
                          active && styles.methodCardActive,
                        ]}
                      >
                        <View
                          style={[
                            styles.methodIconBox,
                            active && styles.methodIconBoxActive,
                          ]}
                        >
                          <Ionicons
                            name={
                              method === 'QRIS'
                                ? 'qr-code-outline'
                                : 'card-outline'
                            }
                            size={20}
                            color={active ? '#FFFFFF' : Colors.textPrimary}
                          />
                        </View>
                        <View style={styles.methodInfo}>
                          <Text style={styles.methodTitle}>
                            {method === 'QRIS'
                              ? 'QRIS (Instan • Biaya 0.7%)'
                              : 'Virtual Account (Biaya Rp4.000)'}
                          </Text>
                          <Text style={styles.methodSub}>
                            {method === 'QRIS'
                              ? 'Scan dari e-wallet atau mobile banking'
                              : 'Transfer bank verifikasi otomatis Midtrans'}
                          </Text>
                        </View>
                        <Ionicons
                          name={active ? 'checkmark-circle' : 'ellipse-outline'}
                          size={22}
                          color={active ? Colors.primary : Colors.border}
                        />
                      </Pressable>
                    );
                  })}

                  {paymentMethod === 'VA' ? (
                    <View style={styles.bankRow}>
                      {VA_BANKS.map((bank) => {
                        const active = bankCode === bank.id;
                        return (
                          <Pressable
                            key={bank.id}
                            onPress={() => setBankCode(bank.id)}
                            style={[
                              styles.bankChip,
                              active && styles.bankChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.bankChipText,
                                active && styles.bankChipTextActive,
                              ]}
                            >
                              {bank.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={styles.invoiceCard}>
                  <View style={styles.invoiceHeaderRow}>
                    <Text style={styles.invoiceStatus}>
                      Tagihan {primaryOrder.payment_method}
                      {primaryOrder.bank_code
                        ? ` (${primaryOrder.bank_code.toUpperCase()})`
                        : ''}
                    </Text>
                    <View style={styles.pendingPill}>
                      <Text style={styles.pendingPillText}>
                        {primaryOrder.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.invoiceMeta}>
                    Ref Midtrans: {checkoutGroupId || primaryOrder.id}
                  </Text>

                  {primaryOrder.qr_image_url ? (
                    <View style={styles.qrBox}>
                      <Image
                        source={{ uri: primaryOrder.qr_image_url }}
                        style={styles.qrImage}
                        resizeMode="contain"
                      />
                      <Text style={styles.codeLabel}>
                        Scan QRIS di atas dengan e-wallet / Simulator Midtrans
                      </Text>
                    </View>
                  ) : null}

                  {primaryOrder.va_number ? (
                    <View style={styles.codeBox}>
                      <Text style={styles.codeLabel}>
                        Nomor Virtual Account (
                        {(primaryOrder.bank_code || 'BCA').toUpperCase()})
                      </Text>
                      <Text style={styles.invoiceCode} selectable>
                        {primaryOrder.va_number}
                      </Text>
                    </View>
                  ) : null}

                  {primaryOrder.qris_string && !primaryOrder.qr_image_url ? (
                    <View style={styles.codeBox}>
                      <Text style={styles.codeLabel}>Kode Pembayaran QRIS</Text>
                      <Text style={styles.invoiceMeta} numberOfLines={2}>
                        {primaryOrder.qris_string}
                      </Text>
                    </View>
                  ) : null}

                  {primaryOrder.payment_url &&
                  !primaryOrder.qr_image_url &&
                  !primaryOrder.va_number ? (
                    <AppButton
                      label="Buka Halaman Pembayaran Midtrans"
                      iconName="open-outline"
                      onPress={() => {
                        if (primaryOrder.payment_url) {
                          Linking.openURL(primaryOrder.payment_url).catch(() => {
                            setStatusModal({
                              type: 'error',
                              title: 'Gagal Membuka Link',
                              message:
                                'Salin atau buka URL pembayaran Midtrans dari browser Anda.',
                            });
                          });
                        }
                      }}
                    />
                  ) : null}

                  <Pressable
                    onPress={() => void handleCheckStatus(false)}
                    disabled={isCheckingStatus}
                    style={styles.checkStatusBtn}
                  >
                    <Ionicons
                      name="refresh-outline"
                      size={16}
                      color={Colors.primary}
                    />
                    <Text style={styles.checkStatusText}>
                      {isCheckingStatus
                        ? 'Memeriksa Midtrans...'
                        : 'Cek Status Pembayaran'}
                    </Text>
                  </Pressable>
                </View>
              )}

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.innerMaxWidth}>
          {isCompleted ? (
            <AppButton
              label="Buka Koleksi Saya"
              iconName="folder-open-outline"
              onPress={() =>
                navigation.navigate('MainTabs', { screen: 'Library' } as never)
              }
            />
          ) : !primaryOrder ? (
            <AppButton
              label={`Buat Tagihan • ${formatRupiah(totalAmount)}`}
              iconName="receipt-outline"
              isLoading={isLoading}
              onPress={handleCreateOrder}
            />
          ) : (
            <AppButton
              label={
                isMidtransLive
                  ? 'Simulasi Bayar Lunas (Dev)'
                  : 'Simulasi Bayar Berhasil'
              }
              iconName="checkmark-done-outline"
              isLoading={isLoading}
              onPress={handleSimulatePay}
            />
          )}
        </View>
      </View>

      <Modal
        visible={Boolean(statusModal)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setStatusModal(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setStatusModal(null)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View
              style={[
                styles.modalIconWrap,
                statusModal?.type === 'pending'
                  ? styles.modalIconPending
                  : styles.modalIconError,
              ]}
            >
              <Ionicons
                name={
                  statusModal?.type === 'pending' ? 'time' : 'alert-circle'
                }
                size={32}
                color={
                  statusModal?.type === 'pending' ? Colors.warning : Colors.error
                }
              />
            </View>
            <Text style={styles.modalTitle}>{statusModal?.title}</Text>
            <Text style={styles.modalMessage}>{statusModal?.message}</Text>

            {primaryOrder ? (
              <View style={styles.modalInfoBox}>
                <View style={styles.modalInfoRow}>
                  <Text style={styles.modalInfoLabel}>Total Tagihan</Text>
                  <Text style={styles.modalInfoValue}>
                    {formatRupiah(totalAmount)}
                  </Text>
                </View>
                <View style={styles.modalInfoRow}>
                  <Text style={styles.modalInfoLabel}>Ref Midtrans</Text>
                  <Text style={styles.modalInfoRef} numberOfLines={1}>
                    {checkoutGroupId || primaryOrder.id}
                  </Text>
                </View>
              </View>
            ) : null}

            <View style={styles.modalBtnWrap}>
              <AppButton label="Mengerti" onPress={() => setStatusModal(null)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  topHeader: {
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...Typography.headingMedium,
    fontSize: 17,
  },
  headerSpacer: {
    width: 38,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: Radius.pill,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: Colors.primary,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  stepNumActive: {
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  stepLabelActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  stepLine: {
    width: 38,
    height: 2,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.sm,
    marginBottom: 14,
  },
  stepLineActive: {
    backgroundColor: Colors.primary,
  },
  scrollContent: {
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
    flexGrow: 1,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  summaryCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.soft,
  },
  summaryCardHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  summaryItemDivider: {
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  summaryThumbBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  summaryThumb: {
    width: '100%',
    height: '100%',
  },
  summaryItemMeta: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  storeText: {
    ...Typography.caption,
    fontSize: 11,
    flex: 1,
  },
  productTitle: {
    ...Typography.bodyMedium,
    fontSize: 13.5,
    lineHeight: 18,
  },
  itemPrice: {
    fontSize: 13.5,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  feeDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  feeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  feeLabel: {
    ...Typography.caption,
  },
  feeValue: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  feeFree: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.success,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  totalLabel: {
    ...Typography.bodyMedium,
    fontSize: 14,
  },
  price: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primary,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.headingMedium,
  },
  methodCard: {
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
  methodCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  methodIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodIconBoxActive: {
    backgroundColor: Colors.primary,
  },
  methodInfo: {
    flex: 1,
    gap: 2,
  },
  methodTitle: {
    ...Typography.bodyMedium,
  },
  methodSub: {
    ...Typography.caption,
  },
  bankRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  bankChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  bankChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  bankChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  bankChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  invoiceCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  invoiceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pendingPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  pendingPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  qrBox: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  qrImage: {
    width: 190,
    height: 190,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  codeBox: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 4,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  invoiceStatus: {
    ...Typography.headingMedium,
    color: Colors.textPrimary,
  },
  invoiceMeta: {
    ...Typography.caption,
  },
  invoiceCode: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
    textAlign: 'center',
  },
  checkStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    marginTop: 4,
  },
  checkStatusText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  successWrap: {
    alignItems: 'center',
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  successIconOuter: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.button,
  },
  successTitle: {
    ...Typography.headingLarge,
    textAlign: 'center',
  },
  successSub: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  timelineCard: {
    width: '100%',
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  timelineText: {
    flex: 1,
    gap: 2,
  },
  timelineTitle: {
    ...Typography.bodyMedium,
  },
  timelineSub: {
    ...Typography.caption,
  },
  errorBox: {
    backgroundColor: Colors.errorSurface,
    borderRadius: 12,
    padding: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
  },
  bottomBar: {
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.card,
  },
  modalIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  modalIconPending: {
    backgroundColor: Colors.warningSurface,
  },
  modalIconError: {
    backgroundColor: Colors.errorSurface,
  },
  modalTitle: {
    ...Typography.headingMedium,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  modalMessage: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalInfoBox: {
    width: '100%',
    marginTop: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  modalInfoLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  modalInfoValue: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  modalInfoRef: {
    ...Typography.caption,
    color: Colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  modalBtnWrap: {
    width: '100%',
    marginTop: Spacing.lg,
  },
  affInputWrap: {
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 6,
  },
  affInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  affInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.background,
    ...Typography.body,
    fontSize: 13,
  },
  affApplyBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  affApplyText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  affSuccessText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.success,
  },
  affErrorText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.error,
  },
});
