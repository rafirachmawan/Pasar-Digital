import React, { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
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
  const [email, setEmail] = useState('rafi.buyer@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [googleRequest, googleResponse, promptGoogleAsync] =
    Google.useIdTokenAuthRequest({
      clientId: GOOGLE_CLIENT_ID || 'placeholder-client-id',
      androidClientId: GOOGLE_ANDROID_CLIENT_ID || 'placeholder-client-id',
      iosClientId: GOOGLE_IOS_CLIENT_ID || 'placeholder-client-id',
      webClientId: GOOGLE_CLIENT_ID || 'placeholder-client-id',
    });

  useEffect(() => {
    if (googleResponse?.type === 'success') {
      const idToken = googleResponse.params?.id_token;
      if (idToken) {
        loginDemo('', '', idToken).then((ok) => {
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
    if (
      (GOOGLE_CLIENT_ID || GOOGLE_ANDROID_CLIENT_ID || GOOGLE_IOS_CLIENT_ID) &&
      googleRequest
    ) {
      void promptGoogleAsync();
      return;
    }
    loginDemo('rafi.buyer@gmail.com', 'Rafi Pratama').then((ok) => {
      if (ok) onSuccess?.();
    });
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
        source={require('../../../../assets/bgLogin.jpeg')}
        style={styles.bgImage}
        resizeMode="cover"
      />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
                    source={require('../../../../assets/logo.jpeg')}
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
                    onPress={() =>
                      loginDemo('rafi.buyer@gmail.com', 'Rafi Pratama').then(
                        (ok) => {
                          if (ok) onSuccess?.();
                        }
                      )
                    }
                    disabled={isLoading}
                  >
                    <Text style={styles.linkText}>Akun Demo</Text>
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
});
