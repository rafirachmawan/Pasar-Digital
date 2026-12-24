import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Updates from 'expo-updates';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppConfig } from '../../../core/config/appConfig';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { pickSquareAvatarBase64 } from '../../../core/utils/avatarPicker';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import {
  appVersionApi,
  AppVersionInfo,
} from '../../app_version/api/appVersionApi';
import { AppUpdateModal } from '../../app_version/components/AppUpdateModal';
import { useCartStore } from '../../cart/hooks/useCartStore';
import { useWishlistStore } from '../../wishlist/hooks/useWishlistStore';
import { useAuthStore } from '../hooks/useAuthStore';

export function ProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { user, updateAvatar, logout } = useAuthStore();
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<AppVersionInfo | null>(
    null
  );
  const cartCount = useCartStore((s) => s.items.length);
  const wishlistCount = useWishlistStore((s) => s.items.length);

  const handleCheckUpdate = async () => {
    setIsCheckingUpdate(true);
    try {
      // 1. Cek update APK besar dari Web Super Admin
      const latest = await appVersionApi.checkVersion();
      if (latest && latest.version_code > AppConfig.currentVersionCode) {
        setAvailableUpdate(latest);
        return;
      }

      // 2. Cek update cepat OTA (EAS Update) untuk perubahan UI / JS
      if (!__DEV__ && Updates.isEnabled) {
        const ota = await Updates.checkForUpdateAsync();
        if (ota.isAvailable) {
          await Updates.fetchUpdateAsync();
          Alert.alert(
            'Pembaruan Siap Diterapkan',
            'Versi terbaru Digimart telah diunduh. Muat ulang aplikasi sekarang untuk melihat fitur terbaru?',
            [
              { text: 'Nanti', style: 'cancel' },
              {
                text: 'Muat Ulang',
                onPress: () => {
                  void Updates.reloadAsync();
                },
              },
            ]
          );
          return;
        }
      }

      Alert.alert(
        'Aplikasi Sudah Terbaru',
        `Anda sudah menggunakan Digimart versi ${AppConfig.currentVersionName}.`
      );
    } catch (err) {
      Alert.alert(
        'Gagal Mengecek Pembaruan',
        err instanceof Error
          ? err.message
          : 'Pastikan perangkat terhubung ke internet.'
      );
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleChangeAvatar = async () => {
    const base64 = await pickSquareAvatarBase64();
    if (!base64) return;
    setIsUpdatingAvatar(true);
    try {
      await updateAvatar(base64);
    } catch (err) {
      Alert.alert(
        'Gagal Mengganti Foto',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah foto'
      );
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.guestSafe} edges={['top']}>
        <View style={styles.guestWrap}>
          <View style={styles.guestIconBox}>
            <Ionicons name="person-outline" size={34} color={Colors.primary} />
          </View>
          <Text style={styles.guestTitle}>Masuk ke Akun Anda</Text>
          <Text style={styles.guestSub}>
            Masuk untuk membeli produk digital, melihat riwayat pesanan, atau membuka toko Anda sendiri.
          </Text>
          <View style={styles.guestBtnWrap}>
            <AppButton
              label="Masuk / Daftar Sekarang"
              iconName="log-in-outline"
              onPress={() => navigation.navigate('Login')}
            />
          </View>
          <Pressable
            onPress={() => navigation.navigate('PrivacyPolicy')}
            style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 5 }}
          >
            <Ionicons name="shield-checkmark-outline" size={14} color={Colors.primary} />
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: Colors.primary }}>
              Kebijakan Privasi Digimart
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>Akun Saya</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 112 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerMax}>
          {/* Hero Identitas Akun */}
          <View style={styles.heroCard}>
            <Pressable
              onPress={() => void handleChangeAvatar()}
              disabled={isUpdatingAvatar}
              style={styles.avatarWrap}
              accessibilityLabel="Ganti Foto Profil"
            >
              {user.avatar_url ? (
                <Image source={{ uri: user.avatar_url }} style={styles.heroAvatar} />
              ) : (
                <View style={styles.heroAvatarFallback}>
                  <Text style={styles.avatarInitials}>
                    {user.name
                      .split(' ')
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase() || '')
                      .join('') || 'U'}
                  </Text>
                </View>
              )}
              <View style={styles.heroCameraBadge}>
                {isUpdatingAvatar ? (
                  <ActivityIndicator size={10} color="#1E3A8A" />
                ) : (
                  <Ionicons name="camera" size={11} color="#1E3A8A" />
                )}
              </View>
            </Pressable>
            <View style={styles.identityText}>
              <Text style={styles.heroName} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={styles.heroEmail} numberOfLines={1}>
                {user.email}
              </Text>
              <View style={styles.heroBadgeRow}>
                <View style={styles.heroVerifiedPill}>
                  <Ionicons name="checkmark-circle" size={12} color="#86EFAC" />
                  <Text style={styles.heroVerifiedText}>Terverifikasi</Text>
                </View>
                <View style={styles.heroRolePill}>
                  <Text style={styles.heroRoleText}>
                    {user.has_store ? 'Seller' : 'Pembeli'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Akses Cepat Pembeli (4 Kolom) */}
          <View style={styles.buyerGridCard}>
            <Pressable
              onPress={() =>
                navigation.navigate('MainTabs', { screen: 'Library' } as never)
              }
              style={({ pressed }) => [styles.buyerGridItem, pressed && styles.rowPressed]}
            >
              <View style={[styles.buyerGridIcon, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="folder-open-outline" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.buyerGridLabel}>Koleksi</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                navigation.navigate('MainTabs', { screen: 'Cart' } as never)
              }
              style={({ pressed }) => [styles.buyerGridItem, pressed && styles.rowPressed]}
            >
              <View style={[styles.buyerGridIcon, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="cart-outline" size={20} color="#16A34A" />
                {cartCount > 0 ? (
                  <View style={styles.gridBadge}>
                    <Text style={styles.gridBadgeText}>{cartCount}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.buyerGridLabel}>Keranjang</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Wishlist')}
              style={({ pressed }) => [styles.buyerGridItem, pressed && styles.rowPressed]}
            >
              <View style={[styles.buyerGridIcon, { backgroundColor: '#FEF2F2' }]}>
                <Ionicons name="heart-outline" size={20} color="#EF4444" />
                {wishlistCount > 0 ? (
                  <View style={styles.gridBadge}>
                    <Text style={styles.gridBadgeText}>{wishlistCount}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.buyerGridLabel}>Favorit</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('OrderHistory')}
              style={({ pressed }) => [styles.buyerGridItem, pressed && styles.rowPressed]}
            >
              <View style={[styles.buyerGridIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="receipt-outline" size={20} color="#D97706" />
              </View>
              <Text style={styles.buyerGridLabel}>Pesanan</Text>
            </Pressable>
          </View>

          {/* Bagian Toko Saya */}
          <Text style={styles.sectionLabel}>Toko Saya</Text>
          {user.has_store ? (
            <View style={styles.storeCard}>
              <Pressable
                onPress={() => navigation.navigate('SellerDashboard')}
                style={({ pressed }) => [
                  styles.storeHeaderRow,
                  pressed && styles.rowPressed,
                ]}
              >
                <View style={styles.storeIconWrap}>
                  <Ionicons name="storefront" size={20} color="#FFFFFF" />
                </View>
                <View style={styles.menuTextWrap}>
                  <Text style={styles.menuTitle}>Dashboard Toko</Text>
                  <Text style={styles.menuSub}>
                    Kelola produk, saldo, analitik & Flash Sale
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={Colors.textSecondary}
                />
              </Pressable>

              <View style={styles.quickGrid}>
                <Pressable
                  onPress={() => navigation.navigate('UploadProduct')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View style={styles.quickIconBox}>
                    <Ionicons
                      name="cloud-upload-outline"
                      size={18}
                      color={Colors.primary}
                    />
                  </View>
                  <Text style={styles.quickLabel}>Upload</Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('Wallet')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View style={styles.quickIconBox}>
                    <Ionicons
                      name="wallet-outline"
                      size={18}
                      color={Colors.primary}
                    />
                  </View>
                  <Text style={styles.quickLabel}>Dompet</Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('PriorityPromo')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View style={styles.quickIconBox}>
                    <Ionicons
                      name="megaphone-outline"
                      size={18}
                      color={Colors.primary}
                    />
                  </View>
                  <Text style={styles.quickLabel}>Promosi</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => navigation.navigate('OpenStore')}
              style={({ pressed }) => [
                styles.openStoreBanner,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.storeIconWrap}>
                <Ionicons name="add-circle-outline" size={22} color="#FFFFFF" />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Buka Toko Gratis</Text>
                <Text style={styles.menuSub}>
                  Jual PDF, worksheet, .apk, script & prompter komisi 0%
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.primary}
              />
            </Pressable>
          )}

          {/* Layanan & Komunikasi */}
          <Text style={styles.sectionLabel}>Layanan & Komunikasi</Text>
          <View style={styles.menuCard}>
            <Pressable
              onPress={() => navigation.navigate('ChatList')}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="chatbubbles-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Pesan / Chat</Text>
                <Text style={styles.menuSub}>
                  Obrolan dengan penjual atau pembeli toko Anda
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => navigation.navigate('CsChat')}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="headset-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Chat CS Digimart</Text>
                <Text style={styles.menuSub}>
                  Bantuan langsung dari tim Super Admin
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => navigation.navigate('Affiliate')}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="gift-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Program Affiliate</Text>
                <Text style={styles.menuSub}>
                  Bagikan kode produk & dapatkan komisi otomatis
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>
          </View>

          {/* Pengaturan & Aplikasi */}
          <Text style={styles.sectionLabel}>Pengaturan & Aplikasi</Text>
          <View style={styles.menuCard}>
            <Pressable
              onPress={() => void handleCheckUpdate()}
              disabled={isCheckingUpdate}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                {isCheckingUpdate ? (
                  <ActivityIndicator size={16} color={Colors.primary} />
                ) : (
                  <Ionicons
                    name="cloud-download-outline"
                    size={19}
                    color={Colors.primary}
                  />
                )}
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Cek Pembaruan Aplikasi</Text>
                <Text style={styles.menuSub}>
                  Versi v{AppConfig.currentVersionName} (Build{' '}
                  {AppConfig.currentVersionCode})
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => navigation.navigate('PrivacyPolicy')}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Kebijakan Privasi</Text>
                <Text style={styles.menuSub}>
                  Lihat & bagikan tautan kebijakan privasi
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>
          </View>

          {/* Keluar */}
          <Pressable
            onPress={logout}
            style={({ pressed }) => [
              styles.logoutCard,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={[styles.menuIconBox, styles.logoutIconBox]}>
              <Ionicons name="log-out-outline" size={19} color={Colors.error} />
            </View>
            <View style={styles.menuTextWrap}>
              <Text style={[styles.menuTitle, styles.logoutText]}>
                Keluar dari Akun
              </Text>
              <Text style={styles.menuSub}>Akhiri sesi login Anda saat ini</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.textSecondary}
            />
          </Pressable>
        </View>
      </ScrollView>

      <AppUpdateModal
        version={availableUpdate}
        onDismiss={() => setAvailableUpdate(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  guestSafe: {
    flex: 1,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  guestWrap: {
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  guestIconBox: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    ...Typography.headingLarge,
    textAlign: 'center',
  },
  guestSub: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  guestBtnWrap: {
    width: '100%',
    marginTop: Spacing.sm,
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
    paddingVertical: Spacing.md,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  topBarTitle: {
    ...Typography.headingMedium,
    fontSize: 19,
  },
  commissionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  commissionText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  content: {
    flexGrow: 1,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
  },
  innerMax: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#1E3A8A',
    borderRadius: 20,
    padding: 18,
    ...Shadows.card,
  },
  heroAvatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.78)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  heroAvatarFallback: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroEmail: {
    fontSize: 12.5,
    color: '#BFDBFE',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  heroVerifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  heroVerifiedText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#BBF7D0',
  },
  heroRolePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  heroRoleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buyerGridCard: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 6,
    ...Shadows.soft,
  },
  buyerGridItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    borderRadius: 12,
  },
  buyerGridIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  buyerGridLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  gridBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  gridBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    ...Shadows.soft,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 2.5,
    borderColor: Colors.primary,
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  email: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.success,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: Spacing.xs,
    marginLeft: 4,
  },
  storeCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    overflow: 'hidden',
    ...Shadows.soft,
  },
  storeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  storeIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickGrid: {
    flexDirection: 'row',
    padding: Spacing.sm,
    gap: Spacing.sm,
    backgroundColor: '#F8FAFF',
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: 12,
    gap: 6,
  },
  quickIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  openStoreBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    padding: Spacing.lg,
  },
  menuCard: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.soft,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
  },
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    ...Shadows.soft,
  },
  rowPressed: {
    backgroundColor: Colors.surface,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutIconBox: {
    backgroundColor: Colors.errorSurface,
  },
  menuTextWrap: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    ...Typography.bodyMedium,
    fontSize: 14,
  },
  logoutText: {
    color: Colors.error,
  },
  menuSub: {
    ...Typography.caption,
    fontSize: 12,
  },
  countPill: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: Spacing.lg,
  },
});
