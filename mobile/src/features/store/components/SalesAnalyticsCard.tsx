import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiGet } from '../../../core/network/apiClient';
import { Colors, Radius, Shadows, Spacing } from '../../../core/theme';
import { formatRupiah } from '../../../core/utils/formatters';

interface DailyPoint {
  date: string;
  revenue: number;
  orders: number;
}

interface AnalyticsRes {
  days: number;
  total_revenue: number;
  total_orders: number;
  daily: DailyPoint[];
  top_products: Array<{
    id: string;
    title: string;
    sold_count: number;
    revenue: number;
  }>;
}

function formatShortDay(isoDate: string): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const m = Number(isoDate.slice(5, 7)) - 1;
  const d = Number(isoDate.slice(8, 10));
  return `${d} ${months[m] || ''}`.trim();
}

export function SalesAnalyticsCard() {
  const [days, setDays] = useState<7 | 30>(7);
  const [data, setData] = useState<AnalyticsRes | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (targetDays: 7 | 30) => {
    setLoading(true);
    try {
      const res = await apiGet<AnalyticsRes>('/stores/me/analytics', {
        days: targetDays,
      });
      setData(res);
    } catch {
      // silent fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(days);
  }, [days, load]);

  const maxRev = Math.max(1, ...(data?.daily.map((d) => d.revenue) ?? [1]));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="bar-chart" size={16} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.title}>Analitik Penjualan</Text>
            <Text style={styles.subtitle}>
              {data
                ? `${data.total_orders} terjual • ${formatRupiah(data.total_revenue)}`
                : 'Memuat statistik...'}
            </Text>
          </View>
        </View>
        <View style={styles.switchWrap}>
          {([7, 30] as const).map((d) => {
            const active = days === d;
            return (
              <Pressable
                key={d}
                onPress={() => setDays(d)}
                style={[styles.switchBtn, active && styles.switchBtnActive]}
              >
                <Text
                  style={[styles.switchText, active && styles.switchTextActive]}
                >
                  {d}H
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading && !data ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      ) : data ? (
        <>
          <View style={styles.chartWrap}>
            <View style={styles.chartRow}>
              {data.daily.map((pt) => {
                const pct =
                  pt.revenue > 0
                    ? Math.max(12, Math.round((pt.revenue / maxRev) * 100))
                    : 6;
                return (
                  <View key={pt.date} style={styles.barCol}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${pct}%`,
                          backgroundColor:
                            pt.revenue > 0 ? Colors.primary : '#E2E8F0',
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>

            <View style={styles.xAxisRow}>
              {days === 7 ? (
                data.daily.map((pt) => (
                  <Text key={`lbl-${pt.date}`} style={styles.xAxisLabel} numberOfLines={1}>
                    {pt.date.slice(8, 10)}
                  </Text>
                ))
              ) : (
                <>
                  <Text style={styles.xAxisEdge} numberOfLines={1}>
                    {formatShortDay(data.daily[0]?.date || '')}
                  </Text>
                  <Text style={styles.xAxisEdge} numberOfLines={1}>
                    {formatShortDay(data.daily[Math.floor(data.daily.length / 2)]?.date || '')}
                  </Text>
                  <Text style={styles.xAxisEdge} numberOfLines={1}>
                    {formatShortDay(data.daily[data.daily.length - 1]?.date || '')}
                  </Text>
                </>
              )}
            </View>
          </View>

          {data.top_products.length > 0 ? (
            <View style={styles.topWrap}>
              <View style={styles.topHeader}>
                <Ionicons name="trophy-outline" size={13} color="#D97706" />
                <Text style={styles.topTitle}>Produk Terlaris ({days} Hari)</Text>
              </View>
              {data.top_products.slice(0, 3).map((tp, i) => {
                const rankBg =
                  i === 0 ? '#FEF3C7' : i === 1 ? '#EFF6FF' : '#F1F5F9';
                const rankColor =
                  i === 0 ? '#B45309' : i === 1 ? Colors.primaryDark : '#475569';
                return (
                  <View key={tp.id} style={styles.topRow}>
                    <View style={[styles.rankBadge, { backgroundColor: rankBg }]}>
                      <Text style={[styles.rankText, { color: rankColor }]}>
                        {i + 1}
                      </Text>
                    </View>
                    <View style={styles.topInfo}>
                      <Text style={styles.topName} numberOfLines={1}>
                        {tp.title}
                      </Text>
                      <Text style={styles.topRevenue}>
                        {formatRupiah(tp.revenue)}
                      </Text>
                    </View>
                    <View style={styles.soldPill}>
                      <Text style={styles.soldPillText}>{tp.sold_count} terjual</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: Spacing.md,
    gap: 12,
    ...Shadows.soft,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  switchWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  switchBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  switchBtnActive: {
    backgroundColor: Colors.primary,
  },
  switchText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  switchTextActive: {
    color: '#FFFFFF',
  },
  loadingWrap: {
    height: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartWrap: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 6,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 68,
    gap: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 2,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '76%',
    maxWidth: 20,
    borderRadius: 4,
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  xAxisLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  xAxisEdge: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  topWrap: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    gap: 7,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 1,
  },
  topTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 7,
    paddingHorizontal: 9,
    borderRadius: 11,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  topInfo: {
    flex: 1,
    gap: 1,
  },
  topName: {
    fontSize: 12.5,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  topRevenue: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  soldPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: '#DCFCE7',
  },
  soldPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#15803D',
  },
});
