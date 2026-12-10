import { Platform, ViewStyle } from 'react-native';

export const Shadows: Record<'soft' | 'card' | 'button', ViewStyle> = {
  soft: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 14,
    },
    android: {
      elevation: 3,
    },
    default: {
      boxShadow: '0px 6px 18px rgba(15, 23, 42, 0.06)',
    } as ViewStyle,
  })!,
  card: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.07,
      shadowRadius: 18,
    },
    android: {
      elevation: 4,
    },
    default: {
      boxShadow: '0px 8px 22px rgba(15, 23, 42, 0.07)',
    } as ViewStyle,
  })!,
  button: Platform.select({
    ios: {
      shadowColor: '#2563EB',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 14,
    },
    android: {
      elevation: 5,
    },
    default: {
      boxShadow: '0px 8px 18px rgba(37, 99, 235, 0.25)',
    } as ViewStyle,
  })!,
};
