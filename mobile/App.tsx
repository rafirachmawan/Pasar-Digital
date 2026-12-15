import React from 'react';
import { Text, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { AppLoadingView } from './src/core/components/StateViews';
import { FontFamily } from './src/core/theme';
import { RootNavigator } from './src/navigation/RootNavigator';

type WithDefaultProps = {
  defaultProps?: {
    style?: unknown;
  };
};

const TextWithDefaults = Text as unknown as WithDefaultProps;
if (!TextWithDefaults.defaultProps) {
  TextWithDefaults.defaultProps = {};
}
TextWithDefaults.defaultProps.style = [{ fontFamily: FontFamily.regular }];

const TextInputWithDefaults = TextInput as unknown as WithDefaultProps;
if (!TextInputWithDefaults.defaultProps) {
  TextInputWithDefaults.defaultProps = {};
}
TextInputWithDefaults.defaultProps.style = [{ fontFamily: FontFamily.regular }];

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  if (!fontsLoaded) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <AppLoadingView />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
