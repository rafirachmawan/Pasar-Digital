import React from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppConfig } from '../../../core/config/appConfig';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';

const PUBLIC_FALLBACK_URL = 'https://pasar-digital-gules.vercel.app/privacy-policy';

export function getPrivacyPolicyUrl(): string {
  const base = String(AppConfig.baseUrl || '').replace(/\/api\/?$/, '');
  if (
    base.startsWith('https://') ||
    (base.startsWith('http://') &&
      !base.includes('localhost') &&
      !base.includes('10.0.2.2'))
  ) {
    return `${base}/privacy-policy`;
  }
  return PUBLIC_FALLBACK_URL;
}

const SECTIONS = [
  {
    title: '1. Informasi yang Kami Kumpulkan',
    body: 'Digimart mengumpulkan data akun (nama, email, foto profil, serta kredensial Login Google bila digunakan), data toko & rekening penjual untuk pencairan saldo, serta riwayat transaksi, chat, dan komisi affiliate.',
  },
  {
    title: '2. Penggunaan Informasi',
    body: 'Data digunakan untuk menjalankan fitur marketplace produk digital, pemrosesan pembayaran melalui Midtrans, pembaca Storybook (TTS), Worksheet interaktif, penyelesaian komplain/refund, serta notifikasi pesanan dan penarikan dana.',
  },
  {
    title: '3. Keamanan & Penyimpanan File',
    body: 'Data disimpan di database cloud terenkripsi (Neon Postgres). File produk digital disimpan privat di Neon Object Storage dan hanya dapat diunduh melalui tautan sementara (signed URL) oleh pembeli yang berhak.',
  },
  {
    title: '4. Pembagian Data ke Pihak Ketiga',
    body: 'Digimart tidak menjual data pribadi pengguna. Data hanya dibagikan terbatas ke layanan yang diperlukan seperti Midtrans (verifikasi pembayaran) dan Google (autentikasi Login Google).',
  },
  {
    title: '5. Hak Pengguna & Penghapusan Akun',
    body: 'Anda berhak memperbarui data profil/toko atau mengajukan penghapusan akun beserta data pribadi kapan saja melalui menu Chat CS Digimart di dalam aplikasi.',
  },
];

export function PrivacyPolicyScreen() {
  const policyUrl = getPrivacyPolicyUrl();

  const handleShare = async () => {
    try {
      await Share.share({
        title: 'Kebijakan Privasi Digimart',
        message: `Kebijakan Privasi Digimart:\n${policyUrl}`,
        url: policyUrl,
      });
    } catch {
      // Abaikan jika dibatalkan
    }
  };

  const handleOpenWeb = async () => {
    try {
      await Linking.openURL(policyUrl);
    } catch {
      Alert.alert(
        'Gagal Membuka Link',
        `Buka tautan berikut di browser Anda:\n${policyUrl}`
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Ionicons name="shield-checkmark" size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>Kebijakan Privasi Digimart</Text>
          <Text style={styles.heroSub}>
            Terakhir diperbarui: 20 Desember 2026
          </Text>
        </View>

        <View style={styles.linkCard}>
          <Text style={styles.linkLabel}>Tautan Publik Kebijakan Privasi</Text>
          <Text style={styles.linkValue} selectable numberOfLines={2}>
            {policyUrl}
          </Text>
          <View style={styles.linkActions}>
            <Pressable onPress={() => void handleShare()} style={styles.shareBtn}>
              <Ionicons name="share-social-outline" size={16} color="#FFFFFF" />
              <Text style={styles.shareBtnText}>Bagikan Link</Text>
            </Pressable>
            <Pressable onPress={() => void handleOpenWeb()} style={styles.openBtn}>
              <Ionicons name="open-outline" size={16} color={Colors.primaryDark} />
              <Text style={styles.openBtnText}>Buka Web</Text>
            </Pressable>
          </View>
        </View>

        {SECTIONS.map((sec) => (
          <View key={sec.title} style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{sec.title}</Text>
            <Text style={styles.sectionBody}>{sec.body}</Text>
          </View>
        ))}

        <Text style={styles.footer}>
          © 2026 Digimart. Seluruh hak dilindungi.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  heroCard: {
    backgroundColor: '#1E3A8A',
    borderRadius: 20,
    padding: Spacing.lg,
    gap: 6,
    ...Shadows.card,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12,
    color: '#BFDBFE',
  },
  linkCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    padding: Spacing.md,
    gap: 8,
    ...Shadows.soft,
  },
  linkLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
    textTransform: 'uppercase',
  },
  linkValue: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  linkActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  shareBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  openBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  openBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 4,
  },
  sectionTitle: {
    ...Typography.bodyMedium,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  sectionBody: {
    ...Typography.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  footer: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
});
