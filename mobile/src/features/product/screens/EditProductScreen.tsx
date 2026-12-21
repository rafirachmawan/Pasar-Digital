import React, { useState } from 'react';
import {
  Alert,
  Image,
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
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { AppConfig } from '../../../core/config/appConfig';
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
  { id: 'storybook', label: 'Storybook' },
  { id: 'worksheet', label: 'Worksheet' },
  { id: 'apk', label: 'Aplikasi (.apk)' },
  { id: 'script', label: 'Script' },
  { id: 'prompt', label: 'Prompter' },
  { id: 'template', label: 'Template' },
];

const FORMAT_ALLOWED_EXTS: Record<string, string[]> = {
  PDF: ['pdf'],
  GAMBAR: ['jpg', 'jpeg', 'png', 'webp'],
  APK: ['apk'],
  ZIP: ['zip'],
  SCRIPT: ['js', 'ts', 'py', 'php', 'html', 'css', 'json', 'sh', 'bat', 'sql', 'txt', 'zip'],
  PROMPT: ['txt', 'md', 'pdf', 'doc', 'docx', 'json'],
  TEMPLATE: ['pdf', 'xlsx', 'xls', 'csv', 'pptx', 'ppt', 'docx', 'doc', 'fig', 'psd', 'ai', 'zip'],
};

const FORMAT_DOCUMENT_TYPES: Record<string, string[]> = {
  PDF: ['application/pdf'],
  GAMBAR: ['image/*'],
  APK: ['application/vnd.android.package-archive'],
  ZIP: ['application/zip', 'application/x-zip-compressed'],
  SCRIPT: ['text/*', 'application/json', 'application/javascript', 'application/zip'],
  PROMPT: ['text/*', 'application/pdf', 'application/json', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  TEMPLATE: ['application/pdf', 'application/zip', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

function isFileMatchingFormat(name: string, format: string): boolean {
  const allowed = FORMAT_ALLOWED_EXTS[format.toUpperCase()];
  if (!allowed || allowed.length === 0) return true;
  const parts = name.toLowerCase().split('.');
  const ext = parts.length > 1 ? parts.pop() || '' : '';
  return Boolean(ext && allowed.includes(ext));
}

export function EditProductScreen({ route, navigation }: Props) {
  const { product } = route.params;
  const [title, setTitle] = useState(product.title);
  const [price, setPrice] = useState(
    formatRupiah(
      product.original_price && product.original_price > product.price
        ? product.original_price
        : product.price
    )
  );
  const [discountPrice, setDiscountPrice] = useState(
    product.original_price && product.original_price > product.price
      ? formatRupiah(product.price)
      : ''
  );
  const [description, setDescription] = useState(product.description);
  const [categoryId, setCategoryId] = useState(product.category_id);
  const [isActive, setIsActive] = useState(product.is_active ?? true);
  const [affiliateEnabled, setAffiliateEnabled] = useState(
    Boolean(product.affiliate_enabled)
  );
  const [affiliatePct, setAffiliatePct] = useState(
    String(
      product.affiliate_commission_pct && product.affiliate_commission_pct > 0
        ? product.affiliate_commission_pct
        : 10
    )
  );
  const [keptPreviews, setKeptPreviews] = useState<string[]>(
    Array.isArray(product.preview_urls) ? product.preview_urls : []
  );
  const [newPreviews, setNewPreviews] = useState<
    { uri: string; base64?: string }[]
  >([]);
  const [replacementFile, setReplacementFile] = useState<{
    name: string;
    sizeMb: number;
    mime?: string;
    uri: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePickMorePreviews = async () => {
    const remaining = 5 - (keptPreviews.length + newPreviews.length);
    if (remaining <= 0) {
      Alert.alert('Maksimal 5 Gambar', 'Hapus salah satu gambar sampel dulu jika ingin menambah.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Galeri Diperlukan', 'Berikan izin galeri untuk memilih gambar sampel.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.75,
      base64: true,
    });
    if (picked.canceled || !picked.assets?.length) return;
    const added = picked.assets.map((a) => ({
      uri: a.uri,
      base64: a.base64 ?? undefined,
    }));
    setNewPreviews((prev) => [...prev, ...added].slice(0, 5 - keptPreviews.length));
  };

  const handlePickReplacementFile = async () => {
    setError(null);
    const fmt = (product.file_format || 'PDF').toUpperCase();
    const res = await DocumentPicker.getDocumentAsync({
      type: FORMAT_DOCUMENT_TYPES[fmt] || ['*/*'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    if (!isFileMatchingFormat(asset.name || '', fmt)) {
      const allowed = (FORMAT_ALLOWED_EXTS[fmt] || []).map((e) => `.${e}`).join(', ');
      const msg = `Format file tidak sesuai! Produk ini berformat ${fmt} (${allowed}).`;
      setError(msg);
      Alert.alert('Format File Salah', msg);
      return;
    }
    const sizeMb = Math.max(0.1, Number(((asset.size || 0) / (1024 * 1024)).toFixed(2)));
    if (sizeMb > 50) {
      setError('Ukuran file pengganti maksimal 50MB.');
      return;
    }
    setReplacementFile({
      name: asset.name || 'file_baru',
      sizeMb,
      mime: asset.mimeType || 'application/octet-stream',
      uri: asset.uri,
    });
  };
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
    const normalPrice = parseRupiahInput(price);
    const discPrice = discountPrice.trim() ? parseRupiahInput(discountPrice) : 0;
    if (!title.trim() || normalPrice < 1000) {
      setError('Judul dan harga asli minimal Rp1.000 wajib diisi.');
      return;
    }
    if (discPrice > 0 && (discPrice < 1000 || discPrice >= normalPrice)) {
      setError('Harga diskon harus minimal Rp1.000 dan lebih kecil dari harga asli.');
      return;
    }
    const finalPrice = discPrice > 0 ? discPrice : normalPrice;
    const finalOriginalPrice = discPrice > 0 ? normalPrice : null;

    setError(null);
    setIsSaving(true);
    try {
      let uploadedFileKey: string | undefined;
      if (replacementFile?.uri) {
        const mime = replacementFile.mime || 'application/octet-stream';
        const presign = await productApi.presignUpload({
          file_format: product.file_format || 'PDF',
          file_size_mb: replacementFile.sizeMb,
          file_mime: mime,
        });
        const fileRes = await fetch(replacementFile.uri);
        const blob = await fileRes.blob();
        const uploadTarget = presign.upload_url.replace(
          'http://localhost:3000',
          AppConfig.baseUrl.replace(/\/api\/?$/, '')
        );
        const uploadRes = await fetch(uploadTarget, {
          method: presign.method || 'PUT',
          headers: presign.headers || { 'Content-Type': mime },
          body: blob,
        });
        if (!uploadRes.ok) {
          throw new Error('Gagal mengunggah file produk pengganti');
        }
        uploadedFileKey = presign.file_key;
      }

      const newPreviewBase64List = newPreviews
        .map((p) => p.base64)
        .filter((b): b is string => Boolean(b));

      await productApi.updateProduct(product.id, {
        title: title.trim(),
        description: description.trim(),
        price: finalPrice,
        original_price: finalOriginalPrice,
        category_id: categoryId,
        is_active: isActive,
        affiliate_enabled: affiliateEnabled,
        affiliate_commission_pct: affiliateEnabled
          ? Math.min(Math.max(Number(affiliatePct || 10), 1), 50)
          : 0,
        file_key: uploadedFileKey,
        file_size_mb: uploadedFileKey ? replacementFile?.sizeMb : undefined,
        file_format: product.file_format,
        preview_urls: keptPreviews,
        new_preview_base64_list:
          newPreviewBase64List.length > 0 ? newPreviewBase64List : undefined,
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
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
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
                label="Harga Asli (Rp)"
                value={price}
                onChangeText={(text) => setPrice(formatRupiahInput(text))}
                keyboardType="numeric"
                leftIcon="cash-outline"
              />
              <AppTextField
                label="Harga Diskon (Rp) — Opsional"
                placeholder="Kosongkan jika tidak diskon"
                value={discountPrice}
                onChangeText={(text) =>
                  setDiscountPrice(text.trim() ? formatRupiahInput(text) : '')
                }
                keyboardType="numeric"
                leftIcon="pricetag-outline"
              />
              {(() => {
                const normal = parseRupiahInput(price);
                const disc = discountPrice.trim()
                  ? parseRupiahInput(discountPrice)
                  : 0;
                if (normal > 0 && disc > 0 && disc < normal) {
                  const pct = Math.round(((normal - disc) / normal) * 100);
                  return (
                    <View
                      style={{
                        backgroundColor: '#FEF2F2',
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        gap: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          color: '#64748B',
                          textDecorationLine: 'line-through',
                        }}
                      >
                        {formatRupiah(normal)}
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '800',
                          color: '#DC2626',
                        }}
                      >
                        {formatRupiah(disc)} ({pct}% OFF)
                      </Text>
                    </View>
                  );
                }
                return null;
              })()}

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

              {/* Gambar Sampel (Preview) */}
              <Text style={styles.label}>
                Gambar Sampel ({keptPreviews.length + newPreviews.length}/5)
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
              >
                {keptPreviews.map((url, idx) => (
                  <View key={`kept-${idx}`} style={{ position: 'relative' }}>
                    <Image
                      source={{ uri: url }}
                      style={{ width: 78, height: 78, borderRadius: 12, backgroundColor: Colors.surface }}
                    />
                    <Pressable
                      onPress={() =>
                        setKeptPreviews((prev) => prev.filter((_, i) => i !== idx))
                      }
                      style={{
                        position: 'absolute',
                        top: -5,
                        right: -5,
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: Colors.error,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="close" size={13} color="#FFFFFF" />
                    </Pressable>
                  </View>
                ))}
                {newPreviews.map((img, idx) => (
                  <View key={`new-${idx}`} style={{ position: 'relative' }}>
                    <Image
                      source={{ uri: img.uri }}
                      style={{ width: 78, height: 78, borderRadius: 12, backgroundColor: Colors.surface }}
                    />
                    <Pressable
                      onPress={() =>
                        setNewPreviews((prev) => prev.filter((_, i) => i !== idx))
                      }
                      style={{
                        position: 'absolute',
                        top: -5,
                        right: -5,
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: Colors.error,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="close" size={13} color="#FFFFFF" />
                    </Pressable>
                  </View>
                ))}
                {keptPreviews.length + newPreviews.length < 5 ? (
                  <Pressable
                    onPress={() => void handlePickMorePreviews()}
                    style={{
                      width: 78,
                      height: 78,
                      borderRadius: 12,
                      borderWidth: 1.5,
                      borderStyle: 'dashed',
                      borderColor: Colors.primary,
                      backgroundColor: Colors.primaryLight,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                    }}
                  >
                    <Ionicons name="add" size={22} color={Colors.primary} />
                    <Text style={{ fontSize: 10, fontWeight: '700', color: Colors.primaryDark }}>
                      Tambah
                    </Text>
                  </Pressable>
                ) : null}
              </ScrollView>

              {/* Ganti File Produk */}
              <Text style={styles.label}>File Produk yang Dijual</Text>
              <Pressable
                onPress={() => void handlePickReplacementFile()}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  borderWidth: 1,
                  borderColor: replacementFile ? Colors.primary : Colors.border,
                  backgroundColor: replacementFile ? Colors.primaryLight : Colors.surface,
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <Ionicons
                  name="cloud-upload-outline"
                  size={20}
                  color={Colors.primary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary }} numberOfLines={1}>
                    {replacementFile
                      ? `${replacementFile.name} (${replacementFile.sizeMb} MB)`
                      : 'Ganti File Produk (Opsional)'}
                  </Text>
                  <Text style={{ fontSize: 11, color: Colors.textSecondary }}>
                    Pembeli lama tetap menyimpan produk ini di Koleksi Saya mereka.
                  </Text>
                </View>
              </Pressable>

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

              <View style={styles.switchRow}>
                <View style={styles.switchInfo}>
                  <Text style={styles.switchTitle}>Aktifkan Program Affiliate</Text>
                  <Text style={styles.switchSub}>
                    Izinkan pengguna lain mempromosikan produk ini & mendapat komisi otomatis
                  </Text>
                </View>
                <Switch
                  value={affiliateEnabled}
                  onValueChange={setAffiliateEnabled}
                  trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                  thumbColor={affiliateEnabled ? Colors.primary : '#F8FAFC'}
                />
              </View>

              {affiliateEnabled ? (
                <View style={{ gap: 6 }}>
                  <Text style={styles.label}>Komisi Affiliate (%)</Text>
                  <View style={styles.chipWrap}>
                    {[5, 10, 15, 20, 30].map((pct) => {
                      const active = Number(affiliatePct) === pct;
                      return (
                        <Pressable
                          key={pct}
                          onPress={() => setAffiliatePct(String(pct))}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {pct}%
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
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
