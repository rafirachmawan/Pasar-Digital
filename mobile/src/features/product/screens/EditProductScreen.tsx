import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { Colors, Radius, Spacing, Typography } from '../../../core/theme';
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from '../../../core/utils/formatters';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { productApi } from '../api/productApi';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProduct'>;

const CATEGORIES = [
  { id: 'pdf', label: 'PDF & E-Book' },
  { id: 'worksheet', label: 'Worksheet' },
  { id: 'apk', label: 'Aplikasi (.apk)' },
  { id: 'script', label: 'Script' },
  { id: 'prompt', label: 'Prompter' },
  { id: 'template', label: 'Template' },
];

export function EditProductScreen({ route, navigation }: Props) {
  const { product } = route.params;
  const [title, setTitle] = useState(product.title);
  const [price, setPrice] = useState(formatRupiah(product.price));
  const [description, setDescription] = useState(product.description);
  const [categoryId, setCategoryId] = useState(product.category_id);
  const [isActive, setIsActive] = useState(product.is_active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = () => {
    Alert.alert(
      'Hapus Produk?',
      'Produk yang sudah pernah dibeli tidak dapat dihapus permanen (cukup nonaktifkan). Lanjutkan hapus?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            setError(null);
            try {
              await productApi.deleteProduct(product.id);
              navigation.goBack();
            } catch (err) {
              setError(
                err instanceof Error ? err.message : 'Gagal menghapus produk'
              );
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleSave = async () => {
    const numericPrice = parseRupiahInput(price);
    if (!title.trim() || numericPrice < 1000) {
      setError('Judul dan harga minimal Rp1.000 wajib diisi.');
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await productApi.updateProduct(product.id, {
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        category_id: categoryId,
        is_active: isActive,
      });
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui produk');
    } finally {
      setIsSaving(false);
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
        >
          <View style={styles.innerMax}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Edit Informasi Produk</Text>
              <AppTextField
                label="Judul Produk"
                value={title}
                onChangeText={setTitle}
                leftIcon="pricetag-outline"
              />
              <AppTextField
                label="Harga (Rp)"
                value={price}
                onChangeText={(text) => setPrice(formatRupiahInput(text))}
                keyboardType="numeric"
                leftIcon="cash-outline"
              />

              <Text style={styles.label}>Kategori</Text>
              <View style={styles.chipWrap}>
                {CATEGORIES.map((cat) => {
                  const active = categoryId === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setCategoryId(cat.id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Deskripsi</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                style={styles.textArea}
                placeholder="Deskripsi produk digital..."
                placeholderTextColor={Colors.textSecondary}
              />

              <View style={styles.switchRow}>
                <View style={styles.switchInfo}>
                  <Text style={styles.switchTitle}>Status Produk Aktif</Text>
                  <Text style={styles.switchSub}>
                    Nonaktifkan sementara jika tidak ingin tampil di Beranda
                  </Text>
                </View>
                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                  thumbColor={isActive ? Colors.primary : '#F8FAFC'}
                />
              </View>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AppButton
              label="Simpan Perubahan"
              iconName="checkmark-circle-outline"
              isLoading={isSaving}
              onPress={handleSave}
            />

            <Pressable
              onPress={handleDelete}
              disabled={isDeleting || isSaving}
              style={styles.deleteBtn}
            >
              <Text style={styles.deleteBtnText}>
                {isDeleting ? 'Menghapus...' : 'Hapus Produk Permanen'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  innerMax: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardTitle: {
    ...Typography.headingMedium,
    fontSize: 16,
  },
  label: {
    ...Typography.captionBold,
    color: Colors.textPrimary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.primaryDark,
  },
  textArea: {
    minHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    textAlignVertical: 'top',
    ...Typography.body,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingTop: Spacing.xs,
  },
  switchInfo: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    ...Typography.bodyMedium,
  },
  switchSub: {
    ...Typography.caption,
  },
  errorBox: {
    backgroundColor: Colors.errorSurface,
    borderRadius: 12,
    padding: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
  },
  deleteBtn: {
    paddingVertical: 13,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: Colors.errorSurface,
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.error,
  },
});
