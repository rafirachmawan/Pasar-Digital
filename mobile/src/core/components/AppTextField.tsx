import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme';

interface AppTextFieldProps extends TextInputProps {
  label?: string;
  errorText?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  themeMode?: 'light' | 'dark';
}

export function AppTextField({
  label,
  errorText,
  leftIcon,
  rightIcon,
  onRightIconPress,
  themeMode = 'light',
  style,
  ...rest
}: AppTextFieldProps) {
  const [focused, setFocused] = useState(false);
  const isDark = themeMode === 'dark';

  return (
    <View style={styles.container}>
      {label ? (
        <Text style={[styles.label, isDark && styles.labelDark]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.inputPill,
          isDark && styles.inputPillDark,
          focused && styles.inputFocused,
          errorText ? styles.inputError : null,
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={18}
            color={
              focused
                ? Colors.primary
                : isDark
                  ? '#94A3B8'
                  : Colors.textSecondary
            }
            style={styles.leftIcon}
          />
        ) : null}
        <TextInput
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          placeholderTextColor={isDark ? '#94A3B8' : Colors.textSecondary}
          style={[styles.input, isDark && styles.inputDark, style]}
        />
        {rightIcon ? (
          <Pressable
            onPress={onRightIconPress}
            hitSlop={8}
            style={styles.rightIcon}
          >
            <Ionicons
              name={rightIcon}
              size={18}
              color={isDark ? '#94A3B8' : Colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  label: {
    ...Typography.bodyMedium,
    marginLeft: Spacing.sm,
  },
  labelDark: {
    color: '#E2E8F0',
  },
  inputPill: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: Spacing.lg,
    ...Shadows.soft,
  },
  inputPillDark: {
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    borderColor: 'rgba(148, 163, 184, 0.35)',
  },
  inputFocused: {
    borderColor: Colors.primary,
    borderWidth: 1.2,
  },
  inputError: {
    borderColor: Colors.error,
  },
  leftIcon: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    height: '100%',
    ...Typography.body,
  },
  inputDark: {
    color: '#FFFFFF',
  },
  rightIcon: {
    marginLeft: Spacing.sm,
  },
  error: {
    ...Typography.caption,
    color: Colors.error,
    marginLeft: Spacing.sm,
  },
});
