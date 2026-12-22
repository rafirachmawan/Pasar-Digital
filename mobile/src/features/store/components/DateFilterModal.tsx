import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing } from '../../../core/theme';

export type DatePreset = 'ALL' | 'TODAY' | '7D' | '30D' | 'MONTH' | 'CUSTOM';

export interface DateFilterValue {
  preset: DatePreset;
  startDate: Date | null;
  endDate: Date | null;
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatShort(d: Date | null): string {
  if (!d) return '—';
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function getDateFilterLabel(value: DateFilterValue): string {
  switch (value.preset) {
    case 'TODAY':
      return 'Hari Ini';
    case '7D':
      return '7 Hari';
    case '30D':
      return '30 Hari';
    case 'MONTH':
      return 'Bulan Ini';
    case 'CUSTOM':
      if (value.startDate && value.endDate) {
        if (isSameDay(value.startDate, value.endDate)) {
          return formatShort(value.startDate);
        }
        return `${value.startDate.getDate()} ${SHORT_MONTHS[value.startDate.getMonth()]} – ${value.endDate.getDate()} ${SHORT_MONTHS[value.endDate.getMonth()]}`;
      }
      if (value.startDate) return formatShort(value.startDate);
      return 'Tanggal';
    default:
      return 'Tanggal';
  }
}

export function matchesDateFilter(
  dateIso: string | null | undefined,
  filter: DateFilterValue
): boolean {
  if (filter.preset === 'ALL' || (!filter.startDate && !filter.endDate)) {
    return true;
  }
  if (!dateIso) return false;
  const target = new Date(dateIso);
  if (Number.isNaN(target.getTime())) return false;
  const t = target.getTime();
  if (filter.startDate && t < startOfDay(filter.startDate).getTime()) {
    return false;
  }
  if (filter.endDate && t > endOfDay(filter.endDate).getTime()) {
    return false;
  }
  return true;
}

function buildPresetRange(preset: DatePreset): { start: Date | null; end: Date | null } {
  const now = new Date();
  const today = startOfDay(now);
  switch (preset) {
    case 'TODAY':
      return { start: today, end: endOfDay(today) };
    case '7D': {
      const s = new Date(today);
      s.setDate(s.getDate() - 6);
      return { start: s, end: endOfDay(today) };
    }
    case '30D': {
      const s = new Date(today);
      s.setDate(s.getDate() - 29);
      return { start: s, end: endOfDay(today) };
    }
    case 'MONTH': {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: s, end: endOfDay(today) };
    }
    default:
      return { start: null, end: null };
  }
}

interface Props {
  visible: boolean;
  value: DateFilterValue;
  onClose: () => void;
  onApply: (next: DateFilterValue) => void;
}

export function DateFilterModal({ visible, value, onClose, onApply }: Props) {
  const [preset, setPreset] = useState<DatePreset>(value.preset);
  const [startDate, setStartDate] = useState<Date | null>(value.startDate);
  const [endDate, setEndDate] = useState<Date | null>(value.endDate);
  const [viewYear, setViewYear] = useState<number>(new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(new Date().getMonth());

  useEffect(() => {
    if (visible) {
      setPreset(value.preset);
      setStartDate(value.startDate);
      setEndDate(value.endDate);
      const anchor = value.startDate || new Date();
      setViewYear(anchor.getFullYear());
      setViewMonth(anchor.getMonth());
    }
  }, [visible, value]);

  const today = useMemo(() => startOfDay(new Date()), []);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday = 0, Sunday = 6
    const startWeekday = (firstOfMonth.getDay() + 6) % 7;
    const cells: Array<Date | null> = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(new Date(viewYear, viewMonth, d));
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleSelectPreset = (nextPreset: DatePreset) => {
    setPreset(nextPreset);
    const { start, end } = buildPresetRange(nextPreset);
    setStartDate(start);
    setEndDate(end);
    if (start) {
      setViewYear(start.getFullYear());
      setViewMonth(start.getMonth());
    }
  };

  const handleDayPress = (day: Date) => {
    setPreset('CUSTOM');
    if (!startDate || (startDate && endDate)) {
      setStartDate(startOfDay(day));
      setEndDate(null);
      return;
    }
    const clicked = startOfDay(day);
    if (clicked.getTime() < startOfDay(startDate).getTime()) {
      setEndDate(endOfDay(startDate));
      setStartDate(clicked);
    } else {
      setEndDate(endOfDay(clicked));
    }
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleApply = () => {
    if (preset === 'CUSTOM' && startDate && !endDate) {
      onApply({ preset: 'CUSTOM', startDate, endDate: endOfDay(startDate) });
    } else {
      onApply({ preset, startDate, endDate });
    }
    onClose();
  };

  const handleReset = () => {
    setPreset('ALL');
    setStartDate(null);
    setEndDate(null);
  };

  const presets: Array<{ id: DatePreset; label: string }> = [
    { id: 'ALL', label: 'Semua' },
    { id: 'TODAY', label: 'Hari Ini' },
    { id: '7D', label: '7 Hari' },
    { id: '30D', label: '30 Hari' },
    { id: 'MONTH', label: 'Bulan Ini' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIcon}>
                <Ionicons name="calendar" size={18} color={Colors.primary} />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.title}>Filter Tanggal</Text>
                <Text style={styles.subtitle}>
                  Pilih periode atau rentang tanggal transaksi
                </Text>
              </View>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          {/* Quick Presets */}
          <View style={styles.presetRow}>
            {presets.map((p) => {
              const active = preset === p.id;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => handleSelectPreset(p.id)}
                  style={[styles.presetChip, active && styles.presetChipActive]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      active && styles.presetTextActive,
                    ]}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Month Switcher & Calendar */}
          <View style={styles.calendarBox}>
            <View style={styles.monthBar}>
              <Pressable onPress={goPrevMonth} style={styles.monthArrow} hitSlop={6}>
                <Ionicons name="chevron-back" size={18} color={Colors.textPrimary} />
              </Pressable>
              <Text style={styles.monthLabel}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Text>
              <Pressable onPress={goNextMonth} style={styles.monthArrow} hitSlop={6}>
                <Ionicons name="chevron-forward" size={18} color={Colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((wd) => (
                <View key={wd} style={styles.weekCell}>
                  <Text style={styles.weekText}>{wd}</Text>
                </View>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`empty-${idx}`} style={styles.dayCellWrap} />;
                }
                const isStart = isSameDay(cell, startDate);
                const isEnd = isSameDay(cell, endDate);
                const isToday = isSameDay(cell, today);
                const inRange =
                  Boolean(startDate && endDate) &&
                  cell.getTime() > startOfDay(startDate!).getTime() &&
                  cell.getTime() < startOfDay(endDate!).getTime();

                const isSingleSelected = isStart && (!endDate || isEnd);
                const showRangeBg = inRange || (isStart && endDate && !isSingleSelected) || (isEnd && startDate && !isSingleSelected);

                return (
                  <Pressable
                    key={`day-${cell.getFullYear()}-${cell.getMonth()}-${cell.getDate()}`}
                    onPress={() => handleDayPress(cell)}
                    style={styles.dayCellWrap}
                  >
                    {showRangeBg ? (
                      <View
                        style={[
                          styles.rangeHighlight,
                          isStart && styles.rangeHighlightStart,
                          isEnd && styles.rangeHighlightEnd,
                        ]}
                      />
                    ) : null}
                    <View
                      style={[
                        styles.dayCircle,
                        isToday && !isStart && !isEnd && styles.dayToday,
                        (isStart || isEnd) && styles.daySelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          inRange && styles.dayTextInRange,
                          isToday && !isStart && !isEnd && styles.dayTextToday,
                          (isStart || isEnd) && styles.dayTextSelected,
                        ]}
                      >
                        {cell.getDate()}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Range Summary */}
          <View style={styles.rangeSummary}>
            <View style={styles.rangeBox}>
              <Text style={styles.rangeLabel}>Dari</Text>
              <Text style={styles.rangeValue}>{formatShort(startDate)}</Text>
            </View>
            <Ionicons name="arrow-forward" size={14} color={Colors.textSecondary} />
            <View style={styles.rangeBox}>
              <Text style={styles.rangeLabel}>Sampai</Text>
              <Text style={styles.rangeValue}>
                {formatShort(endDate || startDate)}
              </Text>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Pressable
              onPress={handleReset}
              style={({ pressed }) => [
                styles.resetBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>
            <Pressable
              onPress={handleApply}
              style={({ pressed }) => [
                styles.applyBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
              <Text style={styles.applyText}>Terapkan Filter</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: Spacing.lg,
    gap: 12,
    ...Shadows.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 11.5,
    color: Colors.textSecondary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  presetText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  presetTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  calendarBox: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    gap: 6,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 2,
  },
  monthArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrap: {
    width: '14.2857%',
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  rangeHighlight: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 3,
    bottom: 3,
    backgroundColor: '#DBEAFE',
  },
  rangeHighlightStart: {
    left: '50%',
  },
  rangeHighlightEnd: {
    right: '50%',
  },
  dayCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  daySelected: {
    backgroundColor: Colors.primary,
  },
  dayText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  dayTextInRange: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  dayTextToday: {
    color: Colors.primary,
    fontWeight: '700',
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  rangeSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rangeBox: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  rangeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  rangeValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  resetBtn: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  applyBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...Shadows.button,
  },
  applyText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.84,
  },
});
