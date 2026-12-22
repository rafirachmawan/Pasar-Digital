import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface AppSelectFieldProps {
  label: string;
  helperText?: string;
  placeholder?: string;
  value: string;
  options: SelectOption[];
  leftIcon?: keyof typeof Ionicons.glyphMap;
  onSelect: (value: string) => void;
}

export function AppSelectField({
  label,
  helperText,
  placeholder = 'Pilih opsi...',
  value,
  options,
  leftIcon,
  onSelect,
}: AppSelectFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}

      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          open && styles.triggerActive,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.triggerLeft}>
          {leftIcon ? (
            <Ionicons
              name={selected?.icon || leftIcon}
              size={18}
              color={Colors.primary}
            />
          ) : null}
          <Text
            style={[
              styles.triggerText,
              !selected && styles.triggerPlaceholder,
            ]}
            numberOfLines={1}
          >
            {selected ? selected.label : placeholder}
          </Text>
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={Colors.textSecondary}
        />
      </Pressable>

      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderText}>
                <Text style={styles.sheetTitle}>{label}</Text>
                {helperText ? (
                  <Text style={styles.sheetSubtitle}>{helperText}</Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.optionList}
              contentContainerStyle={styles.optionListContent}
              showsVerticalScrollIndicator={false}
            >
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      onSelect(opt.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      isSelected && styles.optionRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    {opt.icon ? (
                      <View
                        style={[
                          styles.optionIconBox,
                          isSelected && styles.optionIconBoxSelected,
                        ]}
                      >
                        <Ionicons
                          name={opt.icon}
                          size={18}
                          color={
                            isSelected ? '#FFFFFF' : Colors.primary
                          }
                        />
                      </View>
                    ) : null}
                    <View style={styles.optionTextWrap}>
                      <Text
                        style={[
                          styles.optionLabel,
                          isSelected && styles.optionLabelSelected,
                        ]}
                      >
                        {opt.label}
                      </Text>
                      {opt.description ? (
                        <Text style={styles.optionDesc}>{opt.description}</Text>
                      ) : null}
                    </View>
                    {isSelected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={Colors.primary}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    ...Typography.captionBold,
    color: Colors.textPrimary,
  },
  helper: {
    fontSize: 11.5,
    color: Colors.textSecondary,
    marginTop: -2,
  },
  trigger: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  triggerActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  triggerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  triggerText: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    fontSize: 14,
    flex: 1,
  },
  triggerPlaceholder: {
    color: Colors.textSecondary,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.85,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '78%',
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.card,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  sheetHeaderText: {
    flex: 1,
    gap: 2,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  sheetSubtitle: {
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
  optionList: {
    flexGrow: 0,
  },
  optionListContent: {
    gap: 8,
    paddingBottom: 2,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: Colors.background,
  },
  optionRowSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  optionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconBoxSelected: {
    backgroundColor: Colors.primary,
  },
  optionTextWrap: {
    flex: 1,
    gap: 1,
  },
  optionLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  optionLabelSelected: {
    color: Colors.primaryDark,
  },
  optionDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
});
