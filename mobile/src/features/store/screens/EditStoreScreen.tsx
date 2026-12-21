import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { Colors, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { storeApi } from '../api/storeApi';

type Props = NativeStackScreenProps<RootStackParamList, 'EditStore'>;

export function EditStoreScreen({ route, navigation }: Props) {
  const { store } = route.params;
  const [name, setName] = useState(store.name);
  const [description, setDescription] = useState(store.description || '');
  const [bankName, setBankName] = useState(store.bank_info?.bank_name || '');
  const [accountNumber, setAccountNumber] = useState(
    store.bank_info?.account_number || ''
  );
  const [accountHolder, setAccountHolder] = useState(
    store.bank_info?.account_holder || ''
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      setError('Nama toko dan data rekening bank wajib diisi.');
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await storeApi.updateMyStore({
        name: name.trim(),
        description: description.trim(),
        bank_name: bankName.trim(),
        account_number: accountNumber.trim(),
        account_holder: accountHolder.trim(),
      });
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui profil toko'
      );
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
              <Text style={styles.cardTitle}>Identitas Toko</Text>
              <AppTextField
                label="Nama Toko"
                value={name}
                onChangeText={setName}
                leftIcon="storefront-outline"
              />
              <Text style={styles.label}>Deskripsi Toko</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                style={styles.textArea}
                placeholder="Ceritakan produk digital yang Anda jual..."
                placeholderTextColor={Colors.textSecondary}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Rekening Penarikan Dana</Text>
              <AppTextField
                label="Nama Bank / E-Wallet"
                value={bankName}
                onChangeText={setBankName}
                leftIcon="business-outline"
              />
              <AppTextField
                label="Nomor Rekening"
                value={accountNumber}
                onChangeText={setAccountNumber}
                keyboardType="numeric"
                leftIcon="card-outline"
              />
              <AppTextField
                label="Nama Pemilik Rekening"
                value={accountHolder}
                onChangeText={setAccountHolder}
                leftIcon="person-outline"
              />
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AppButton
              label="Simpan Profil Toko"
              iconName="checkmark-circle-outline"
              isLoading={isSaving}
              onPress={handleSave}
            />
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
  textArea: {
    minHeight: 84,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    textAlignVertical: 'top',
    ...Typography.body,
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
});
