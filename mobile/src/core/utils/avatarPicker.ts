import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

/**
 * Memilih foto 1:1 dari galeri dan mengirimnya sebagai base64 ke handler upload.
 */
export async function pickSquareAvatarBase64(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      'Izin Galeri Diperlukan',
      'Berikan izin akses galeri untuk mengganti foto profil.'
    );
    return null;
  }

  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.75,
    base64: true,
  });

  if (picked.canceled || !picked.assets?.[0]?.base64) {
    return null;
  }

  return picked.assets[0].base64;
}
