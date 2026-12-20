import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'StorybookReader'>;

function splitStoryPages(raw: string): string[] {
  const normalized = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  const byDivider = normalized
    .split(/\n\s*---+\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (byDivider.length > 1) return byDivider;
  const byParagraph = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return byParagraph.length > 0 ? byParagraph : [normalized];
}

export function StorybookReaderScreen({ route, navigation }: Props) {
  const { title, storyContent, previewUrls = [], storeName } = route.params;
  const pages = useMemo(() => splitStoryPages(storyContent), [storyContent]);

  const [pageIdx, setPageIdx] = useState(0);
  const [fontSize, setFontSize] = useState(17);
  const [speechRate, setSpeechRate] = useState(0.95);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const pageIdxRef = useRef(pageIdx);
  const autoAdvanceRef = useRef(autoAdvance);
  const mountedRef = useRef(true);

  useEffect(() => {
    pageIdxRef.current = pageIdx;
  }, [pageIdx]);

  useEffect(() => {
    autoAdvanceRef.current = autoAdvance;
  }, [autoAdvance]);

  useEffect(() => {
    navigation.setOptions({ title: title || 'Storybook' });
  }, [navigation, title]);

  const stopSpeech = useCallback(() => {
    Speech.stop();
    if (mountedRef.current) {
      setIsSpeaking(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      Speech.stop();
    };
  }, []);

  const speakPage = useCallback(
    (targetIdx: number) => {
      const content = pages[targetIdx];
      if (!content) return;
      Speech.stop();
      setIsSpeaking(true);
      Speech.speak(content, {
        language: 'id-ID',
        rate: speechRate,
        pitch: 1.02,
        onDone: () => {
          if (!mountedRef.current) return;
          if (autoAdvanceRef.current && targetIdx < pages.length - 1) {
            const next = targetIdx + 1;
            setPageIdx(next);
            setTimeout(() => {
              if (mountedRef.current) {
                speakPage(next);
              }
            }, 450);
          } else {
            setIsSpeaking(false);
          }
        },
        onStopped: () => {
          if (mountedRef.current) {
            setIsSpeaking(false);
          }
        },
        onError: () => {
          if (mountedRef.current) {
            setIsSpeaking(false);
          }
        },
      });
    },
    [pages, speechRate]
  );

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    speakPage(pageIdx);
  };

  const goToPage = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= pages.length) return;
    stopSpeech();
    setPageIdx(nextIdx);
  };

  const activeImage =
    previewUrls.length > 0
      ? previewUrls[pageIdx % previewUrls.length]
      : null;

  const progressPct =
    pages.length > 0 ? Math.round(((pageIdx + 1) / pages.length) * 100) : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* Progress & Font Controls */}
      <View style={styles.topToolbar}>
        <View style={styles.progressWrap}>
          <Text style={styles.pageCounter}>
            Halaman {pageIdx + 1} / {pages.length}
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>
        </View>

        <View style={styles.fontControls}>
          <Pressable
            onPress={() => setFontSize((s) => Math.max(14, s - 2))}
            style={styles.toolBtn}
          >
            <Text style={styles.toolBtnText}>A-</Text>
          </Pressable>
          <Pressable
            onPress={() => setFontSize((s) => Math.min(24, s + 2))}
            style={styles.toolBtn}
          >
            <Text style={styles.toolBtnText}>A+</Text>
          </Pressable>
        </View>
      </View>

      {/* Book Page Content */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.bookCard}>
          {activeImage ? (
            <Image
              source={{ uri: activeImage }}
              style={styles.illustration}
              resizeMode="cover"
            />
          ) : null}

          <View style={styles.bookBody}>
            {storeName ? (
              <Text style={styles.authorTag}>{storeName}</Text>
            ) : null}
            <Text
              style={[
                styles.storyText,
                { fontSize, lineHeight: Math.round(fontSize * 1.65) },
              ]}
            >
              {pages[pageIdx] || 'Konten cerita belum tersedia.'}
            </Text>
          </View>
        </View>

        {/* Speed & Auto-advance */}
        <View style={styles.ttsMetaRow}>
          <View style={styles.speedGroup}>
            {[
              { label: '0.8x', val: 0.8 },
              { label: '1.0x', val: 0.95 },
              { label: '1.2x', val: 1.2 },
            ].map((s) => {
              const active = Math.abs(speechRate - s.val) < 0.05;
              return (
                <Pressable
                  key={s.label}
                  onPress={() => {
                    stopSpeech();
                    setSpeechRate(s.val);
                  }}
                  style={[styles.speedChip, active && styles.speedChipActive]}
                >
                  <Text
                    style={[
                      styles.speedChipText,
                      active && styles.speedChipTextActive,
                    ]}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => setAutoAdvance((v) => !v)}
            style={[
              styles.autoChip,
              autoAdvance && styles.autoChipActive,
            ]}
          >
            <Ionicons
              name={autoAdvance ? 'checkmark-circle' : 'ellipse-outline'}
              size={14}
              color={autoAdvance ? Colors.primary : Colors.textSecondary}
            />
            <Text
              style={[
                styles.autoChipText,
                autoAdvance && { color: Colors.primaryDark },
              ]}
            >
              Auto-lanjut
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom Audio & Page Controls */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={() => goToPage(pageIdx - 1)}
          disabled={pageIdx === 0}
          style={[styles.navBtn, pageIdx === 0 && styles.navBtnDisabled]}
        >
          <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
        </Pressable>

        <Pressable
          onPress={handleToggleSpeech}
          style={[
            styles.playBtn,
            isSpeaking && styles.playBtnActive,
          ]}
        >
          <Ionicons
            name={isSpeaking ? 'stop-circle' : 'volume-high'}
            size={22}
            color="#FFFFFF"
          />
          <Text style={styles.playBtnText}>
            {isSpeaking ? 'Hentikan Suara' : 'Bacakan Cerita'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => goToPage(pageIdx + 1)}
          disabled={pageIdx >= pages.length - 1}
          style={[
            styles.navBtn,
            pageIdx >= pages.length - 1 && styles.navBtnDisabled,
          ]}
        >
          <Ionicons
            name="chevron-forward"
            size={20}
            color={Colors.textPrimary}
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F5EE',
  },
  topToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7E2D5',
  },
  progressWrap: {
    flex: 1,
    gap: 5,
  },
  pageCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  fontControls: {
    flexDirection: 'row',
    gap: 6,
  },
  toolBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  toolBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  bookCard: {
    backgroundColor: '#FFFDF7',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7E2D5',
    overflow: 'hidden',
    ...Shadows.card,
  },
  illustration: {
    width: '100%',
    aspectRatio: 16 / 10,
    backgroundColor: '#E7E2D5',
  },
  bookBody: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  authorTag: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  storyText: {
    color: '#1E293B',
    fontWeight: '500',
  },
  ttsMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  speedGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  speedChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  speedChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  speedChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  speedChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  autoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  autoChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  autoChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E7E2D5',
  },
  navBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.35,
  },
  playBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Shadows.button,
  },
  playBtnActive: {
    backgroundColor: '#DC2626',
  },
  playBtnText: {
    ...Typography.bodyMedium,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
