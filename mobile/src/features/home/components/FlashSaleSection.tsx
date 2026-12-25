import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { apiGet } from '../../../core/network/apiClient';
import { Colors, Radius, Shadows } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';

export interface ActiveFlashSale {
  id: string;
  product_id: string;
  product_title: string;
  preview_urls: string[];
  original_price: number;
  flash_price: number;
  quota: number;
  sold_count: number;
  end_at: string;
  store_name: string;
}

function formatCountdown(msLeft: number): { hh: string; mm: string; ss: string } {
  const totalSec = Math.max(0, Math.floor(msLeft / 1000));
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return { hh, mm, ss };
}

interface Props {
  onPressProduct: (productId: string) => void;
}

export function FlashSaleSection({ onPressProduct }: Props) {
  const [items, setItems] = useState<ActiveFlashSale[]>([]);
  const [nowMs, setNowMs] = useState(Date.now());

  useFocusEffect(
    useCallback(() => {
      apiGet<ActiveFlashSale[]>('/flash-sales/active')
        .then((res) => setItems(Array.isArray(res) ? res : []))
        .catch(() => {});
    }, [])
  );

  useEffect(() => {
    if (items.length === 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [items.length]);

  const activeItems = items.filter(
    (it) => new Date(it.end_at).getTime() > nowMs && it.sold_count < it.quota
  );

  if (activeItems.length === 0) return null;

  const soonestEnd = Math.min(
    ...activeItems.map((i) => new Date(i.end_at).getTime())
  );
  const { hh, mm, ss } = formatCountdown(soonestEnd - nowMs);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="flash" size={18} color="#EA580C" />
          <Text style={styles.title}>FLASH SALE</Text>
          <View style={styles.timerWrap}>
            <Text style={styles.timerBox}>{hh}</Text>
            <Text style={styles.timerColon}>:</Text>
            <Text style={styles.timerBox}>{mm}</Text>
            <Text style={styles.timerColon}>:</Text>
            <Text style={styles.timerBox}>{ss}</Text>
          </View>
        </View>
        <Text style={styles.sub}>Promo Terbatas</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollRow}
      >
        {activeItems.map((item) => {
          const discPct = Math.round(
            ((item.original_price - item.flash_price) / item.original_price) * 100
          );
          const progressPct = Math.min(
            100,
            Math.max(12, Math.round((item.sold_count / Math.max(item.quota, 1)) * 100))
          );
          return (
            <Pressable
              key={item.id}
              onPress={() => onPressProduct(item.product_id)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.88 }]}
            >
              <View style={styles.imgWrap}>
                {item.preview_urls?.[0] ? (
                  <Image
                    source={{ uri: item.preview_urls[0] }}
                    style={styles.img}
                    resizeMode="cover"
                  />
                ) : null}
                <View style={styles.discBadge}>
                  <Text style={styles.discText}>-{discPct}%</Text>
                </View>
              </View>
              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.product_title}
                </Text>
                <Text style={styles.price}>{formatRupiah(item.flash_price)}</Text>
                <Text style={styles.strike}>
                  {formatRupiah(item.original_price)}
                </Text>
                <View style={styles.stockTrack}>
                  <View
                    style={[styles.stockFill, { width: `${progressPct}%` }]}
                  />
                  <Text style={styles.stockText}>
                    Terjual {item.sold_count}/{item.quota}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFF7ED',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingVertical: 12,
    gap: 10,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 14,
    fontWeight: '900',
    color: '#EA580C',
    letterSpacing: 0.5,
  },
  timerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 4,
    gap: 2,
  },
  timerBox: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  timerColon: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  sub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C2410C',
  },
  scrollRow: {
    paddingHorizontal: 14,
    gap: 10,
  },
  card: {
    width: 142,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    ...Shadows.soft,
  },
  imgWrap: {
    width: '100%',
    height: 100,
    backgroundColor: '#F1F5F9',
    position: 'relative',
  },
  img: {
    width: '100%',
    height: '100%',
  },
  discBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#DC2626',
    borderRadius: Radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  discText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  info: {
    padding: 8,
    gap: 2,
  },
  name: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  price: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#DC2626',
  },
  strike: {
    fontSize: 10.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  stockTrack: {
    marginTop: 4,
    height: 15,
    borderRadius: Radius.pill,
    backgroundColor: '#FED7AA',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  stockFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#EA580C',
  },
  stockText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowRadius: 2,
  },
});
