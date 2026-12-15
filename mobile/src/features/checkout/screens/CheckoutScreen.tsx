import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
import { ProductItem } from '../../home/api/homeTypes';
import { OrderModel, checkoutApi } from '../api/checkoutApi';

type Props = NativeStackScreenProps<RootStackParamList, 'Checkout'>;

const STEPS = [
  { num: 1, label: 'Ringkasan' },
  { num: 2, label: 'Pembayaran' },
  { num: 3, label: 'Selesai' },
];

export function CheckoutScreen({ route, navigation }: Props) {
  const { product: initialProduct, orderId } = route.params;
  const [product, setProduct] = useState<ProductItem | null>(
    initialProduct ?? null
  );
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'VA'>('QRIS');
  const [createdOrder, setCreatedOrder] = useState<OrderModel | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingOrder, setIsFetchingOrder] = useState(Boolean(orderId));

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    setIsFetchingOrder(true);
    setError(null);
    checkoutApi
      .getOrder(orderId)
      .then((res) => {
        if (!active) return;
        setCreatedOrder(res.order);
        setProduct(res.product);
        if (res.order.payment_method === 'VA') {
          setPaymentMethod('VA');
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

  const currentStep = isCompleted ? 3 : createdOrder ? 2 : 1;

  const handleCreateOrder = async () => {
    if (!product) return;
    setError(null);
    setIsLoading(true);
    try {
      const res = await checkoutApi.createOrder({
        product_id: product.id,
        payment_method: paymentMethod,
      });
      setCreatedOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulatePay = async () => {
    if (!createdOrder) return;
    setError(null);
    setIsLoading(true);
    try {
      const res = await checkoutApi.simulatePay(createdOrder.id);
      setCreatedOrder(res.order);
      setIsCompleted(true);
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

  if (!product) {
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
      {/* Top Bar + 3-Step Stepper (sesuai referensi Shopify Layar 3) */}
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
          {isCompleted && createdOrder ? (
            /* Layar 4 Referensi: Order Placed + Timeline */
            <View style={styles.successWrap}>
              <View style={styles.successIconOuter}>
                <Ionicons name="checkmark" size={34} color="#FFFFFF" />
              </View>
              <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
              <Text style={styles.successSub}>
                Order #{createdOrder.id} telah dikonfirmasi. Aset digital Anda sekarang tersedia di Koleksi Saya.
              </Text>

              <View style={styles.timelineCard}>
                {[
                  {
                    title: 'Pesanan Dibuat',
                    sub: `${product.title}`,
                  },
                  {
                    title: 'Pembayaran Dikonfirmasi',
                    sub: `${createdOrder.payment_method} • ${formatRupiah(
                      createdOrder.amount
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
                <View style={styles.badgeRow}>
                  <FormatBadge format={product.file_format} accent />
                  <Text style={styles.storeText}>{product.store_name}</Text>
                </View>
                <Text style={styles.productTitle}>{product.title}</Text>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total Pembayaran</Text>
                  <Text style={styles.price}>{formatRupiah(product.price)}</Text>
                </View>
              </View>

              {!createdOrder ? (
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
                              ? 'QRIS (Instan)'
                              : 'Virtual Account (Transfer Bank)'}
                          </Text>
                          <Text style={styles.methodSub}>
                            {method === 'QRIS'
                              ? 'Scan dari e-wallet atau mobile banking'
                              : 'Verifikasi otomatis tanpa upload bukti'}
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
                </View>
              ) : (
                <View style={styles.invoiceCard}>
                  <Text style={styles.invoiceStatus}>
                    Tagihan {createdOrder.payment_method} ({createdOrder.status})
                  </Text>
                  <Text style={styles.invoiceMeta}>
                    Order ID: {createdOrder.id}
                  </Text>
                  {createdOrder.va_number ? (
                    <Text style={styles.invoiceCode}>
                      Nomor VA: {createdOrder.va_number}
                    </Text>
                  ) : null}
                  {createdOrder.qris_string ? (
                    <Text style={styles.invoiceMeta} numberOfLines={2}>
                      QRIS: {createdOrder.qris_string}
                    </Text>
                  ) : null}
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
          ) : !createdOrder ? (
            <AppButton
              label={`Buat Tagihan • ${formatRupiah(product.price)}`}
              iconName="receipt-outline"
              isLoading={isLoading}
              onPress={handleCreateOrder}
            />
          ) : (
            <AppButton
              label="Simulasi Bayar Berhasil"
              iconName="checkmark-done-outline"
              isLoading={isLoading}
              onPress={handleSimulatePay}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  topHeader: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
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
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...Typography.headingMedium,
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
    backgroundColor: Colors.background,
    flexGrow: 1,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  storeText: {
    ...Typography.caption,
  },
  productTitle: {
    ...Typography.headingMedium,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  totalLabel: {
    ...Typography.caption,
  },
  price: {
    ...Typography.headingLarge,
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
    backgroundColor: Colors.surface,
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
    backgroundColor: Colors.background,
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
  invoiceCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  invoiceStatus: {
    ...Typography.headingMedium,
    color: Colors.primary,
  },
  invoiceMeta: {
    ...Typography.caption,
  },
  invoiceCode: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  successWrap: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.md,
  },
  successIconOuter: {
    width: 68,
    height: 68,
    borderRadius: Radius.pill,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  successTitle: {
    ...Typography.headingLarge,
    textAlign: 'center',
  },
  successSub: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  timelineCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.lg,
    gap: Spacing.md,
    marginTop: Spacing.sm,
    ...Shadows.soft,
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
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
  },
  bottomBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
});
