import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '../theme';

interface FormatBadgeProps {
  format: string;
  accent?: boolean;
}

export function FormatBadge({ format, accent = false }: FormatBadgeProps) {
  return (
    <View style={[styles.badge, accent && styles.badgeAccent]}>
      <Text style={[styles.text, accent && styles.textAccent]}>
        {format.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  badgeAccent: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  text: {
    ...Typography.captionBold,
    fontSize: 11,
    color: Colors.textPrimary,
  },
  textAccent: {
    color: Colors.primary,
  },
});
