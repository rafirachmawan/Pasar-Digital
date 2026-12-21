import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import Svg, { Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { AppConfig } from '../../../core/config/appConfig';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../../core/theme';
import { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuthStore } from '../../auth/hooks/useAuthStore';
import { libraryApi } from '../api/libraryApi';

type Props = NativeStackScreenProps<RootStackParamList, 'WorksheetCanvas'>;

const PdfWebView = WebView as unknown as React.ComponentType<
  Record<string, unknown>
>;

function buildWorksheetPdfHtml(pdfUrl: string, initialPage: number): string {
  const safeUrl = JSON.stringify(pdfUrl);
  return `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #FFFFFF; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    canvas { max-width: 100%; max-height: 100%; width: auto; height: auto; display: block; }
    #status { font-family: sans-serif; font-size: 13px; color: #64748B; text-align: center; padding: 16px; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="status">Memuat lembar worksheet PDF...</div>
  <canvas id="pdfCanvas" style="display:none;"></canvas>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    let pdfDoc = null;
    let rendering = false;
    let pendingPage = null;
    const canvas = document.getElementById('pdfCanvas');
    const ctx = canvas.getContext('2d');
    const statusEl = document.getElementById('status');

    function post(obj) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }

    async function renderPage(num) {
      if (!pdfDoc) { pendingPage = num; return; }
      if (num < 1) num = 1;
      if (num > pdfDoc.numPages) num = pdfDoc.numPages;
      if (rendering) { pendingPage = num; return; }
      rendering = true;
      try {
        const page = await pdfDoc.getPage(num);
        const vpBase = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(window.innerWidth * 2, 720);
        const scale = targetWidth / vpBase.width;
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: ctx, viewport }).promise;
        statusEl.style.display = 'none';
        canvas.style.display = 'block';
        post({ type: 'rendered', page: num, numPages: pdfDoc.numPages });
      } catch (e) {
        statusEl.textContent = 'Worksheet PDF gagal ditampilkan.';
        post({ type: 'error', message: String(e) });
      } finally {
        rendering = false;
        if (pendingPage !== null && pendingPage !== num) {
          const next = pendingPage;
          pendingPage = null;
          renderPage(next);
        }
      }
    }

    window.renderPage = renderPage;

    pdfjsLib.getDocument(${safeUrl}).promise.then(function(doc) {
      pdfDoc = doc;
      post({ type: 'loaded', numPages: doc.numPages });
      renderPage(pendingPage || ${initialPage});
      pendingPage = null;
    }).catch(function(err) {
      // Fallback: render directly as image if the uploaded worksheet is a JPEG/PNG/WEBP
      const img = document.createElement('img');
      img.style.maxWidth = '100%';
      img.style.maxHeight = '100%';
      img.style.width = 'auto';
      img.style.height = 'auto';
      img.style.objectFit = 'contain';
      img.style.display = 'block';
      img.onload = function() {
        statusEl.style.display = 'none';
        post({ type: 'loaded', numPages: 1 });
      };
      img.onerror = function() {
        statusEl.textContent = 'File worksheet gagal ditampilkan.';
        post({ type: 'error', message: String(err) });
      };
      img.src = ${safeUrl};
      document.body.appendChild(img);
    });
  </script>
</body>
</html>`;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  id: string;
  color: string;
  width: number;
  points: Point[];
  d: string;
}

const PEN_COLORS = ['#1E293B', '#2563EB', '#EF4444', '#16A34A', '#F59E0B'];
const BRUSH_SIZES = [
  { label: 'Tipis', value: 3 },
  { label: 'Sedang', value: 6 },
  { label: 'Tebal', value: 11 },
];

function buildPathD(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${(p.y + 0.1).toFixed(1)}`;
  }
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

function isNearStroke(stroke: Stroke, x: number, y: number, radius = 18): boolean {
  const r2 = (radius + stroke.width) ** 2;
  for (let i = 0; i < stroke.points.length; i += 1) {
    const dx = stroke.points[i].x - x;
    const dy = stroke.points[i].y - y;
    if (dx * dx + dy * dy <= r2) return true;
  }
  return false;
}

export function WorksheetCanvasScreen({ route }: Props) {
  const { productId, title, previewUrls = [] } = route.params;
  const token = useAuthStore((s) => s.token);
  const pageImages = previewUrls.length > 0 ? previewUrls : [''];

  const [pageIdx, setPageIdx] = useState(0);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [pdfFailed, setPdfFailed] = useState(false);
  const [strokesByPage, setStrokesByPage] = useState<Record<number, Stroke[]>>({});
  const [activeStroke, setActiveStroke] = useState<Stroke | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState(PEN_COLORS[1]);
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].value);
  const [isDownloading, setIsDownloading] = useState(false);

  const webViewRef = useRef<{ injectJavaScript: (js: string) => void } | null>(null);
  const pdfStreamUrl =
    productId && token && Platform.OS !== 'web'
      ? `${AppConfig.baseUrl}/entitlements/${encodeURIComponent(productId)}/pdf-stream?token=${encodeURIComponent(token)}`
      : null;
  const usePdfProduct = Boolean(pdfStreamUrl && !pdfFailed);
  const totalPages = usePdfProduct
    ? Math.max(pdfPageCount, 1)
    : pageImages.length;

  const pdfHtml = useMemo(
    () => (pdfStreamUrl ? buildWorksheetPdfHtml(pdfStreamUrl, pageIdx + 1) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pdfStreamUrl]
  );

  React.useEffect(() => {
    if (usePdfProduct) {
      webViewRef.current?.injectJavaScript(
        `if (window.renderPage) { window.renderPage(${pageIdx + 1}); } true;`
      );
    }
  }, [pageIdx, usePdfProduct]);

  const toolRef = useRef(tool);
  const colorRef = useRef(penColor);
  const sizeRef = useRef(brushSize);
  const pageRef = useRef(pageIdx);
  const currentPointsRef = useRef<Point[]>([]);

  toolRef.current = tool;
  colorRef.current = penColor;
  sizeRef.current = brushSize;
  pageRef.current = pageIdx;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          if (toolRef.current === 'eraser') {
            const pIdx = pageRef.current;
            setStrokesByPage((prev) => ({
              ...prev,
              [pIdx]: (prev[pIdx] || []).filter(
                (s) => !isNearStroke(s, locationX, locationY)
              ),
            }));
            return;
          }
          const pt = { x: locationX, y: locationY };
          currentPointsRef.current = [pt];
          setActiveStroke({
            id: `st_${Date.now()}`,
            color: colorRef.current,
            width: sizeRef.current,
            points: [pt],
            d: buildPathD([pt]),
          });
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          if (toolRef.current === 'eraser') {
            const pIdx = pageRef.current;
            setStrokesByPage((prev) => ({
              ...prev,
              [pIdx]: (prev[pIdx] || []).filter(
                (s) => !isNearStroke(s, locationX, locationY)
              ),
            }));
            return;
          }
          const nextPt = { x: locationX, y: locationY };
          currentPointsRef.current = [...currentPointsRef.current, nextPt];
          const pts = currentPointsRef.current;
          setActiveStroke({
            id: `st_active`,
            color: colorRef.current,
            width: sizeRef.current,
            points: pts,
            d: buildPathD(pts),
          });
        },
        onPanResponderRelease: () => {
          if (toolRef.current === 'eraser') return;
          const pts = currentPointsRef.current;
          if (pts.length > 0) {
            const finished: Stroke = {
              id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              color: colorRef.current,
              width: sizeRef.current,
              points: pts,
              d: buildPathD(pts),
            };
            const pIdx = pageRef.current;
            setStrokesByPage((prev) => ({
              ...prev,
              [pIdx]: [...(prev[pIdx] || []), finished],
            }));
          }
          currentPointsRef.current = [];
          setActiveStroke(null);
        },
        onPanResponderTerminate: () => {
          currentPointsRef.current = [];
          setActiveStroke(null);
        },
      }),
    []
  );

  const pageStrokes = strokesByPage[pageIdx] || [];

  const handleUndo = () => {
    setStrokesByPage((prev) => {
      const list = prev[pageIdx] || [];
      if (list.length === 0) return prev;
      return { ...prev, [pageIdx]: list.slice(0, -1) };
    });
  };

  const handleReset = () => {
    if (pageStrokes.length === 0) return;
    Alert.alert(
      'Reset Halaman?',
      'Semua coretan pada halaman ini akan dihapus.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus Semua',
          style: 'destructive',
          onPress: () =>
            setStrokesByPage((prev) => ({ ...prev, [pageIdx]: [] })),
        },
      ]
    );
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const info = await libraryApi.requestSignedUrl(productId);
      if (Platform.OS === 'web') {
        await Linking.openURL(info.signed_url);
        return;
      }
      const ext = (info.file_format || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
      const safeName = title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
      const targetUri = `${(FileSystem as unknown as { documentDirectory: string }).documentDirectory}${safeName}.${ext}`;
      const result = await FileSystem.downloadAsync(info.signed_url, targetUri);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(result.uri);
      } else {
        Alert.alert('Unduhan Selesai', `File tersimpan di:\n${result.uri}`);
      }
    } catch (err) {
      Alert.alert(
        'Gagal Mengunduh',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunduh worksheet'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const currentImage = pageImages[pageIdx];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* Top Action Bar */}
      <View style={styles.topBar}>
        <View style={styles.modeGroup}>
          <Pressable
            onPress={() => setTool('pen')}
            style={[styles.modeBtn, tool === 'pen' && styles.modeBtnActive]}
          >
            <Ionicons
              name="pencil"
              size={15}
              color={tool === 'pen' ? '#FFFFFF' : Colors.textPrimary}
            />
            <Text
              style={[
                styles.modeBtnText,
                tool === 'pen' && styles.modeBtnTextActive,
              ]}
            >
              Oret
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setTool('eraser')}
            style={[styles.modeBtn, tool === 'eraser' && styles.modeBtnEraser]}
          >
            <Ionicons
              name="backspace-outline"
              size={15}
              color={tool === 'eraser' ? '#FFFFFF' : Colors.textPrimary}
            />
            <Text
              style={[
                styles.modeBtnText,
                tool === 'eraser' && styles.modeBtnTextActive,
              ]}
            >
              Hapus
            </Text>
          </Pressable>
        </View>

        <View style={styles.utilGroup}>
          <Pressable
            onPress={handleUndo}
            disabled={pageStrokes.length === 0}
            style={[
              styles.iconActionBtn,
              pageStrokes.length === 0 && styles.disabledBtn,
            ]}
            accessibilityLabel="Undo"
          >
            <Ionicons name="arrow-undo-outline" size={18} color={Colors.textPrimary} />
          </Pressable>

          <Pressable
            onPress={handleReset}
            disabled={pageStrokes.length === 0}
            style={[
              styles.iconActionBtn,
              styles.resetBtn,
              pageStrokes.length === 0 && styles.disabledBtn,
            ]}
            accessibilityLabel="Reset Halaman"
          >
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
          </Pressable>

          <Pressable
            onPress={() => void handleDownload()}
            disabled={isDownloading}
            style={styles.downloadBtn}
            accessibilityLabel="Download File Worksheet"
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="download-outline" size={16} color="#FFFFFF" />
                <Text style={styles.downloadBtnText}>Unduh</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {/* Canvas Area */}
      <View style={styles.canvasOuter}>
        <View style={styles.canvasSheet} {...panResponder.panHandlers}>
          {usePdfProduct ? (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <PdfWebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html: pdfHtml }}
                javaScriptEnabled
                domStorageEnabled
                mixedContentMode="always"
                scrollEnabled={false}
                style={{ flex: 1, backgroundColor: '#FFFFFF' }}
                onMessage={(event: { nativeEvent: { data: string } }) => {
                  try {
                    const msg = JSON.parse(event.nativeEvent.data);
                    if (msg.type === 'loaded' && msg.numPages) {
                      setPdfPageCount(Number(msg.numPages));
                    } else if (msg.type === 'error') {
                      setPdfFailed(true);
                    }
                  } catch {
                    // ignore
                  }
                }}
                onError={() => setPdfFailed(true)}
              />
            </View>
          ) : currentImage ? (
            <Image
              source={{ uri: currentImage }}
              style={styles.worksheetImg}
              resizeMode="contain"
              pointerEvents="none"
            />
          ) : (
            <View style={styles.blankHint} pointerEvents="none">
              <Ionicons
                name="document-text-outline"
                size={36}
                color="#CBD5E1"
              />
              <Text style={styles.blankHintText}>
                Mulai mencoret worksheet di area ini
              </Text>
            </View>
          )}

          <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
            {pageStrokes.map((st) => (
              <Path
                key={st.id}
                d={st.d}
                stroke={st.color}
                strokeWidth={st.width}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {activeStroke ? (
              <Path
                d={activeStroke.d}
                stroke={activeStroke.color}
                strokeWidth={activeStroke.width}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
          </Svg>
        </View>
      </View>

      {/* Bottom Colors, Brush Size & Pagination */}
      <View style={styles.bottomBar}>
        <View style={styles.paletteRow}>
          <View style={styles.colorsWrap}>
            {PEN_COLORS.map((c) => {
              const active = tool === 'pen' && penColor === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    setTool('pen');
                    setPenColor(c);
                  }}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    active && styles.colorDotActive,
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.sizesWrap}>
            {BRUSH_SIZES.map((b) => {
              const active = brushSize === b.value;
              return (
                <Pressable
                  key={b.label}
                  onPress={() => {
                    setTool('pen');
                    setBrushSize(b.value);
                  }}
                  style={[styles.sizeChip, active && styles.sizeChipActive]}
                >
                  <Text
                    style={[
                      styles.sizeChipText,
                      active && styles.sizeChipTextActive,
                    ]}
                  >
                    {b.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {totalPages > 1 ? (
          <View style={styles.pagerRow}>
            <Pressable
              onPress={() => setPageIdx((p) => Math.max(0, p - 1))}
              disabled={pageIdx === 0}
              style={[styles.pagerBtn, pageIdx === 0 && styles.disabledBtn]}
            >
              <Ionicons name="chevron-back" size={16} color={Colors.textPrimary} />
              <Text style={styles.pagerBtnText}>Sebelumnya</Text>
            </Pressable>
            <Text style={styles.pagerText}>
              Hal {pageIdx + 1} / {totalPages}
            </Text>
            <Pressable
              onPress={() =>
                setPageIdx((p) => Math.min(totalPages - 1, p + 1))
              }
              disabled={pageIdx >= totalPages - 1}
              style={[
                styles.pagerBtn,
                pageIdx >= totalPages - 1 && styles.disabledBtn,
              ]}
            >
              <Text style={styles.pagerBtnText}>Berikutnya</Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.textPrimary}
              />
            </Pressable>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  topBar: {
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
  modeGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modeBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modeBtnEraser: {
    backgroundColor: '#F97316',
    borderColor: '#F97316',
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  utilGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: Colors.success,
  },
  downloadBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  disabledBtn: {
    opacity: 0.4,
  },
  canvasOuter: {
    flex: 1,
    padding: Spacing.md,
  },
  canvasSheet: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    ...Shadows.card,
  },
  worksheetImg: {
    width: '100%',
    height: '100%',
  },
  blankHint: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  blankHintText: {
    ...Typography.caption,
    color: '#94A3B8',
  },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  paletteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  colorsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorDotActive: {
    borderColor: '#0F172A',
    transform: [{ scale: 1.15 }],
  },
  sizesWrap: {
    flexDirection: 'row',
    gap: 5,
  },
  sizeChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sizeChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  sizeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  sizeChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  pagerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: Spacing.xs,
  },
  pagerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  pagerBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  pagerText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
