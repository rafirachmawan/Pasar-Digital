import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../../core/components/AppButton';
import { Spacing } from '../../../core/theme';
import { useAuthStore } from '../hooks/useAuthStore';

interface WelcomeScreenProps {
  onPressSignIn: () => void;
}

export function WelcomeScreen({ onPressSignIn }: WelcomeScreenProps) {
  const enterAsGuest = useAuthStore((s) => s.enterAsGuest);

  return (
    <View style={styles.bg}>
      <Image
        source={require('../../../../assets/1baru.jpeg')}
        style={styles.bgImage}
        resizeMode="cover"
      />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.bottomActions}>
          <AppButton label="Get Started" onPress={enterAsGuest} />
          <Pressable onPress={onPressSignIn} style={styles.signInBtn}>
            <Text style={styles.signInText}>Sign In</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    width: '100%',
    height: '100%',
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
    justifyContent: 'flex-end',
  },
  bottomActions: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  signInBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  signInText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
