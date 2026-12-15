import React, { useState } from 'react';
import {
  Image,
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
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { AppConfig } from '../../../core/config/appConfig';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import {
  formatRupiahInput,
  parseRupiahInput,
} from '../../../core/utils/formatters';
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
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    sizeMb: number;
    mime?: string;
    uri?: string;
  } | null>(null);
  const [previews, setPreviews] = useState<{ uri: string; base64?: string }[]>(
    []
  );
  const [descFocused, setDescFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePickDocument = async () => {
    setError(null);
    const res = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;

    const asset = res.assets[0];
    const sizeMb = Number(((asset.size ?? 0) / (1024 * 1024)).toFixed(2));
    if (sizeMb > AppConfig.maxUploadSizeMb) {
      setError(`Ukuran file melebihi batas ${AppConfig.maxUploadSizeMb}MB.`);
      return;
    }

    const ext = asset.name.split('.').pop()?.toUpperCase();
    if (ext && FORMATS.includes(ext)) {
      setFileFormat(ext);
    }

    setSelectedFile({
      name: asset.name,
      sizeMb: Math.max(0.1, sizeMb),
      mime: asset.mimeType,
      uri: asset.uri,
    });
  };

  const handlePickPreview = async () => {
    const remaining = Math.max(0, 5 - previews.length);
    if (remaining === 0) {
      setError('Maksimal 5 gambar preview per produk.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.7,
      base64: true,
    });
    if (res.canceled || res.assets.length === 0) return;
    const added = res.assets.map((asset) => ({
      uri: asset.uri,
      base64: asset.base64 ?? undefined,
    }));
    setPreviews((prev) => [...prev, ...added].slice(0, 5));
  };

  const handleSubmit = async () => {
    const numericPrice = parseRupiahInput(price);
    if (!title.trim() || !description.trim() || numericPrice < 1000) {
      setError('Judul, deskripsi, dan harga (minimal Rp1.000) wajib diisi.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      let uploadedFileKey: string | undefined;
      if (selectedFile?.uri) {
        const mime = selectedFile.mime || 'application/octet-stream';
        const presign = await productApi.presignUpload({
          file_format: fileFormat,
          file_size_mb: selectedFile.sizeMb,
          file_mime: mime,
        });
        const localRes = await fetch(selectedFile.uri);
        const fileBlob = await localRes.blob();
        const uploadRes = await fetch(presign.upload_url, {
          method: presign.method || 'PUT',
          headers: presign.headers || { 'Content-Type': mime },
          body: fileBlob,
        });
        if (!uploadRes.ok) {
          throw new Error('Gagal mengunggah file ke Object Storage');
        }
        uploadedFileKey = presign.file_key;
      }

      const previewBase64List = previews
        .map((p) => p.base64)
        .filter((b): b is string => Boolean(b));

      await productApi.createProduct({
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        category_id: categoryId,
        file_format: fileFormat,
        file_size_mb: selectedFile?.sizeMb,
        file_key: uploadedFileKey,
        file_mime: selectedFile?.mime,
        preview_base64_list:
          previewBase64List.length > 0 ? previewBase64List : undefined,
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
                placeholder="Contoh: Rp35.000"
                value={price}
                onChangeText={(text) => setPrice(formatRupiahInput(text))}
                keyboardType="numeric"
                leftIcon="cash-outline"
              />
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>File & Gambar Preview</Text>

              <Pressable onPress={handlePickDocument} style={styles.pickerBox}>
                <Ionicons
                  name="document-attach-outline"
                  size={22}
                  color={Colors.primary}
                />
                <View style={styles.pickerTextWrap}>
                  <Text style={styles.pickerTitle} numberOfLines={1}>
                    {selectedFile
                      ? selectedFile.name
                      : 'Pilih File Produk (PDF, .apk, script, .zip)'}
                  </Text>
                  <Text style={styles.pickerSub}>
                    {selectedFile
                      ? `${selectedFile.sizeMb} MB • Siap diunggah ke Neon Storage`
                      : `Maksimal ${AppConfig.maxUploadSizeMb}MB`}
                  </Text>
                </View>
              </Pressable>

              <Pressable onPress={handlePickPreview} style={styles.pickerBox}>
                <Ionicons
                  name="images-outline"
                  size={22}
                  color={Colors.primary}
                />
                <View style={styles.pickerTextWrap}>
                  <Text style={styles.pickerTitle}>
                    {previews.length > 0
                      ? `${previews.length}/5 Gambar Preview Dipilih`
                      : 'Pilih Gambar Preview (Bisa > 1)'}
                  </Text>
                  <Text style={styles.pickerSub}>
                    Ketuk untuk menambah hingga 5 gambar sampul dari galeri HP
                  </Text>
                </View>
              </Pressable>

              {previews.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.previewStrip}
                >
                  {previews.map((item, idx) => (
                    <View key={`${item.uri}-${idx}`} style={styles.previewItemBox}>
                      <Image
                        source={{ uri: item.uri }}
                        style={styles.previewStripImg}
                        resizeMode="cover"
                      />
                      <Pressable
                        onPress={() =>
                          setPreviews((prev) => prev.filter((_, i) => i !== idx))
                        }
                        style={styles.previewRemoveBtn}
                        hitSlop={6}
                      >
                        <Ionicons name="close" size={12} color="#FFFFFF" />
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              ) : null}
            </View>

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
            </View>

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
  pickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: Spacing.md,
  },
  previewThumb: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
  },
  previewStrip: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  previewItemBox: {
    width: 76,
    height: 76,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewStripImg: {
    width: '100%',
    height: '100%',
  },
  previewRemoveBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTextWrap: {
    flex: 1,
    gap: 2,
  },
  pickerTitle: {
    ...Typography.bodyMedium,
    color: Colors.primary,
    fontSize: 13,
  },
  pickerSub: {
    ...Typography.caption,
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
