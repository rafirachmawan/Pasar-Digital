import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../hooks/useAuthStore';

export function ProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuthStore();

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 112 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerMaxWidth}>
          {/* Consistent Navbar */}
          <View style={styles.navbar}>
            <View style={styles.navLeft}>
              <View style={styles.navIcon}>
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={Colors.onPrimary}
                />
              </View>
              <View>
                <Text style={styles.pageTitle}>Akun Saya</Text>
                <Text style={styles.pageSubtitle}>Kelola profil & toko Anda</Text>
              </View>
            </View>
            <View style={styles.rolePill}>
              <Text style={styles.roleText}>
                {user.has_store ? 'Seller' : 'Buyer'}
              </Text>
            </View>
          </View>

          {/* Profile Hero Card */}
          <View style={styles.profileCard}>
            <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
            <View style={styles.profileInfo}>
              <Text style={styles.name} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {user.email}
              </Text>
              <Text style={styles.statusSub}>
                {user.has_store
                  ? 'Toko Aktif • Komisi 0%'
                  : 'Akun Pembeli Terverifikasi'}
              </Text>
            </View>
          </View>

          {/* Menu List Card */}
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
                  Akhiri sesi login Google Anda saat ini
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
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  navIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.button,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  pageSubtitle: {
    ...Typography.caption,
    fontSize: 12,
  },
  rolePill: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  roleText: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: Spacing.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...Typography.headingMedium,
    fontSize: 17,
  },
  email: {
    ...Typography.caption,
  },
  statusSub: {
    ...Typography.captionBold,
    color: Colors.primary,
    marginTop: 2,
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
