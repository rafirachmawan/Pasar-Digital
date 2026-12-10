import React, { useState } from 'react';
import {
  Alert,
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
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { OrderModel, checkoutApi } from '../api/checkoutApi';

type Props = NativeStackScreenProps<RootStackParamList, 'Checkout'>;

export function CheckoutScreen({ route, navigation }: Props) {
  const { product } = route.params;
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'VA'>('QRIS');
  const [createdOrder, setCreatedOrder] = useState<OrderModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateOrder = async () => {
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
      await checkoutApi.simulatePay(createdOrder.id);
      Alert.alert(
        'Pembayaran Berhasil',
        'Produk otomatis masuk ke Koleksi Saya dan saldo toko bertambah 100%.',
        [
          {
            text: 'Lihat Koleksi Saya',
            onPress: () => navigation.navigate('MainTabs'),
          },
        ]
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulasi pembayaran gagal');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Soft-Tinted Hero Header (selaras dengan ProductDetail & referensi kanan) */}
        <View style={styles.heroSection}>
          <View style={styles.heroTopBar}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.circleIconBtn}
            >
              <Ionicons
                name="chevron-back"
                size={20}
                color={Colors.textPrimary}
              />
            </Pressable>
            <FormatBadge format={product.file_format} accent />
          </View>

          <Text style={styles.heroCaption}>Ringkasan Checkout</Text>
          <Text style={styles.heroTitle}>{product.title}</Text>
          <Text style={styles.heroStore}>{product.store_name}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Total Pembayaran</Text>
            <Text style={styles.priceValue}>{formatRupiah(product.price)}</Text>
          </View>
        </View>

        {/* White Rounded-Top Sheet */}
        <View style={styles.sheetBody}>
          {!createdOrder ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pilih Metode Pembayaran</Text>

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
                        name={method === 'QRIS' ? 'qr-code-outline' : 'card-outline'}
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

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tagihan Siap Dibayar</Text>
              <View style={styles.invoiceCard}>
                <Text style={styles.invoiceStatus}>
                  {createdOrder.payment_method} • {createdOrder.status}
                </Text>
                <Text style={styles.invoiceMeta}>Order ID: {createdOrder.id}</Text>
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

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Action Bar (sesuai referensi kanan) */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.bottomIconBtn}
        >
          <Ionicons
            name="arrow-back-outline"
            size={20}
            color={Colors.textPrimary}
          />
        </Pressable>
        <View style={styles.bottomCta}>
          {!createdOrder ? (
            <AppButton
              label="Buat Tagihan Pembayaran"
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
    backgroundColor: Colors.primaryLight,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: Colors.surface,
  },
  heroSection: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 40,
    gap: Spacing.xs,
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  circleIconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.soft,
  },
  heroCaption: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 27,
  },
  heroStore: {
    ...Typography.caption,
  },
  priceRow: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  priceLabel: {
    ...Typography.caption,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primary,
  },
  sheetBody: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -24,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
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
    backgroundColor: Colors.textPrimary,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  bottomIconBtn: {
    width: 50,
    height: 50,
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCta: {
    flex: 1,
  },
});
