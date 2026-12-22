import React from 'react';
import { Linking, Modal, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../../core/components/AppButton';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { AppVersionInfo } from '../api/appVersionApi';

interface AppUpdateModalProps {
  version: AppVersionInfo | null;
  onDismiss: () => void;
}

export function AppUpdateModal({ version, onDismiss }: AppUpdateModalProps) {
  if (!version) return null;

  return (
    <Modal
      visible={Boolean(version)}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() => {
        if (!version.is_force_update) onDismiss();
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconBox}>
            <Ionicons name="cloud-download-outline" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.title}>
            Versi Baru Tersedia ({version.latest_version})
          </Text>
          <Text style={styles.body}>
            {version.changelog ||
              'Perbarui aplikasi Digimart ke versi terbaru untuk fitur & perbaikan terkini.'}
          </Text>
          <View style={styles.actions}>
            <AppButton
              label="Unduh .apk Terbaru"
              iconName="download-outline"
              onPress={() => {
                if (version.apk_url) {
                  Linking.openURL(version.apk_url);
                }
              }}
            />
            {!version.is_force_update ? (
              <AppButton
                label="Nanti Saja"
                variant="outlined"
                onPress={onDismiss}
              />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadows.card,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...Typography.headingMedium,
    textAlign: 'center',
  },
  body: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
});
