import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme';
import { formatRupiah } from '../utils/formatters';
import { FormatBadge } from './FormatBadge';

interface ProductCardProps {
  title: string;
  storeName: string;
  price: number;
  originalPrice?: number | null;
  fileFormat: string;
  imageUrl?: string;
  soldCount?: number;
  ratingAvg?: number | null;
  inCart?: boolean;
  onPressAdd?: () => void;
  onPress: () => void;
}

export function ProductCard({
  title,
  storeName,
  price,
  originalPrice = null,
  fileFormat,
  imageUrl,
  soldCount = 0,
  ratingAvg = null,
  inCart = false,
  onPressAdd,
  onPress,
}: ProductCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.previewWrap}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.preview} resizeMode="cover" />
        ) : (
          <Ionicons
            name="document-text-outline"
            size={32}
            color={Colors.textSecondary}
          />
        )}
        <View style={styles.badgeOverlay}>
          <FormatBadge format={fileFormat} />
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.store} numberOfLines={1}>
          {storeName}
        </Text>

        {ratingAvg || soldCount > 0 ? (
          <View style={styles.statsRow}>
            {ratingAvg ? (
              <View style={styles.ratingWrap}>
                <Ionicons name="star" size={11} color="#F59E0B" />
                <Text style={styles.statsText}>{ratingAvg}</Text>
              </View>
            ) : null}
            {soldCount > 0 ? (
              <Text style={styles.statsText}>
                {ratingAvg ? '• ' : ''}Terjual {soldCount}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.priceStack}>
            {originalPrice && originalPrice > price ? (
              <View style={styles.strikeRow}>
                <Text style={styles.strikePrice} numberOfLines={1}>
                  {formatRupiah(originalPrice)}
                </Text>
                <View style={styles.discountBadge}>
                  <Text style={styles.discountBadgeText}>
                    -{Math.round(((originalPrice - price) / originalPrice) * 100)}%
                  </Text>
                </View>
              </View>
            ) : null}
            <Text style={styles.price} numberOfLines={1}>
              {formatRupiah(price)}
            </Text>
          </View>
          <Pressable
            onPress={(e) => {
              if (onPressAdd) {
                e.stopPropagation();
                onPressAdd();
                return;
              }
              onPress();
            }}
            hitSlop={6}
            style={[styles.addCircle, inCart && styles.addCircleInCart]}
          >
            <Ionicons
              name={inCart ? 'checkmark' : 'add'}
              size={18}
              color="#FFFFFF"
            />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...Shadows.soft,
  },
  cardPressed: {
    opacity: 0.92,
  },
  previewWrap: {
    aspectRatio: 16 / 10,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    margin: Spacing.sm,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  badgeOverlay: {
    position: 'absolute',
    left: Spacing.xs,
    top: Spacing.xs,
  },
  body: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    paddingTop: 2,
    gap: 3,
  },
  title: {
    ...Typography.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    minHeight: 36,
  },
  store: {
    ...Typography.caption,
    fontSize: 11,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  ratingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  statsText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  footerRow: {
    marginTop: 'auto',
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  price: {
    ...Typography.headingMedium,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  priceStack: {
    flex: 1,
    gap: 1,
  },
  strikeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  strikePrice: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: Colors.errorSurface,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  discountBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.error,
  },
  addCircle: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.button,
  },
  addCircleInCart: {
    backgroundColor: Colors.success,
  },
});
