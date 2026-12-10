import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography } from '../theme';
import { AppButton } from './AppButton';

export function AppLoadingView({ message = 'Memuat data...' }: { message?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={styles.subtitle}>{message}</Text>
    </View>
  );
}

interface AppEmptyViewProps {
  iconName: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}

export function AppEmptyView({ iconName, title, subtitle }: AppEmptyViewProps) {
  return (
    <View style={styles.center}>
      <Ionicons name={iconName} size={44} color={Colors.textSecondary} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

interface AppErrorViewProps {
  message: string;
  onRetry: () => void;
}

export function AppErrorView({ message, onRetry }: AppErrorViewProps) {
  return (
    <View style={styles.center}>
      <Ionicons name="alert-circle-outline" size={44} color={Colors.error} />
      <Text style={styles.title}>Terjadi Kesalahan</Text>
      <Text style={styles.subtitle}>{message}</Text>
      <View style={styles.retryWrap}>
        <AppButton label="Coba Lagi" variant="outlined" onPress={onRetry} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  title: {
    ...Typography.headingMedium,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  subtitle: {
    ...Typography.caption,
    textAlign: 'center',
  },
  retryWrap: {
    marginTop: Spacing.md,
    minWidth: 160,
  },
});
