import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Speech from 'expo-speech';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { AppConfig } from '../../../core/config/appConfig';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { libraryApi } from '../api/libraryApi';

type Props = NativeStackScreenProps<RootStackParamList, 'StorybookReader'>;

const PdfWebView = WebView as unknown as React.ComponentType<
  Record<string, unknown>
>;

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

function buildPdfJsHtml(pdfUrl: string, initialPage: number): string {
  const safeUrl = JSON.stringify(pdfUrl);
  return `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=4, user-scalable=yes" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      min-height: 100%;
      background: #E2E8F0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-overflow-scrolling: touch;
    }
    #viewer {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      padding: 12px 10px 28px;
      width: fit-content;
      min-width: 100%;
    }
    .page-card {
      position: relative;
      background: #FFFFFF;
      border-radius: 6px;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.14);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .page-card canvas {
      display: block;
      width: 100%;
      height: auto;
    }
    .page-label {
      width: 100%;
      text-align: center;
      font-size: 11px;
      font-weight: 600;
      color: #64748B;
      padding: 6px 0;
      background: #F8FAFC;
      border-top: 1px solid #E2E8F0;
    }
    #status {
      font-size: 13px;
      font-weight: 600;
      color: #475569;
      text-align: center;
      padding: 36px 20px;
    }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="status">Memuat dokumen PDF...</div>
  <div id="viewer"></div>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    let pdfDoc = null;
    let currentZoom = 1;
    let baseWidth = Math.max(window.innerWidth - 20, 300);
    let pageCards = [];
    let currentReportedPage = ${initialPage};
    let scrollTimer = null;
    const viewer = document.getElementById('viewer');
    const statusEl = document.getElementById('status');

    function post(obj) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }

    function applyCardWidths() {
      const targetW = Math.round(baseWidth * currentZoom);
      pageCards.forEach(function(card) {
        card.style.width = targetW + 'px';
      });
    }

    function detectVisiblePage() {
      if (!pageCards.length) return;
      const viewMid = window.scrollY + window.innerHeight * 0.35;
      let bestPage = 1;
      for (let i = 0; i < pageCards.length; i++) {
        const el = pageCards[i];
        const top = el.offsetTop;
        const bottom = top + el.offsetHeight;
        if (viewMid >= top && viewMid <= bottom) {
          bestPage = i + 1;
          break;
        }
        if (top <= viewMid) bestPage = i + 1;
      }
      if (bestPage !== currentReportedPage) {
        currentReportedPage = bestPage;
        post({ type: 'pageChange', page: bestPage });
      }
    }

    window.addEventListener('scroll', function() {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(detectVisiblePage, 80);
    }, { passive: true });

    window.setZoom = function(zoom) {
      currentZoom = Math.min(Math.max(zoom, 0.75), 2.5);
      applyCardWidths();
    };

    window.scrollToPage = function(num) {
      if (!pageCards.length) return;
      const idx = Math.max(0, Math.min(pageCards.length - 1, num - 1));
      currentReportedPage = idx + 1;
      const el = pageCards[idx];
      if (el) {
        window.scrollTo({ top: Math.max(0, el.offsetTop - 8), behavior: 'smooth' });
      }
    };

    async function renderAllPages(doc) {
      const dpr = Math.min(window.devicePixelRatio || 2, 2.5);
      const targetRenderWidth = Math.max(baseWidth * dpr, 720);
      viewer.innerHTML = '';
      pageCards = [];

      for (let i = 1; i <= doc.numPages; i++) {
        const card = document.createElement('div');
        card.className = 'page-card';
        card.style.width = Math.round(baseWidth * currentZoom) + 'px';
        card.dataset.page = String(i);

        const canvas = document.createElement('canvas');
        const label = document.createElement('div');
        label.className = 'page-label';
        label.textContent = 'Halaman ' + i + ' dari ' + doc.numPages;

        card.appendChild(canvas);
        card.appendChild(label);
        viewer.appendChild(card);
        pageCards.push(card);
      }

      statusEl.style.display = 'none';

      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const vpBase = page.getViewport({ scale: 1 });
        const scale = targetRenderWidth / vpBase.width;
        const viewport = page.getViewport({ scale });
        const canvas = pageCards[i - 1].querySelector('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (i === 1) {
          post({ type: 'rendered', page: 1, numPages: doc.numPages });
        }
      }

      if (${initialPage} > 1) {
        window.scrollToPage(${initialPage});
      }
    }

    pdfjsLib.getDocument(${safeUrl}).promise.then(function(doc) {
      pdfDoc = doc;
      post({ type: 'loaded', numPages: doc.numPages });
      return renderAllPages(doc);
    }).catch(function(err) {
      statusEl.textContent = 'PDF tidak dapat ditampilkan di dalam aplikasi.';
      post({ type: 'error', message: String(err) });
    });
  </script>
</body>
</html>`;
}

export function StorybookReaderScreen({ route, navigation }: Props) {
  const { productId, title, storyContent, previewUrls = [], storeName } = route.params;
  const token = useAuthStore((s) => s.token);
  const pages = useMemo(() => splitStoryPages(storyContent), [storyContent]);

  const pdfStreamUrl =
    productId && token && Platform.OS !== 'web'
      ? `${AppConfig.baseUrl}/entitlements/${encodeURIComponent(productId)}/pdf-stream?token=${encodeURIComponent(token)}`
      : null;

  const [viewMode, setViewMode] = useState<'pdf' | 'story'>(
    pdfStreamUrl ? 'pdf' : 'story'
  );
  const [pdfZoom, setPdfZoom] = useState(1);
  const [pageIdx, setPageIdx] = useState(0);
  const [pdfPageCount, setPdfPageCount] = useState<number>(0);
  const [pdfFailed, setPdfFailed] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [speechRate, setSpeechRate] = useState(0.95);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isOpeningPdf, setIsOpeningPdf] = useState(false);
  const [indonesianVoiceId, setIndonesianVoiceId] = useState<string | undefined>(undefined);
  const [hasIndonesianVoice, setHasIndonesianVoice] = useState<boolean | null>(null);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);

  const webViewRef = useRef<{ injectJavaScript: (js: string) => void } | null>(null);
  const autoAdvanceRef = useRef(autoAdvance);
  const mountedRef = useRef(true);
  const boundaryFiredRef = useRef(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollFromWebViewRef = useRef(false);
  const pulseAnim = useRef(new Animated.Value(0)).current;

  const showPdfMode = Boolean(pdfStreamUrl && !pdfFailed && viewMode === 'pdf');
  const totalPages = Math.max(pages.length, pdfPageCount, 1);
  const currentPageText = pages[pageIdx] || '';

  const wordTokens = useMemo(() => {
    const words: { word: string; start: number; end: number }[] = [];
    const regex = /\S+/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(currentPageText)) !== null) {
      words.push({
        word: match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    }
    return words;
  }, [currentPageText]);

  useEffect(() => {
    autoAdvanceRef.current = autoAdvance;
  }, [autoAdvance]);

  useEffect(() => {
    navigation.setOptions({ title: title || 'Storybook' });
  }, [navigation, title]);

  // Animated glow pulse when TTS is reading
  useEffect(() => {
    if (!isSpeaking) {
      pulseAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isSpeaking, pulseAnim]);

  // Pick Indonesian voice explicitly
  useEffect(() => {
    let active = true;
    Speech.getAvailableVoicesAsync()
      .then((voices) => {
        if (!active) return;
        const idVoices = voices.filter((v) => {
          const lang = String(v.language || '').toLowerCase();
          return (
            lang === 'id-id' ||
            lang === 'in-id' ||
            lang.startsWith('id-') ||
            lang.startsWith('id_') ||
            lang === 'id' ||
            lang.includes('indonesia')
          );
        });
        if (idVoices.length > 0) {
          const best =
            idVoices.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ||
            idVoices[0];
          setIndonesianVoiceId(best.identifier);
          setHasIndonesianVoice(true);
        } else {
          setHasIndonesianVoice(false);
        }
      })
      .catch(() => {
        if (active) setHasIndonesianVoice(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync PDF page in WebView when pageIdx changes programmatically (button / TTS)
  useEffect(() => {
    if (scrollFromWebViewRef.current) {
      scrollFromWebViewRef.current = false;
      return;
    }
    if (pdfStreamUrl && !pdfFailed && viewMode === 'pdf') {
      webViewRef.current?.injectJavaScript(
        `if (window.scrollToPage) { window.scrollToPage(${pageIdx + 1}); } true;`
      );
    }
  }, [pageIdx, pdfStreamUrl, pdfFailed, viewMode]);

  // Sync PDF zoom level
  useEffect(() => {
    if (pdfStreamUrl && !pdfFailed && viewMode === 'pdf') {
      webViewRef.current?.injectJavaScript(
        `if (window.setZoom) { window.setZoom(${pdfZoom}); } true;`
      );
    }
  }, [pdfZoom, pdfStreamUrl, pdfFailed, viewMode]);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current) {
      clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    clearFallbackTimer();
    Speech.stop();
    if (mountedRef.current) {
      setIsSpeaking(false);
      setActiveWordIdx(-1);
    }
  }, [clearFallbackTimer]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearFallbackTimer();
      Speech.stop();
    };
  }, [clearFallbackTimer]);

  const speakPage = useCallback(
    (targetIdx: number) => {
      const content = pages[targetIdx];
      if (!content) return;
      clearFallbackTimer();
      Speech.stop();
      boundaryFiredRef.current = false;
      setActiveWordIdx(0);
      setIsSpeaking(true);

      // Compute tokens for targetIdx
      const tokens: { start: number; end: number }[] = [];
      const rx = /\S+/g;
      let m: RegExpExecArray | null;
      while ((m = rx.exec(content)) !== null) {
        tokens.push({ start: m.index, end: m.index + m[0].length });
      }

      // Smooth fallback word highlighter if device TTS doesn't emit onBoundary
      const msPerWord = Math.max(240, Math.round(410 / Math.max(speechRate, 0.5)));
      let simIdx = 0;
      fallbackTimerRef.current = setInterval(() => {
        if (boundaryFiredRef.current || !mountedRef.current) {
          clearFallbackTimer();
          return;
        }
        simIdx += 1;
        if (simIdx < tokens.length) {
          setActiveWordIdx(simIdx);
        } else {
          clearFallbackTimer();
        }
      }, msPerWord);

      Speech.speak(content, {
        language: 'id-ID',
        voice: indonesianVoiceId,
        rate: speechRate,
        pitch: 1.0,
        onBoundary: (evt: { charIndex?: number }) => {
          if (!mountedRef.current) return;
          boundaryFiredRef.current = true;
          clearFallbackTimer();
          const ci = typeof evt?.charIndex === 'number' ? evt.charIndex : -1;
          if (ci >= 0) {
            const idx = tokens.findIndex((t) => ci >= t.start && ci < t.end);
            if (idx >= 0) setActiveWordIdx(idx);
          }
        },
        onDone: () => {
          clearFallbackTimer();
          if (!mountedRef.current) return;
          if (autoAdvanceRef.current && targetIdx < totalPages - 1) {
            const next = targetIdx + 1;
            setPageIdx(next);
            setActiveWordIdx(-1);
            setTimeout(() => {
              if (mountedRef.current && pages[next]) {
                speakPage(next);
              } else if (mountedRef.current) {
                setIsSpeaking(false);
              }
            }, 500);
          } else {
            setIsSpeaking(false);
            setActiveWordIdx(-1);
          }
        },
        onStopped: () => {
          clearFallbackTimer();
          if (mountedRef.current) {
            setIsSpeaking(false);
            setActiveWordIdx(-1);
          }
        },
        onError: () => {
          clearFallbackTimer();
          if (mountedRef.current) {
            setIsSpeaking(false);
            setActiveWordIdx(-1);
          }
        },
      });
    },
    [pages, speechRate, indonesianVoiceId, totalPages, clearFallbackTimer]
  );

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    if (pages.length === 0) {
      Alert.alert(
        'Teks Suara Belum Tersedia',
        'Produk ini berupa PDF tanpa teks cerita untuk dibacakan oleh suara TTS.'
      );
      return;
    }
    if (hasIndonesianVoice === false) {
      Alert.alert(
        'Suara Bahasa Indonesia Belum Terpasang',
        'Aktifkan data suara "Bahasa Indonesia" di pengaturan HP: Setelan → Aksesibilitas → Text-to-speech → Bahasa Indonesia.'
      );
    }
    speakPage(pageIdx);
  };

  const handleOpenExternalPdf = async () => {
    if (!productId) return;
    setIsOpeningPdf(true);
    try {
      const info = await libraryApi.requestSignedUrl(productId);
      await Linking.openURL(info.signed_url);
    } catch (err) {
      Alert.alert(
        'Gagal Membuka PDF',
        err instanceof Error ? err.message : 'File PDF tidak dapat dibuka.'
      );
    } finally {
      setIsOpeningPdf(false);
    }
  };

  const goToPage = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= totalPages) return;
    stopSpeech();
    setPageIdx(nextIdx);
  };

  const fallbackImage =
    previewUrls.length > 0 ? previewUrls[pageIdx % previewUrls.length] : null;
  const progressPct = Math.round(((pageIdx + 1) / totalPages) * 100);

  const animatedBorderColor = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#93C5FD', '#2563EB'],
  });
  const animatedBgColor = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#FFFDF7', '#EFF6FF'],
  });

  const pdfHtml = useMemo(
    () => (pdfStreamUrl ? buildPdfJsHtml(pdfStreamUrl, pageIdx + 1) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pdfStreamUrl]
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, showPdfMode && styles.safeAreaPdf]}
      edges={['bottom']}
    >
      {/* Top Toolbar */}
      <View style={styles.topToolbar}>
        <View style={styles.progressWrap}>
          <Text style={styles.pageCounter} numberOfLines={1}>
            Hal. {pageIdx + 1} / {totalPages}
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>
        </View>

        <View style={styles.fontControls}>
          {pdfStreamUrl && !pdfFailed ? (
            <View style={styles.modeSwitch}>
              <Pressable
                onPress={() => setViewMode('pdf')}
                style={[
                  styles.modeBtn,
                  viewMode === 'pdf' && styles.modeBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    viewMode === 'pdf' && styles.modeBtnTextActive,
                  ]}
                >
                  PDF
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setViewMode('story')}
                style={[
                  styles.modeBtn,
                  viewMode === 'story' && styles.modeBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    viewMode === 'story' && styles.modeBtnTextActive,
                  ]}
                >
                  Teks
                </Text>
              </Pressable>
            </View>
          ) : null}

          {showPdfMode ? (
            <>
              <Pressable
                onPress={() => setPdfZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                style={styles.toolBtn}
              >
                <Ionicons name="remove" size={14} color={Colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => setPdfZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                style={styles.toolBtn}
              >
                <Ionicons name="add" size={14} color={Colors.textPrimary} />
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                onPress={() => setFontSize((s) => Math.max(13, s - 2))}
                style={styles.toolBtn}
              >
                <Text style={styles.toolBtnText}>A-</Text>
              </Pressable>
              <Pressable
                onPress={() => setFontSize((s) => Math.min(22, s + 2))}
                style={styles.toolBtn}
              >
                <Text style={styles.toolBtnText}>A+</Text>
              </Pressable>
            </>
          )}

          {productId ? (
            <Pressable
              onPress={() => void handleOpenExternalPdf()}
              disabled={isOpeningPdf}
              style={[styles.toolBtn, styles.pdfToolBtn]}
            >
              {isOpeningPdf ? (
                <ActivityIndicator size={12} color={Colors.primary} />
              ) : (
                <Ionicons
                  name="download-outline"
                  size={15}
                  color={Colors.primaryDark}
                />
              )}
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* FULL-SCREEN IN-APP PDF READER */}
      {showPdfMode ? (
        <View style={styles.fullPdfWrap}>
          <PdfWebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: pdfHtml }}
            javaScriptEnabled
            domStorageEnabled
            mixedContentMode="always"
            scrollEnabled
            nestedScrollEnabled
            showsVerticalScrollIndicator
            scalesPageToFit={false}
            style={styles.fullPdfWebView}
            onMessage={(event: { nativeEvent: { data: string } }) => {
              try {
                const msg = JSON.parse(event.nativeEvent.data);
                if (msg.type === 'loaded' && msg.numPages) {
                  setPdfPageCount(Number(msg.numPages));
                } else if (msg.type === 'pageChange' && msg.page) {
                  const nextIdx = Math.max(0, Number(msg.page) - 1);
                  if (nextIdx !== pageIdx) {
                    scrollFromWebViewRef.current = true;
                    setPageIdx(nextIdx);
                  }
                } else if (msg.type === 'error') {
                  setPdfFailed(true);
                  setViewMode('story');
                }
              } catch {
                // ignore
              }
            }}
            onError={() => {
              setPdfFailed(true);
              setViewMode('story');
            }}
          />

          {/* Compact floating caption while TTS is reading aloud */}
          {isSpeaking && currentPageText ? (
            <Animated.View
              style={[
                styles.floatingCaption,
                { borderColor: animatedBorderColor },
              ]}
            >
              <View style={styles.readingLiveBadge}>
                <Ionicons name="volume-high" size={12} color="#FFFFFF" />
                <Text style={styles.readingLiveText}>Hal. {pageIdx + 1}</Text>
              </View>
              <Text style={styles.floatingCaptionText} numberOfLines={2}>
                {wordTokens.map((tok, i) => (
                  <Text
                    key={`cap-${pageIdx}-${i}`}
                    style={
                      i === activeWordIdx ? styles.activeWordHighlight : undefined
                    }
                  >
                    {tok.word}
                    {i < wordTokens.length - 1 ? ' ' : ''}
                  </Text>
                ))}
              </Text>
            </Animated.View>
          ) : null}
        </View>
      ) : (
        /* STORYBOOK TEXT + TTS CARD MODE */
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.bookCard}>
            {fallbackImage ? (
              <View style={styles.pdfViewerWrap}>
                <Image
                  source={{ uri: fallbackImage }}
                  style={styles.illustration}
                  resizeMode="cover"
                />
              </View>
            ) : null}

            <Animated.View
              style={[
                styles.readingArea,
                isSpeaking && {
                  borderColor: animatedBorderColor,
                  backgroundColor: animatedBgColor,
                },
              ]}
            >
              <View style={styles.readingHeaderRow}>
                <Text style={styles.authorTag}>
                  {storeName || 'STORYBOOK DIGIMART'}
                </Text>
                {isSpeaking ? (
                  <View style={styles.readingLiveBadge}>
                    <Ionicons name="volume-high" size={12} color="#FFFFFF" />
                    <Text style={styles.readingLiveText}>Sedang Membaca...</Text>
                  </View>
                ) : (
                  <Text style={styles.voiceHintText}>
                    Suara: Bahasa Indonesia
                  </Text>
                )}
              </View>

              <Text
                style={[
                  styles.storyText,
                  { fontSize, lineHeight: Math.round(fontSize * 1.65) },
                ]}
              >
                {wordTokens.length > 0
                  ? wordTokens.map((tok, i) => {
                      const isActive = isSpeaking && i === activeWordIdx;
                      return (
                        <Text
                          key={`${pageIdx}-${i}`}
                          style={
                            isActive ? styles.activeWordHighlight : undefined
                          }
                        >
                          {tok.word}
                          {i < wordTokens.length - 1 ? ' ' : ''}
                        </Text>
                      );
                    })
                  : 'Teks cerita belum tersedia untuk halaman ini.'}
              </Text>
            </Animated.View>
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
              style={[styles.autoChip, autoAdvance && styles.autoChipActive]}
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
      )}

      {/* Bottom Audio & Page Controls */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={() => goToPage(pageIdx - 1)}
          disabled={pageIdx === 0}
          style={[styles.navBtn, pageIdx === 0 && styles.navBtnDisabled]}
        >
          <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
        </Pressable>

        {pages.length > 0 ? (
          <Pressable
            onPress={handleToggleSpeech}
            style={[styles.playBtn, isSpeaking && styles.playBtnActive]}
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
        ) : (
          <View style={styles.pageCenterPill}>
            <Text style={styles.pageCenterText}>
              Halaman {pageIdx + 1} dari {totalPages}
            </Text>
          </View>
        )}

        <Pressable
          onPress={() => goToPage(pageIdx + 1)}
          disabled={pageIdx >= totalPages - 1}
          style={[
            styles.navBtn,
            pageIdx >= totalPages - 1 && styles.navBtnDisabled,
          ]}
        >
          <Ionicons name="chevron-forward" size={20} color={Colors.textPrimary} />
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
  safeAreaPdf: {
    backgroundColor: '#E2E8F0',
  },
  topToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  progressWrap: {
    flex: 1,
    minWidth: 72,
    gap: 4,
  },
  pageCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  progressTrack: {
    height: 5,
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
    alignItems: 'center',
    gap: 6,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modeBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modeBtnActive: {
    backgroundColor: Colors.primary,
  },
  modeBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  toolBtn: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfToolBtn: {
    backgroundColor: Colors.primaryLight,
    borderColor: '#BFDBFE',
  },
  toolBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fullPdfWrap: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  fullPdfWebView: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
  floatingCaption: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...Shadows.card,
  },
  floatingCaptionText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#0F172A',
    fontWeight: '600',
  },
  pageCenterPill: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageCenterText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  scrollContent: {
    padding: Spacing.md,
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
  pdfViewerWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: '#FFFDF7',
    borderBottomWidth: 1,
    borderBottomColor: '#E7E2D5',
  },
  pdfWebView: {
    flex: 1,
    backgroundColor: '#FFFDF7',
  },
  illustration: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E7E2D5',
  },
  readingArea: {
    margin: Spacing.md,
    padding: Spacing.md,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#EFECE3',
    backgroundColor: '#FFFDF7',
    gap: Spacing.sm,
  },
  readingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  authorTag: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  readingLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  readingLiveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  voiceHintText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
  },
  storyText: {
    color: '#1E293B',
    fontWeight: '500',
  },
  activeWordHighlight: {
    backgroundColor: '#FEF08A',
    color: '#1E3A8A',
    fontWeight: '800',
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
