import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outlined' | 'glass';
  isLoading?: boolean;
  disabled?: boolean;
  iconName?: keyof typeof Ionicons.glyphMap;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  isLoading = false,
  disabled = false,
  iconName,
}: AppButtonProps) {
  const isOutlined = variant === 'outlined';
  const isGlass = variant === 'glass';
  const isDisabled = disabled || isLoading;
  const contentColor = isOutlined ? Colors.primary : Colors.onPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        isOutlined
          ? styles.outlined
          : isGlass
            ? styles.glass
            : styles.primary,
        pressed &&
          !isDisabled &&
          (isOutlined
            ? styles.outlinedPressed
            : isGlass
              ? styles.glassPressed
              : styles.primaryPressed),
        isDisabled && styles.disabled,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={contentColor} />
      ) : (
        <View style={styles.content}>
          {iconName ? (
            <Ionicons
              name={iconName}
              size={18}
              color={contentColor}
              style={styles.icon}
            />
          ) : null}
          <Text style={[styles.label, { color: contentColor }]} numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  primary: {
    backgroundColor: Colors.primary,
    ...Shadows.button,
  },
  primaryPressed: {
    backgroundColor: Colors.primaryDark,
  },
  outlined: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.soft,
  },
  outlinedPressed: {
    backgroundColor: Colors.surfaceSubtle,
  },
  glass: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  glassPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  disabled: {
    opacity: 0.6,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: Spacing.sm,
  },
  label: {
    ...Typography.bodyMedium,
    fontWeight: '600',
    fontSize: 15,
  },
});
