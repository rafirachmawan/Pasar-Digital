import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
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
      <Pressable
        onPress={onPressStore}
        style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        accessibilityLabel="Menu Toko"
      >
        <Ionicons name="menu-outline" size={24} color="#FFFFFF" />
      </Pressable>

      <View style={styles.brandCenter}>
        <View style={styles.brandTitleRow}>
          <Image
            source={require('../../../../../assets/logo.jpeg')}
            style={styles.brandLogo}
            resizeMode="cover"
          />
          <Text style={styles.brandName} numberOfLines={1}>
            DIGIMART
          </Text>
        </View>
        <Text style={styles.brandTagline} numberOfLines={1}>
          CREATIVE. CONNECTED.
        </Text>
      </View>

      <View style={styles.rightActions}>
        <Pressable
          onPress={onPressStore}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityLabel="Toko"
        >
          <Ionicons
            name={user?.has_store ? 'storefront-outline' : 'notifications-outline'}
            size={20}
            color="#FFFFFF"
          />
          <View style={styles.badgeDot} />
        </Pressable>

        <Pressable
          onPress={onPressLibrary}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          accessibilityLabel="Koleksi Saya"
        >
          <Ionicons name="bag-handle-outline" size={20} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={onPressProfile}
          style={({ pressed }) => [styles.avatarMini, pressed && styles.pressed]}
          accessibilityLabel="Profil"
        >
          <Text style={styles.avatarInitial}>
            {user ? user.name.charAt(0).toUpperCase() : '?'}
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
    gap: 6,
  },
  brandLogo: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  brandTagline: {
    fontSize: 9,
    fontWeight: '700',
    color: '#93C5FD',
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
    borderColor: '#0F172A',
  },
  avatarMini: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  avatarInitial: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.75,
  },
});
