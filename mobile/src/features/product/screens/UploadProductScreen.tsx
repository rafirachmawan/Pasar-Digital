import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { AppConfig } from '../../../core/config/appConfig';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { productApi } from '../api/productApi';

const CATEGORIES = [
  { id: 'pdf', label: 'PDF & E-Book' },
  { id: 'worksheet', label: 'Worksheet' },
  { id: 'apk', label: 'Aplikasi (.apk)' },
  { id: 'script', label: 'Script' },
  { id: 'prompt', label: 'Prompter' },
  { id: 'template', label: 'Template' },
];

const FORMATS = ['PDF', 'APK', 'SCRIPT', 'PROMPT', 'TEMPLATE', 'ZIP'];

export function UploadProductScreen() {
  const navigation = useNavigation();
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('pdf');
  const [fileFormat, setFileFormat] = useState('PDF');
  const [descFocused, setDescFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    const numericPrice = Number(price.replace(/[^0-9]/g, ''));
    if (!title.trim() || !description.trim() || numericPrice < 1000) {
      setError('Judul, deskripsi, dan harga (minimal Rp1.000) wajib diisi.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await productApi.createProduct({
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        category_id: categoryId,
        file_format: fileFormat,
      });
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah produk');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.innerMaxWidth}>
            {/* Bagian 1: Informasi Dasar */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Informasi Dasar</Text>
              <AppTextField
                label="Judul Produk Digital"
                placeholder="Contoh: Script Auto-Rekap / Worksheet Anak"
                value={title}
                onChangeText={setTitle}
                leftIcon="pricetag-outline"
              />
              <AppTextField
                label="Harga (Rp)"
                placeholder="Contoh: 35000"
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                leftIcon="cash-outline"
              />
            </View>

            {/* Bagian 2: Kategori & Format File */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Kategori & Format File</Text>

              <View style={styles.subGroup}>
                <Text style={styles.subLabel}>Kategori Produk</Text>
                <View style={styles.chipWrap}>
                  {CATEGORIES.map((cat) => {
                    const active = cat.id === categoryId;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => setCategoryId(cat.id)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {cat.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.subGroup}>
                <Text style={styles.subLabel}>Format File</Text>
                <View style={styles.chipWrap}>
                  {FORMATS.map((fmt) => {
                    const active = fmt === fileFormat;
                    return (
                      <Pressable
                        key={fmt}
                        onPress={() => setFileFormat(fmt)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {fmt}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.infoStrip}>
                <Ionicons
                  name="cloud-upload-outline"
                  size={18}
                  color={Colors.primary}
                />
                <Text style={styles.infoText}>
                  Maksimal ukuran file {AppConfig.maxUploadSizeMb}MB • Disimpan aman di R2/S3.
                </Text>
              </View>
            </View>

            {/* Bagian 3: Deskripsi Produk (Rounded-16 Box, bukan pill) */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Deskripsi Produk</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                onFocus={() => setDescFocused(true)}
                onBlur={() => setDescFocused(false)}
                placeholder="Jelaskan isi aset, cara penggunaan, dan kompatibilitas..."
                placeholderTextColor={Colors.textSecondary}
                multiline
                textAlignVertical="top"
                style={[styles.textArea, descFocused && styles.textAreaFocused]}
              />
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <View style={styles.innerMaxWidth}>
            <AppButton
              label="Simpan & Publikasikan"
              iconName="cloud-upload-outline"
              isLoading={isSubmitting}
              onPress={handleSubmit}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.soft,
  },
  sectionTitle: {
    ...Typography.headingMedium,
    fontSize: 15,
  },
  subGroup: {
    gap: Spacing.sm,
  },
  subLabel: {
    ...Typography.captionBold,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    ...Typography.captionBold,
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.onPrimary,
  },
  infoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  infoText: {
    flex: 1,
    ...Typography.caption,
    color: Colors.primary,
  },
  textArea: {
    minHeight: 112,
    backgroundColor: Colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Typography.body,
  },
  textAreaFocused: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  errorBox: {
    backgroundColor: Colors.errorSurface,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
  },
  bottomBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
});
