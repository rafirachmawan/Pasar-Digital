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
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppSelectField, SelectOption } from '../../../core/components/AppSelectField';
import { AppTextField } from '../../../core/components/AppTextField';
import { AppConfig } from '../../../core/config/appConfig';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from '../../../core/utils/formatters';
import { productApi } from '../api/productApi';

const CATEGORY_OPTIONS: SelectOption[] = [
  {
    value: 'pdf',
    label: 'PDF & E-Book',
    description: 'Dibuka langsung di pembaca PDF dalam aplikasi',
    icon: 'book-outline',
  },
  {
    value: 'storybook',
    label: 'Storybook',
    description: 'Buku cerita dengan pembaca PDF & suara Bahasa Indonesia (TTS)',
    icon: 'volume-high-outline',
  },
  {
    value: 'worksheet',
    label: 'Worksheet',
    description: 'Lembar aktivitas interaktif (bisa dicoret, hapus, & unduh)',
    icon: 'document-text-outline',
  },
  {
    value: 'apk',
    label: 'Aplikasi (.apk)',
    description: 'File aplikasi Android untuk diunduh pembeli',
    icon: 'phone-portrait-outline',
  },
  {
    value: 'script',
    label: 'Script',
    description: 'Source code / script otomasi siap pakai',
    icon: 'code-slash-outline',
  },
  {
    value: 'prompt',
    label: 'Prompter',
    description: 'Kumpulan prompt AI siap salin & pakai',
    icon: 'sparkles-outline',
  },
  {
    value: 'template',
    label: 'Template',
    description: 'Template dokumen, desain, spreadsheet, atau presentasi',
    icon: 'layers-outline',
  },
];

const FORMAT_OPTIONS: SelectOption[] = [
  { value: 'PDF', label: 'PDF', description: 'Ekstensi: .pdf', icon: 'document-outline' },
  { value: 'GAMBAR', label: 'GAMBAR', description: 'Ekstensi: .jpg, .jpeg, .png, .webp', icon: 'image-outline' },
  { value: 'APK', label: 'APK', description: 'Ekstensi: .apk', icon: 'phone-portrait-outline' },
  { value: 'SCRIPT', label: 'SCRIPT', description: 'Ekstensi: .js, .ts, .py, .php, .html, .zip, dll.', icon: 'code-slash-outline' },
  { value: 'PROMPT', label: 'PROMPT', description: 'Ekstensi: .txt, .md, .pdf, .doc, .docx, .json', icon: 'sparkles-outline' },
  { value: 'TEMPLATE', label: 'TEMPLATE', description: 'Ekstensi: .pdf, .xlsx, .pptx, .docx, .fig, .psd, .zip', icon: 'layers-outline' },
  { value: 'ZIP', label: 'ZIP', description: 'Ekstensi: .zip', icon: 'archive-outline' },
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

function getFileExtension(name: string): string {
  const parts = name.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() || '' : '';
}

function isFileMatchingFormat(name: string, format: string): boolean {
  const allowed = FORMAT_ALLOWED_EXTS[format.toUpperCase()];
  if (!allowed || allowed.length === 0) return true;
  const ext = getFileExtension(name);
  return Boolean(ext && allowed.includes(ext));
}

function formatAllowedHint(format: string): string {
  const allowed = FORMAT_ALLOWED_EXTS[format.toUpperCase()] || [];
  return allowed.map((e) => `.${e}`).join(', ');
}

export function UploadProductScreen() {
  const navigation = useNavigation();
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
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
  const [affiliateEnabled, setAffiliateEnabled] = useState(false);
  const [affiliatePct, setAffiliatePct] = useState('10');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectFormat = (fmt: string) => {
    setFileFormat(fmt);
    if (selectedFile && !isFileMatchingFormat(selectedFile.name, fmt)) {
      setSelectedFile(null);
      setError(
        `File sebelumnya tidak sesuai format ${fmt} (${formatAllowedHint(fmt)}), silakan pilih ulang.`
      );
    } else {
      setError(null);
    }
  };

  const handlePickDocument = async () => {
    setError(null);
    const res = await DocumentPicker.getDocumentAsync({
      type: FORMAT_DOCUMENT_TYPES[fileFormat] || ['*/*'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;

    const asset = res.assets[0];
    if (!isFileMatchingFormat(asset.name, fileFormat)) {
      const msg = `Format file tidak sesuai! Anda memilih ${fileFormat}, hanya boleh file: ${formatAllowedHint(fileFormat)}.`;
      setError(msg);
      Alert.alert('Format File Salah', msg);
      return;
    }

    const sizeMb = Number(((asset.size ?? 0) / (1024 * 1024)).toFixed(2));
    if (sizeMb > AppConfig.maxUploadSizeMb) {
      setError(`Ukuran file melebihi batas ${AppConfig.maxUploadSizeMb}MB.`);
      return;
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
        price:
          discountPrice.trim() && parseRupiahInput(discountPrice) > 0
            ? parseRupiahInput(discountPrice)
            : numericPrice,
        original_price:
          discountPrice.trim() &&
          parseRupiahInput(discountPrice) > 0 &&
          parseRupiahInput(discountPrice) < numericPrice
            ? numericPrice
            : null,
        category_id: categoryId,
        file_format: fileFormat,
        file_size_mb: selectedFile?.sizeMb,
        file_key: uploadedFileKey,
        file_mime: selectedFile?.mime,
        preview_base64_list:
          previewBase64List.length > 0 ? previewBase64List : undefined,
        affiliate_enabled: affiliateEnabled,
        affiliate_commission_pct: affiliateEnabled
          ? Math.min(Math.max(Number(affiliatePct || 10), 1), 50)
          : 0,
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
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.innerMaxWidth}>
            {/* Step 1: Judul & Harga */}
            <View style={styles.sectionCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>1</Text>
                </View>
                <View style={styles.stepHeaderText}>
                  <Text style={styles.sectionTitle}>Informasi & Harga</Text>
                  <Text style={styles.sectionSub}>Judul produk dan harga jual</Text>
                </View>
              </View>

              <AppTextField
                label="Judul Produk Digital"
                placeholder="Contoh: Worksheet Anak / Script Auto-Rekap"
                value={title}
                onChangeText={setTitle}
                leftIcon="pricetag-outline"
              />

              <View style={styles.priceGrid}>
                <View style={styles.priceCol}>
                  <AppTextField
                    label="Harga Asli (Rp)"
                    placeholder="Rp100.000"
                    value={price}
                    onChangeText={(text) => setPrice(formatRupiahInput(text))}
                    keyboardType="numeric"
                    leftIcon="cash-outline"
                  />
                </View>
                <View style={styles.priceCol}>
                  <AppTextField
                    label="Harga Diskon"
                    placeholder="Opsional"
                    value={discountPrice}
                    onChangeText={(text) =>
                      setDiscountPrice(text.trim() ? formatRupiahInput(text) : '')
                    }
                    keyboardType="numeric"
                    leftIcon="flame-outline"
                  />
                </View>
              </View>

              {(() => {
                const normal = parseRupiahInput(price);
                const disc = discountPrice.trim()
                  ? parseRupiahInput(discountPrice)
                  : 0;
                if (normal > 0 && disc > 0 && disc < normal) {
                  const pct = Math.round(((normal - disc) / normal) * 100);
                  return (
                    <View style={styles.discountPreview}>
                      <View style={styles.discountPriceRow}>
                        <Text style={styles.discountStrike}>
                          {formatRupiah(normal)}
                        </Text>
                        <Text style={styles.discountFinal}>
                          {formatRupiah(disc)}
                        </Text>
                      </View>
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountBadgeText}>{pct}% OFF</Text>
                      </View>
                    </View>
                  );
                }
                return null;
              })()}
            </View>

            {/* Step 2: Kategori & Format */}
            <View style={styles.sectionCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>2</Text>
                </View>
                <View style={styles.stepHeaderText}>
                  <Text style={styles.sectionTitle}>Kategori & Format File</Text>
                  <Text style={styles.sectionSub}>
                    Tentukan jenis produk sebelum mengunggah file
                  </Text>
                </View>
              </View>

              <AppSelectField
                label="Kategori Produk"
                helperText="Menentukan fitur yang terbuka di Koleksi pembeli"
                value={categoryId}
                options={CATEGORY_OPTIONS}
                leftIcon="grid-outline"
                onSelect={(nextCat) => {
                  setCategoryId(nextCat);
                  if (nextCat === 'storybook' && fileFormat !== 'PDF') {
                    handleSelectFormat('PDF');
                  }
                }}
              />

              <AppSelectField
                label="Format File"
                helperText={`Wajib sesuai file (${formatAllowedHint(fileFormat)})`}
                value={fileFormat}
                options={FORMAT_OPTIONS}
                leftIcon="document-attach-outline"
                onSelect={handleSelectFormat}
              />
            </View>

            {/* Step 3: Upload File & Preview */}
            <View style={styles.sectionCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>3</Text>
                </View>
                <View style={styles.stepHeaderText}>
                  <Text style={styles.sectionTitle}>File & Gambar Sampul</Text>
                  <Text style={styles.sectionSub}>
                    Unggah file utama dan maks. 5 foto preview
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={handlePickDocument}
                style={({ pressed }) => [
                  styles.uploadZone,
                  selectedFile && styles.uploadZoneSuccess,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.uploadIconCircle,
                    selectedFile && styles.uploadIconCircleSuccess,
                  ]}
                >
                  <Ionicons
                    name={selectedFile ? 'checkmark-circle' : 'cloud-upload-outline'}
                    size={22}
                    color={selectedFile ? '#15803D' : Colors.primary}
                  />
                </View>
                <View style={styles.pickerTextWrap}>
                  <Text
                    style={[
                      styles.pickerTitle,
                      selectedFile && { color: '#15803D' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedFile
                      ? selectedFile.name
                      : `Pilih File Produk (${fileFormat})`}
                  </Text>
                  <Text style={styles.pickerSub}>
                    {selectedFile
                      ? `${selectedFile.sizeMb} MB • Siap diunggah`
                      : `Ekstensi: ${formatAllowedHint(fileFormat)} • Maks ${AppConfig.maxUploadSizeMb}MB`}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={selectedFile ? '#15803D' : Colors.textSecondary}
                />
              </Pressable>

              <Pressable
                onPress={handlePickPreview}
                style={({ pressed }) => [
                  styles.uploadZone,
                  previews.length > 0 && styles.uploadZoneActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.uploadIconCircle}>
                  <Ionicons
                    name="images-outline"
                    size={20}
                    color={Colors.primary}
                  />
                </View>
                <View style={styles.pickerTextWrap}>
                  <Text style={styles.pickerTitle}>
                    {previews.length > 0
                      ? `${previews.length}/5 Gambar Sampul Dipilih`
                      : 'Tambah Gambar Sampul'}
                  </Text>
                  <Text style={styles.pickerSub}>
                    Pilih hingga 5 foto preview dari galeri
                  </Text>
                </View>
                <Ionicons
                  name="add-circle-outline"
                  size={18}
                  color={Colors.primary}
                />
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
                      {idx === 0 ? (
                        <View style={styles.coverTag}>
                          <Text style={styles.coverTagText}>Utama</Text>
                        </View>
                      ) : null}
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

            {/* Step 4: Deskripsi */}
            <View style={styles.sectionCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>4</Text>
                </View>
                <View style={styles.stepHeaderText}>
                  <Text style={styles.sectionTitle}>Deskripsi Produk</Text>
                  <Text style={styles.sectionSub}>
                    Jelaskan isi aset, fitur, dan cara pemakaian
                  </Text>
                </View>
              </View>
              <TextInput
                value={description}
                onChangeText={setDescription}
                onFocus={() => setDescFocused(true)}
                onBlur={() => setDescFocused(false)}
                placeholder="Contoh: Berisi 20 halaman aktivitas anak siap cetak..."
                placeholderTextColor={Colors.textSecondary}
                multiline
                textAlignVertical="top"
                style={[styles.textArea, descFocused && styles.textAreaFocused]}
              />
            </View>

            {/* Affiliate Card */}
            <View
              style={[
                styles.sectionCard,
                affiliateEnabled && styles.affiliateCardActive,
              ]}
            >
              <View style={styles.affiliateHeader}>
                <View style={styles.affiliateIconBox}>
                  <Ionicons
                    name="megaphone-outline"
                    size={18}
                    color={Colors.primary}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.sectionTitle}>Program Affiliate</Text>
                  <Text style={styles.sectionSub}>
                    Izinkan pengguna lain mempromosikan produk & dapat komisi otomatis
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
                <View style={styles.subGroup}>
                  <Text style={styles.subLabel}>Pilih Komisi Affiliate</Text>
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
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
    ...Shadows.soft,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  stepHeaderText: {
    flex: 1,
    gap: 1,
  },
  sectionTitle: {
    ...Typography.headingMedium,
    fontSize: 14.5,
  },
  sectionSub: {
    fontSize: 11.5,
    color: Colors.textSecondary,
  },
  priceGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  priceCol: {
    flex: 1,
  },
  discountPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  discountPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  discountStrike: {
    fontSize: 12,
    color: '#64748B',
    textDecorationLine: 'line-through',
  },
  discountFinal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#DC2626',
  },
  discountBadge: {
    backgroundColor: '#DC2626',
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  discountBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  uploadZone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    padding: 13,
  },
  uploadZoneActive: {
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
  },
  uploadZoneSuccess: {
    borderStyle: 'solid',
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  uploadIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIconCircleSuccess: {
    backgroundColor: '#DCFCE7',
  },
  pressed: {
    opacity: 0.85,
  },
  coverTag: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  coverTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  affiliateCardActive: {
    borderColor: '#93C5FD',
    backgroundColor: '#F8FAFF',
  },
  affiliateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  affiliateIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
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
