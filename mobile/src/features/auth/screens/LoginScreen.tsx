import React, { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { useAuthStore } from '../hooks/useAuthStore';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
const GOOGLE_ANDROID_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || GOOGLE_CLIENT_ID;
const GOOGLE_IOS_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || GOOGLE_CLIENT_ID;

const DEMO_STORE_ACCOUNTS = [
  {
    storeName: 'Rafi Digital Lab',
    name: 'Rafi Pratama',
    email: 'rafi.buyer@gmail.com',
    subtitle: 'Script, Prompter & Tools',
  },
  {
    storeName: 'Pustaka Anak & Edu',
    name: 'Pustaka Edu',
    email: 'pustaka.edu@gmail.com',
    subtitle: 'Worksheet & E-Book Edukasi',
  },
  {
    storeName: 'DevKreatif Studio',
    name: 'DevKreatif Studio',
    email: 'devkreatif@gmail.com',
    subtitle: 'Aplikasi .apk & Template UI',
  },
];

interface LoginScreenProps {
  onSuccess?: () => void;
  onBack?: () => void;
}

export function LoginScreen({ onSuccess, onBack }: LoginScreenProps) {
  const {
    isLoading,
    error,
    loginWithPassword,
    registerWithPassword,
    loginDemo,
    clearError,
  } = useAuthStore();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [googleRequest, googleResponse, promptGoogleAsync] =
    Google.useAuthRequest({
      androidClientId: GOOGLE_ANDROID_CLIENT_ID || 'placeholder-client-id',
      iosClientId: GOOGLE_IOS_CLIENT_ID || 'placeholder-client-id',
      webClientId: GOOGLE_CLIENT_ID || 'placeholder-client-id',
    });

  useEffect(() => {
    if (googleResponse?.type === 'success') {
      const idToken =
        googleResponse.authentication?.idToken ||
        googleResponse.params?.id_token;
      const accessToken =
        googleResponse.authentication?.accessToken ||
        googleResponse.params?.access_token;
      if (idToken || accessToken) {
        loginDemo('', '', idToken, accessToken).then((ok) => {
          if (ok) onSuccess?.();
        });
      } else {
        setLocalError('Token Google tidak ditemukan. Coba lagi.');
      }
    } else if (googleResponse?.type === 'error') {
      setLocalError('Autentikasi Google gagal. Periksa konfigurasi Client ID.');
    }
  }, [googleResponse, loginDemo, onSuccess]);

  const handleGooglePress = () => {
    clearError();
    setLocalError(null);
    const hasClientId = Boolean(
      GOOGLE_CLIENT_ID || GOOGLE_ANDROID_CLIENT_ID || GOOGLE_IOS_CLIENT_ID
    );
    if (!hasClientId) {
      setLocalError(
        'Login Google belum dikonfigurasi. Tambahkan EXPO_PUBLIC_GOOGLE_CLIENT_ID (dan Android Client ID) terlebih dahulu.'
      );
      return;
    }
    if (!googleRequest) {
      setLocalError('Menyiapkan sesi Google OAuth, silakan coba sesaat lagi.');
      return;
    }
    void promptGoogleAsync();
  };

  const handleSubmit = () => {
    clearError();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Masukkan alamat email yang valid');
      return;
    }

    if (isRegisterMode) {
      if (!name.trim()) {
        setLocalError('Nama lengkap wajib diisi');
        return;
      }
      if (password.length < 6) {
        setLocalError('Kata sandi minimal 6 karakter');
        return;
      }
      setLocalError(null);
      registerWithPassword(name.trim(), trimmedEmail, password).then((ok) => {
        if (ok) onSuccess?.();
      });
      return;
    }

    if (!password) {
      setLocalError('Kata sandi wajib diisi');
      return;
    }
    setLocalError(null);
    loginWithPassword(trimmedEmail, password).then((ok) => {
      if (ok) onSuccess?.();
    });
  };

  const toggleMode = () => {
    clearError();
    setLocalError(null);
    setIsRegisterMode((prev) => !prev);
  };

  const displayError = localError || error;

  return (
    <View style={styles.root}>
      <Image
        source={require('../../../../assets/bgLogin2.jpeg')}
        style={styles.bgImage}
        resizeMode="cover"
      />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {onBack ? (
              <Pressable onPress={onBack} style={styles.backBtn}>
                <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
              </Pressable>
            ) : null}
            <View style={styles.innerMaxWidth}>
              <View style={styles.heroWrap}>
                <View style={styles.logoOuter}>
                  <Image
                    source={require('../../../../assets/logo2.jpeg')}
                    style={styles.logoImage}
                    resizeMode="cover"
                  />
                </View>
                <Text style={styles.appName}>Digimart</Text>
                <Text style={styles.appTagline}>
                  Marketplace Aset & Produk Digital
                </Text>
              </View>

              <View style={styles.formSection}>
                <Text style={styles.formTitle}>
                  {isRegisterMode ? 'Buat Akun Baru' : 'Please Login'}
                </Text>

                {displayError ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{displayError}</Text>
                  </View>
                ) : null}

                <View style={styles.inputsWrap}>
                  {isRegisterMode ? (
                    <AppTextField
                      themeMode="dark"
                      value={name}
                      onChangeText={(text) => {
                        setName(text);
                        if (localError) setLocalError(null);
                      }}
                      placeholder="Nama lengkap Anda"
                      leftIcon="person-outline"
                    />
                  ) : null}

                  <AppTextField
                    themeMode="dark"
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      if (localError) setLocalError(null);
                    }}
                    placeholder="Email Anda"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    leftIcon="mail-outline"
                  />

                  <AppTextField
                    themeMode="dark"
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      if (localError) setLocalError(null);
                    }}
                    placeholder={
                      isRegisterMode
                        ? 'Kata sandi (minimal 6 karakter)'
                        : 'Kata sandi'
                    }
                    secureTextEntry={!showPassword}
                    leftIcon="lock-closed-outline"
                    rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    onRightIconPress={() => setShowPassword((prev) => !prev)}
                  />
                </View>

                <View style={styles.loginBtnWrap}>
                  <AppButton
                    label={isRegisterMode ? 'Daftar' : 'Login'}
                    isLoading={isLoading}
                    onPress={handleSubmit}
                  />
                </View>

                <View style={styles.linksRow}>
                  <Pressable onPress={toggleMode} disabled={isLoading}>
                    <Text style={styles.linkText}>
                      {isRegisterMode ? 'Sudah punya akun? Login' : 'Sign up'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setShowDemoModal(true)}
                    disabled={isLoading}
                  >
                    <Text style={styles.linkText}>Akun Demo Toko</Text>
                  </Pressable>
                </View>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>atau</Text>
                  <View style={styles.dividerLine} />
                </View>

                <AppButton
                  label="Masuk dengan Google (Gmail)"
                  variant="glass"
                  iconName="logo-google"
                  isLoading={isLoading}
                  onPress={handleGooglePress}
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <Modal
        visible={showDemoModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDemoModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowDemoModal(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Akun Toko</Text>
              <Pressable onPress={() => setShowDemoModal(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color="#94A3B8" />
              </Pressable>
            </View>
            <Text style={styles.modalSub}>
              Login cepat ke toko yang tersedia, atau gunakan password default:{' '}
              <Text style={styles.modalCode}>digimart123</Text>
            </Text>

            <View style={styles.accountList}>
              {DEMO_STORE_ACCOUNTS.map((acc) => (
                <Pressable
                  key={acc.email}
                  style={({ pressed }) => [
                    styles.accountItem,
                    pressed && styles.accountItemPressed,
                  ]}
                  onPress={() => {
                    setShowDemoModal(false);
                    setEmail(acc.email);
                    loginDemo(acc.email, acc.name).then((ok) => {
                      if (ok) onSuccess?.();
                    });
                  }}
                >
                  <View style={styles.accountIcon}>
                    <Ionicons
                      name="storefront-outline"
                      size={18}
                      color="#60A5FA"
                    />
                  </View>
                  <View style={styles.accountInfo}>
                    <Text style={styles.accountStore}>{acc.storeName}</Text>
                    <Text style={styles.accountEmail}>{acc.email}</Text>
                    <Text style={styles.accountSub}>{acc.subtitle}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#64748B" />
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1120',
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
  },
  backBtn: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.lg,
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  heroWrap: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoOuter: {
    width: 84,
    height: 84,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(96, 165, 250, 0.5)',
    ...Shadows.button,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  appName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  appTagline: {
    ...Typography.caption,
    color: '#CBD5E1',
    marginTop: 2,
  },
  formSection: {
    width: '100%',
  },
  formTitle: {
    ...Typography.headingMedium,
    color: '#FFFFFF',
    fontSize: 17,
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  errorBox: {
    backgroundColor: Colors.errorSurface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
  },
  inputsWrap: {
    gap: Spacing.md,
  },
  loginBtnWrap: {
    marginTop: Spacing.lg,
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    marginTop: Spacing.md,
  },
  linkText: {
    ...Typography.captionBold,
    color: '#CBD5E1',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginVertical: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  dividerText: {
    ...Typography.caption,
    color: '#94A3B8',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: '#0F172A',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.25)',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalSub: {
    fontSize: 12,
    lineHeight: 18,
    color: '#94A3B8',
  },
  modalCode: {
    color: '#93C5FD',
    fontWeight: '700',
  },
  accountList: {
    gap: Spacing.sm,
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: 14,
    backgroundColor: 'rgba(30, 41, 59, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.18)',
  },
  accountItemPressed: {
    opacity: 0.8,
  },
  accountIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(37, 99, 235, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: {
    flex: 1,
    gap: 2,
  },
  accountStore: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  accountEmail: {
    fontSize: 12,
    color: '#93C5FD',
  },
  accountSub: {
    fontSize: 11,
    color: '#94A3B8',
  },
});
