import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppSelectField } from '../../../core/components/AppSelectField';
import { apiGet, apiPost } from '../../../core/network/apiClient';
import { Colors, Radius, Shadows, Spacing } from '../../../core/theme';
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from '../../../core/utils/formatters';
import { ProductItem } from '../../home/api/homeTypes';

interface FlashSaleRequestItem {
  id: string;
  product_title: string;
  original_price: number;
  flash_price: number;
  quota: number;
  sold_count: number;
  duration_hours: number;
  status: string;
  admin_note: string | null;
}

interface Props {
  visible: boolean;
  products: ProductItem[];
  onClose: () => void;
}

export function FlashSaleRequestModal({ visible, products, onClose }: Props) {
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [flashPriceInput, setFlashPriceInput] = useState('');
  const [quota, setQuota] = useState('10');
  const [durationHours, setDurationHours] = useState('24');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [myRequests, setMyRequests] = useState<FlashSaleRequestItem[]>([]);

  useEffect(() => {
    if (visible) {
      if (!selectedProductId && products[0]?.id) {
        setSelectedProductId(products[0].id);
      }
      apiGet<FlashSaleRequestItem[]>('/flash-sales/mine')
        .then(setMyRequests)
        .catch(() => {});
    }
  }, [visible, products, selectedProductId]);

  const handleSubmit = async () => {
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) {
      Alert.alert('Pilih Produk', 'Pilih produk yang ingin diajukan Flash Sale.');
      return;
    }
    const priceNum = parseRupiahInput(flashPriceInput);
    const basePrice = Number(prod.original_price || prod.price);
    if (priceNum < 1000 || priceNum >= basePrice) {
      Alert.alert(
        'Harga Tidak Valid',
        `Harga Flash Sale harus minimal Rp1.000 dan di bawah ${formatRupiah(basePrice)}.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await apiPost('/flash-sales/request', {
        product_id: prod.id,
        flash_price: priceNum,
        quota: Math.max(1, Number(quota || 10)),
        duration_hours: Number(durationHours || 24),
      });
      Alert.alert(
        'Pengajuan Terkirim',
        'Pengajuan Flash Sale menunggu persetujuan (ACC) Super Admin.'
      );
      setFlashPriceInput('');
      const refreshed = await apiGet<FlashSaleRequestItem[]>('/flash-sales/mine').catch(() => []);
      setMyRequests(refreshed);
    } catch (err) {
      Alert.alert(
        'Gagal Mengajukan',
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="flash" size={18} color="#EA580C" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Ajukan Flash Sale</Text>
                <Text style={styles.subtitle}>
                  Tayang di Beranda setelah di-ACC Super Admin
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <Ionicons name="close" size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={{ maxHeight: 420 }}
            contentContainerStyle={{ gap: 12 }}
            showsVerticalScrollIndicator={false}
          >
            <AppSelectField
              label="Pilih Produk"
              value={selectedProductId}
              options={products.map((p) => ({
                value: p.id,
                label: p.title,
                description: `Harga normal: ${formatRupiah(p.original_price || p.price)}`,
                icon: 'cube-outline',
              }))}
              leftIcon="cube-outline"
              onSelect={setSelectedProductId}
            />

            <View style={styles.field}>
              <Text style={styles.label}>Harga Flash Sale (Rp)</Text>
              <TextInput
                value={flashPriceInput}
                onChangeText={(t) => setFlashPriceInput(formatRupiahInput(t))}
                placeholder="Contoh: Rp10.000"
                placeholderTextColor={Colors.textSecondary}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>Kuota Pembeli</Text>
                <TextInput
                  value={quota}
                  onChangeText={setQuota}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>Durasi Tayang</Text>
                <View style={styles.durRow}>
                  {[
                    { l: '6j', v: '6' },
                    { l: '12j', v: '12' },
                    { l: '24j', v: '24' },
                    { l: '3h', v: '72' },
                  ].map((opt) => (
                    <Pressable
                      key={opt.v}
                      onPress={() => setDurationHours(opt.v)}
                      style={[
                        styles.durChip,
                        durationHours === opt.v && styles.durChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.durText,
                          durationHours === opt.v && styles.durTextActive,
                        ]}
                      >
                        {opt.l}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => void handleSubmit()}
              disabled={isSubmitting}
              style={styles.submitBtn}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="flash" size={16} color="#FFFFFF" />
                  <Text style={styles.submitText}>Kirim Pengajuan Flash Sale</Text>
                </>
              )}
            </Pressable>

            {myRequests.length > 0 ? (
              <View style={styles.historyWrap}>
                <Text style={styles.label}>Riwayat Pengajuan Saya</Text>
                {myRequests.slice(0, 5).map((r) => (
                  <View key={r.id} style={styles.histItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.histTitle} numberOfLines={1}>
                        {r.product_title}
                      </Text>
                      <Text style={styles.histSub}>
                        {formatRupiah(r.flash_price)} • Kuota {r.sold_count}/{r.quota} •{' '}
                        {r.duration_hours} jam
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        r.status === 'APPROVED'
                          ? styles.statusOk
                          : r.status === 'PENDING'
                          ? styles.statusWait
                          : styles.statusReject,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          r.status === 'APPROVED'
                            ? { color: '#15803D' }
                            : r.status === 'PENDING'
                            ? { color: '#B45309' }
                            : { color: '#DC2626' },
                        ]}
                      >
                        {r.status === 'PENDING'
                          ? 'MENUNGGU'
                          : r.status === 'APPROVED'
                          ? 'AKTIF'
                          : r.status}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: Spacing.lg,
    gap: 12,
    ...Shadows.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 11.5,
    color: Colors.textSecondary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    fontSize: 13.5,
    color: Colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  durRow: {
    flexDirection: 'row',
    gap: 4,
    height: 44,
    alignItems: 'center',
  },
  durChip: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durChipActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  durText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  durTextActive: {
    color: '#FFFFFF',
  },
  submitBtn: {
    height: 46,
    borderRadius: 14,
    backgroundColor: '#EA580C',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  historyWrap: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    gap: 6,
  },
  histItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 9,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  histTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  histSub: {
    fontSize: 10.5,
    color: Colors.textSecondary,
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  statusOk: { backgroundColor: '#DCFCE7' },
  statusWait: { backgroundColor: '#FEF3C7' },
  statusReject: { backgroundColor: '#FEE2E2' },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
});
