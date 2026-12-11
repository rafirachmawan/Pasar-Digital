import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../hooks/useAuthStore';

export function ProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuthStore();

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
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 112 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Curved Dark Navy-Blue Profile Header (sesuai referensi Shopify Layar 5) */}
        <View style={styles.heroHeader}>
          <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
          <Text style={styles.name} numberOfLines={1}>
            {user.name}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {user.email}
          </Text>
          <View style={styles.rolePill}>
            <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
            <Text style={styles.roleText}>
              {user.has_store ? 'Seller & Buyer • Komisi 0%' : 'Member Pembeli'}
            </Text>
          </View>
        </View>

        <View style={styles.bodyWrap}>
          <View style={styles.menuCard}>
            <Pressable
              onPress={() =>
                navigation.navigate(
                  user.has_store ? 'SellerDashboard' : 'OpenStore'
                )
              }
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons
                  name={
                    user.has_store
                      ? 'storefront-outline'
                      : 'add-circle-outline'
                  }
                  size={20}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>
                  {user.has_store ? 'Dashboard Toko' : 'Buka Toko Sekarang'}
                </Text>
                <Text style={styles.menuSub}>
                  {user.has_store
                    ? 'Kelola produk, saldo & promosi prioritas'
                    : 'Mulai jual PDF, .apk, script, atau prompter'}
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
              onPress={() =>
                navigation.navigate('MainTabs', { screen: 'Library' } as never)
              }
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="folder-open-outline"
                  size={20}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Koleksi Saya</Text>
                <Text style={styles.menuSub}>
                  Unduh & akses produk digital yang sudah dibeli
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
              onPress={() => navigation.navigate('OrderHistory')}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.menuIconBox}>
                <Ionicons
                  name="receipt-outline"
                  size={20}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Riwayat Pesanan</Text>
                <Text style={styles.menuSub}>
                  Pantau status pembayaran QRIS & Virtual Account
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
              onPress={logout}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={[styles.menuIconBox, styles.logoutIconBox]}>
                <Ionicons
                  name="log-out-outline"
                  size={20}
                  color={Colors.error}
                />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={[styles.menuTitle, styles.logoutText]}>
                  Keluar dari Akun
                </Text>
                <Text style={styles.menuSub}>
                  Akhiri sesi login Anda saat ini
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
    backgroundColor: '#0F172A',
  },
  content: {
    flexGrow: 1,
    backgroundColor: Colors.background,
  },
  heroHeader: {
    backgroundColor: '#0F172A',
    alignItems: 'center',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: 4,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 3,
    borderColor: Colors.primary,
    marginBottom: Spacing.sm,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  email: {
    fontSize: 13,
    color: '#94A3B8',
  },
  rolePill: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bodyWrap: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    padding: Spacing.lg,
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
    ...Shadows.soft,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  rowPressed: {
    backgroundColor: Colors.background,
  },
  menuIconBox: {
    width: 40,
    height: 40,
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
  },
  logoutText: {
    color: Colors.error,
  },
  menuSub: {
    ...Typography.caption,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: Spacing.lg,
  },
});
