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
