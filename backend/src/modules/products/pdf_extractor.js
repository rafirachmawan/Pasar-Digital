/**
 * Ekstraksi teks cerita per halaman dari file PDF (teks asli) maupun gambar ilustrasi (OCR).
 * - Mode 1: pdfjs-dist (untuk PDF yang teksnya bisa di-select / copy)
 * - Mode 2: tesseract.js (lazy-loaded, untuk PDF/halaman bergambar yang teksnya menyatu di ilustrasi)
 */

export async function extractTextPagesFromPdf(pdfBuffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const uint8 = new Uint8Array(
    pdfBuffer instanceof Buffer
      ? pdfBuffer.buffer.slice(
          pdfBuffer.byteOffset,
          pdfBuffer.byteOffset + pdfBuffer.byteLength
        )
      : pdfBuffer
  );

  const loadingTask = pdfjs.getDocument({
    data: uint8,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0,
  });

  const doc = await loadingTask.promise;
  const pages = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    const lines = [];
    let currentLine = '';
    let lastY = null;

    for (const item of content.items) {
      if (!item || typeof item.str !== 'string') continue;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = item.str;
      } else {
        currentLine += (currentLine ? ' ' : '') + item.str;
      }
      if (y !== null) lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const pageText = lines
      .join(' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (pageText) {
      pages.push(pageText);
    }
  }

  return pages;
}

export async function extractTextPagesFromImages(base64List = [], lang = 'ind+eng') {
  const cleanList = Array.isArray(base64List)
    ? base64List
        .map((b) => String(b || '').replace(/^data:image\/\w+;base64,/, '').trim())
        .filter(Boolean)
        .slice(0, 10)
    : [];

  if (cleanList.length === 0) return [];

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(lang);
  const pages = [];

  try {
    for (const b64 of cleanList) {
      const buf = Buffer.from(b64, 'base64');
      const result = await worker.recognize(buf);
      const text = String(result?.data?.text || '')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join(' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
      if (text) pages.push(text);
    }
  } finally {
    await worker.terminate();
  }

  return pages;
}
