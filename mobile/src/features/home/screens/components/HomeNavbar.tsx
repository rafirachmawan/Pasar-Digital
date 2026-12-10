import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '../../../../core/theme';
import { AuthUser } from '../../../auth/api/authTypes';

interface HomeNavbarProps {
  user: AuthUser | null;
  onPressStore: () => void;
  onPressLibrary: () => void;
  onPressProfile: () => void;
}

export function HomeNavbar({
  user,
  onPressStore,
  onPressLibrary,
  onPressProfile,
}: HomeNavbarProps) {
  return (
    <View style={styles.navbar}>
      {/* Left: Menu / Store shortcut */}
      <Pressable
        onPress={onPressStore}
        style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        accessibilityLabel="Menu Toko"
      >
        <Ionicons name="menu-outline" size={24} color={Colors.textPrimary} />
      </Pressable>

      {/* Center: Brand Logo + Tagline (sesuai referensi TECHHUB) */}
      <View style={styles.brandCenter}>
        <View style={styles.brandTitleRow}>
          <Ionicons name="flash" size={18} color={Colors.primary} />
          <Text style={styles.brandName} numberOfLines={1}>
            PASAR DIGITAL
          </Text>
        </View>
        <Text style={styles.brandTagline} numberOfLines={1}>
          CREATIVE. CONNECTED.
        </Text>
      </View>

      {/* Right: Store/Notif + Collection/Profile icons with blue badge */}
      <View style={styles.rightActions}>
        <Pressable
          onPress={onPressStore}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityLabel="Dashboard Toko"
        >
          <Ionicons
            name={user?.has_store ? 'storefront-outline' : 'notifications-outline'}
            size={21}
            color={Colors.textPrimary}
          />
          <View style={styles.badgeDot} />
        </Pressable>

        <Pressable
          onPress={onPressLibrary}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityLabel="Koleksi Saya"
        >
          <Ionicons
            name="bag-handle-outline"
            size={21}
            color={Colors.textPrimary}
          />
          <View style={styles.badgeCount}>
            <Text style={styles.badgeCountText}>•</Text>
          </View>
        </Pressable>

        <Pressable
          onPress={onPressProfile}
          style={({ pressed }) => [styles.avatarMini, pressed && styles.pressed]}
          accessibilityLabel="Profil"
        >
          <Text style={styles.avatarInitial}>
            {(user?.name ?? 'P').charAt(0).toUpperCase()}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xs,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: 0.4,
  },
  brandTagline: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 1.1,
    marginTop: 1,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  badgeDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  badgeCount: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 14,
    height: 14,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  badgeCountText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  avatarMini: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  avatarInitial: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
});
