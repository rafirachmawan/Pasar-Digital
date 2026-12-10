import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { AppTextField } from '../../../core/components/AppTextField';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { useAuthStore } from '../hooks/useAuthStore';

export function LoginScreen() {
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
      registerWithPassword(name.trim(), trimmedEmail, password);
      return;
    }

    if (!password) {
      setLocalError('Kata sandi wajib diisi');
      return;
    }
    setLocalError(null);
    loginWithPassword(trimmedEmail, password);
  };

  const toggleMode = () => {
    clearError();
    setLocalError(null);
    setIsRegisterMode((prev) => !prev);
  };

  const displayError = localError || error;

  return (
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
          <View style={styles.innerMaxWidth}>
            <View style={styles.heroWrap}>
              <View style={styles.logoOuter}>
                <View style={styles.logoInner}>
                  <Ionicons
                    name="bag-handle-outline"
                    size={42}
                    color={Colors.primary}
                  />
                </View>
                <View style={styles.logoBadge}>
                  <Ionicons name="sparkles" size={14} color={Colors.onPrimary} />
                </View>
              </View>
              <Text style={styles.appName}>Pasar Digital</Text>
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
                    loginDemo('rafi.buyer@gmail.com', 'Rafi Pratama')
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
                variant="outlined"
                iconName="logo-google"
                isLoading={isLoading}
                onPress={() =>
                  loginDemo('rafi.buyer@gmail.com', 'Rafi Pratama')
                }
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
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
  },
  innerMaxWidth: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  heroWrap: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  logoOuter: {
    width: 96,
    height: 96,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    ...Shadows.soft,
  },
  logoInner: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  appName: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  appTagline: {
    ...Typography.caption,
    marginTop: 2,
  },
  formSection: {
    width: '100%',
  },
  formTitle: {
    ...Typography.headingMedium,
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
    color: Colors.textSecondary,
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
    backgroundColor: Colors.border,
  },
  dividerText: {
    ...Typography.caption,
  },
});
