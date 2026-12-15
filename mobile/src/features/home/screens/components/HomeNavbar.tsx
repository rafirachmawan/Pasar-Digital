import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '../../../../core/theme';

interface HomeNavbarProps {
  onPressNotification: () => void;
}

export function HomeNavbar({ onPressNotification }: HomeNavbarProps) {
  return (
    <View style={styles.navbar}>
      <View style={styles.brandRow}>
        <Text style={styles.brandText} numberOfLines={1}>
          Digimart
        </Text>
        <View style={styles.brandDot} />
      </View>

      <Pressable
        onPress={onPressNotification}
        style={({ pressed }) => [styles.bellBtn, pressed && styles.pressed]}
        accessibilityLabel="Notifikasi"
      >
        <Ionicons
          name="notifications-outline"
          size={21}
          color={Colors.textPrimary}
        />
        <View style={styles.badgeDot} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
    paddingBottom: 2,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  brandText: {
    fontSize: 23,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  brandDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  pressed: {
    opacity: 0.72,
  },
});
