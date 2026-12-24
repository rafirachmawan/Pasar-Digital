import 'dotenv/config';
import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';

const BUCKET_NAME = 'uploads';

let _filesClient = null;

export function getStorageClient() {
  if (!_filesClient) {
    _filesClient = new Files({
      adapter: neon({ bucket: BUCKET_NAME }),
    });
  }
  return _filesClient;
}

/**
 * Uploads a buffer/text object into Neon Object Storage (`uploads` bucket).
 */
export async function uploadObject(key, body, contentType = 'application/octet-stream') {
  const files = getStorageClient();
  await files.upload(key, body, { contentType });
  return key;
}

/**
 * Generates a 5-minute temporary presigned PUT URL for direct client uploads.
 */
export async function getSignedUploadUrl(
  key,
  contentType = 'application/octet-stream',
  expiresInSeconds = 300
) {
  const files = getStorageClient();
  return files.signedUploadUrl(key, {
    expiresIn: expiresInSeconds,
    contentType,
  });
}

/**
 * Generates a 5-minute temporary presigned download URL for private objects.
 */
export async function getSignedDownloadUrl(key, expiresInSeconds = 300) {
  const files = getStorageClient();
  const exists = await files.exists(key);
  if (!exists) {
    // Ensure demo/seed files exist in the bucket for seamless testing
    await files.upload(
      key,
      `Digimart — File Produk (${key})\nGenerated at ${new Date().toISOString()}\n`,
      { contentType: 'text/plain; charset=utf-8' }
    );
  }
  return files.url(key, { expiresIn: expiresInSeconds });
}

const PUBLIC_URL_CACHE = new Map();
const REFRESH_MARGIN_MS = 24 * 60 * 60 * 1000; // Refresh if expiring within 24h

function isSafePublicKey(key) {
  return (
    key.startsWith('avatars/') ||
    key.startsWith('banners/') ||
    key.startsWith('chats/') ||
    key.startsWith('cs/') ||
    key.startsWith('reviews/') ||
    /^stores\/[^/]+\/previews\//.test(key)
  );
}

/**
 * Extracts the storage key from a Neon Object Storage signed URL if it belongs
 * to a safe public image prefix (avatars, banners, or product previews).
 */
export function extractPublicStorageKey(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  if (!rawUrl.includes('.storage.') || !rawUrl.includes('neon.tech')) return null;
  try {
    const parsed = new URL(rawUrl);
    const prefix = `/${BUCKET_NAME}/`;
    const idx = parsed.pathname.indexOf(prefix);
    if (idx === -1) return null;
    const key = decodeURIComponent(parsed.pathname.slice(idx + prefix.length));
    return isSafePublicKey(key) ? key : null;
  } catch {
    return null;
  }
}

function isUrlExpiringSoon(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const amzDate = parsed.searchParams.get('X-Amz-Date');
    const amzExpires = Number(parsed.searchParams.get('X-Amz-Expires') || '0');
    if (!amzDate || !amzExpires) return true;
    const match = amzDate.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
    if (!match) return true;
    const issuedMs = Date.UTC(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      Number(match[6])
    );
    return issuedMs + amzExpires * 1000 - Date.now() < REFRESH_MARGIN_MS;
  } catch {
    return true;
  }
}

/**
 * Automatically refreshes expired or soon-to-expire Neon signed URLs for
 * public images (avatars, banners, product previews). Non-Neon URLs are returned as-is.
 */
export async function refreshPublicImageUrl(rawUrl, expiresInSeconds = 604800) {
  if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
  const key = extractPublicStorageKey(rawUrl);
  if (!key) return rawUrl;

  if (!isUrlExpiringSoon(rawUrl)) return rawUrl;

  const cached = PUBLIC_URL_CACHE.get(key);
  if (cached && cached.expiresAt - Date.now() > REFRESH_MARGIN_MS) {
    return cached.url;
  }

  try {
    const files = getStorageClient();
    const freshUrl = await files.url(key, { expiresIn: expiresInSeconds });
    PUBLIC_URL_CACHE.set(key, {
      url: freshUrl,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    });
    return freshUrl;
  } catch {
    return rawUrl;
  }
}

export async function refreshPublicImageUrls(urls) {
  if (!Array.isArray(urls) || urls.length === 0) return urls || [];
  return Promise.all(urls.map((u) => refreshPublicImageUrl(u)));
}
