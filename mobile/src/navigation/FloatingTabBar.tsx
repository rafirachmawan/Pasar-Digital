import React, { useEffect, useRef } from 'react';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing } from '../core/theme';
import { useAuthStore } from '../features/auth/hooks/useAuthStore';
import { useCartStore } from '../features/cart/hooks/useCartStore';

interface AnimatedTabButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active: boolean;
  badgeCount?: number;
  onPress: () => void;
}

function AnimatedTabButton({
  icon,
  label,
  active,
  badgeCount = 0,
  onPress,
}: AnimatedTabButtonProps) {
  const pressScale = useRef(new Animated.Value(1)).current;
  const activeAnim = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(activeAnim, {
      toValue: active ? 1 : 0,
      useNativeDriver: true,
      friction: 7,
      tension: 90,
    }).start();
  }, [active, activeAnim]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.88,
      useNativeDriver: true,
      friction: 6,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 5,
    }).start();
  };

  const translateY = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });

  const iconScale = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.sideTab}
      accessibilityLabel={label}
    >
      <Animated.View
        style={[
          styles.sideTabInner,
          {
            transform: [
              { scale: Animated.multiply(pressScale, iconScale) },
              { translateY },
            ],
          },
        ]}
      >
        <View style={styles.iconWrap}>
          <Ionicons
            name={icon}
            size={21}
            color={active ? Colors.primary : Colors.textSecondary}
          />
          {badgeCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {badgeCount > 9 ? '9+' : badgeCount}
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          style={[styles.tabLabel, active && styles.tabLabelActive]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Animated.View>
      <Animated.View
        style={[
          styles.activePill,
          {
            opacity: activeAnim,
            transform: [{ scaleX: activeAnim }],
          },
        ]}
      />
    </Pressable>
  );
}

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const cartCount = useCartStore((s) => s.items.length);
  const activeRoute = state.routes[state.index]?.name;

  const fabScale = useRef(new Animated.Value(1)).current;
  const fabActiveAnim = useRef(
    new Animated.Value(activeRoute === 'Library' ? 1 : 0)
  ).current;

  useEffect(() => {
    Animated.spring(fabActiveAnim, {
      toValue: activeRoute === 'Library' ? 1 : 0,
      useNativeDriver: true,
      friction: 6,
      tension: 85,
    }).start();
  }, [activeRoute, fabActiveAnim]);

  const handleFabPressIn = () => {
    Animated.spring(fabScale, {
      toValue: 0.9,
      useNativeDriver: true,
      friction: 6,
    }).start();
  };

  const handleFabPressOut = () => {
    Animated.spring(fabScale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 5,
    }).start();
  };

  const fabRestScale = fabActiveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { bottom: Math.max(insets.bottom, 10) + 4 },
      ]}
    >
      <View style={styles.bar}>
        <AnimatedTabButton
          icon={activeRoute === 'Home' ? 'home' : 'home-outline'}
          label="Beranda"
          active={activeRoute === 'Home'}
          onPress={() => navigation.navigate('Home')}
        />

        <AnimatedTabButton
          icon="search-outline"
          label="Cari"
          active={false}
          onPress={() => {
            useAuthStore.getState().triggerSearchFocus();
            navigation.navigate('Home');
          }}
        />

        {/* Center Raised Blue FAB: Koleksi Saya */}
        <View style={styles.centerSlot}>
          <Pressable
            onPress={() => navigation.navigate('Library')}
            onPressIn={handleFabPressIn}
            onPressOut={handleFabPressOut}
            accessibilityLabel="Koleksi Saya"
          >
            <Animated.View
              style={[
                styles.centerFab,
                activeRoute === 'Library' && styles.centerFabActive,
                {
                  transform: [{ scale: Animated.multiply(fabScale, fabRestScale) }],
                },
              ]}
            >
              <Ionicons
                name={
                  activeRoute === 'Library'
                    ? 'folder-open'
                    : 'folder-open-outline'
                }
                size={24}
                color="#FFFFFF"
              />
            </Animated.View>
          </Pressable>
        </View>

        <AnimatedTabButton
          icon={activeRoute === 'Cart' ? 'cart' : 'cart-outline'}
          label="Keranjang"
          active={activeRoute === 'Cart'}
          badgeCount={cartCount}
          onPress={() => navigation.navigate('Cart')}
        />

        <AnimatedTabButton
          icon={activeRoute === 'Profile' ? 'person' : 'person-outline'}
          label="Profil"
          active={activeRoute === 'Profile'}
          onPress={() => navigation.navigate('Profile')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    maxWidth: 440,
    height: 66,
    backgroundColor: Colors.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.sm,
    ...Shadows.card,
  },
  sideTab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideTabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -9,
    minWidth: 16,
    height: 16,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  tabLabelActive: {
    fontWeight: '700',
    color: Colors.primary,
  },
  activePill: {
    position: 'absolute',
    bottom: 6,
    width: 18,
    height: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  centerSlot: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerFab: {
    marginTop: -34,
    width: 58,
    height: 58,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    borderWidth: 4,
    borderColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.button,
  },
  centerFabActive: {
    backgroundColor: Colors.primaryDark,
  },
});
