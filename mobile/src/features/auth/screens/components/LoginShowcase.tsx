import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '../../../../core/theme';

interface ShowcaseTile {
  icon: keyof typeof Ionicons.glyphMap;
  format: string;
  title: string;
  price: string;
  tintBg: string;
  tintColor: string;
}

const SHOWCASE_TILES: ShowcaseTile[] = [
  {
    icon: 'document-text-outline',
    format: 'PDF',
    title: 'Worksheet Anak',
    price: 'Rp35.000',
    tintBg: '#EFF6FF',
    tintColor: '#2563EB',
  },
  {
    icon: 'phone-portrait-outline',
    format: 'APK',
    title: 'Kasir UMKM v2',
    price: 'Rp75.000',
    tintBg: '#ECFDF5',
    tintColor: '#059669',
  },
  {
    icon: 'code-slash-outline',
    format: 'SCRIPT',
    title: 'Auto Rekap PDF',
    price: 'Rp60.000',
    tintBg: '#F1F5F9',
    tintColor: '#0F172A',
  },
  {
    icon: 'sparkles-outline',
    format: 'PROMPT',
    title: '150+ Copywriting',
    price: 'Rp29.000',
    tintBg: '#FEF3C7',
    tintColor: '#D97706',
  },
];

export function LoginShowcase() {
  return (
    <View style={styles.wrapper}>
      <View style={styles.grid}>
        {SHOWCASE_TILES.map((tile) => (
          <View key={tile.format} style={styles.tile}>
            <View style={styles.tileTop}>
              <View style={[styles.iconBox, { backgroundColor: tile.tintBg }]}>
                <Ionicons name={tile.icon} size={18} color={tile.tintColor} />
              </View>
              <Text style={styles.formatText}>{tile.format}</Text>
            </View>
            <Text style={styles.tileTitle} numberOfLines={1}>
              {tile.title}
            </Text>
            <Text style={styles.tilePrice}>{tile.price}</Text>
          </View>
        ))}
      </View>

      <View style={styles.benefitStrip}>
        <View style={styles.benefitItem}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
          <Text style={styles.benefitText}>Akses Permanen</Text>
        </View>
        <View style={styles.dot} />
        <View style={styles.benefitItem}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
          <Text style={styles.benefitText}>QRIS & VA</Text>
        </View>
        <View style={styles.dot} />
        <View style={styles.benefitItem}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
          <Text style={styles.benefitText}>Komisi 0%</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    width: '48.5%',
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 4,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatText: {
    ...Typography.captionBold,
    fontSize: 10,
    color: Colors.textSecondary,
    letterSpacing: 0.4,
  },
  tileTitle: {
    ...Typography.bodyMedium,
    fontSize: 13,
  },
  tilePrice: {
    ...Typography.captionBold,
    color: Colors.primary,
  },
  benefitStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  benefitText: {
    ...Typography.captionBold,
    color: Colors.textPrimary,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.textSecondary,
  },
});
