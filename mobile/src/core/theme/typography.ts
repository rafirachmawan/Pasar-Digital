import { TextStyle } from 'react-native';
import { Colors } from './colors';

export const FontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const Typography: Record<string, TextStyle> = {
  headingLarge: {
    fontFamily: FontFamily.bold,
    fontSize: 22,
    color: Colors.textPrimary,
    lineHeight: 29,
  },
  headingMedium: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  body: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Colors.textPrimary,
    lineHeight: 21,
  },
  bodyMedium: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  caption: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  captionBold: {
    fontFamily: FontFamily.semibold,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
};
