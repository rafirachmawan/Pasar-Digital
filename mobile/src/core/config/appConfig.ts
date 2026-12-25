import { Platform } from 'react-native';

/**
 * Konfigurasi terpusat aplikasi.
 * Untuk HP fisik, set EXPO_PUBLIC_API_URL=http://<IP_LAPTOP>:3000/api
 */
const PRODUCTION_API_URL = 'https://pasar-digital-gules.vercel.app/api';

const defaultBaseUrl = __DEV__
  ? Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api'
    : 'http://localhost:3000/api'
  : PRODUCTION_API_URL;

export const AppConfig = {
  baseUrl: process.env.EXPO_PUBLIC_API_URL || defaultBaseUrl,
  currentVersionCode: 1,
  currentVersionName: '1.0.0',
  maxUploadSizeMb: 50,
} as const;
