import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { Colors, Radius, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { storeApi } from '../api/storeApi';

export function OpenStoreScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (
      !name.trim() ||
      !bankName.trim() ||
      !accountNumber.trim() ||
      !accountHolder.trim()
    ) {
      setError('Nama toko dan seluruh data rekening pencairan wajib diisi.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await storeApi.openStore({
        name: name.trim(),
        description: description.trim(),
        bank_name: bankName.trim(),
        account_number: accountNumber.trim(),
        account_holder: accountHolder.trim(),
      });
      await refreshProfile();
      navigation.replace('SellerDashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka toko');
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
        >
          <View style={styles.innerMaxWidth}>
            <Text style={styles.sectionTitle}>Informasi Toko</Text>
            <View style={styles.fieldGroup}>
              <AppTextField
                label="Nama Toko"
                placeholder="Contoh: Pustaka Digital Nusantara"
                value={name}
                onChangeText={setName}
                leftIcon="storefront-outline"
              />
              <AppTextField
                label="Deskripsi Singkat"
                placeholder="Produk digital yang Anda jual..."
                value={description}
                onChangeText={setDescription}
                leftIcon="document-text-outline"
              />
            </View>

            <Text style={[styles.sectionTitle, styles.sectionSpaced]}>
              Rekening Pencairan Dana
            </Text>
            <View style={styles.fieldGroup}>
              <AppTextField
                label="Bank / E-Wallet"
                placeholder="Contoh: BCA / Mandiri / GoPay"
                value={bankName}
                onChangeText={setBankName}
                leftIcon="card-outline"
              />
              <AppTextField
                label="Nomor Rekening / Akun"
                placeholder="Contoh: 1234567890"
                value={accountNumber}
                onChangeText={setAccountNumber}
                keyboardType="numeric"
                leftIcon="keypad-outline"
              />
              <AppTextField
                label="Nama Pemilik Rekening"
                placeholder="Sesuai buku tabungan / akun"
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

            <View style={styles.submitWrap}>
              <AppButton
                label="Aktifkan Toko Sekarang"
                iconName="checkmark-circle-outline"
                isLoading={isSubmitting}
                onPress={handleSubmit}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  sectionTitle: {
    ...Typography.headingMedium,
    marginBottom: Spacing.md,
  },
  sectionSpaced: {
    marginTop: Spacing.xl,
  },
  fieldGroup: {
    gap: Spacing.md,
  },
  errorBox: {
    backgroundColor: Colors.errorSurface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
  },
  submitWrap: {
    marginTop: Spacing.xl,
  },
});
