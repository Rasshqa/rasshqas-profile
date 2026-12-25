import { randomUUID } from 'node:crypto';
import sharp, { type Metadata } from 'sharp';

export type UploadMode = 'item' | 'alpha' | 'asset';

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ALLOWED_UPLOAD_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
export const ALLOWED_SHARP_FORMATS = new Set(['png', 'jpeg', 'webp']);
export const THUMB_MAX_WIDTH = 300;
export const THUMB_TARGET_BYTES = 25_000;
export const HD_MAX_WIDTH = 1600;

const THUMB_QUALITY_STEPS = [76, 66, 56, 46, 36, 28, 20];
const THUMB_WIDTH_STEPS = [300, 260, 220, 180, 140];

export class UploadValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'UploadValidationError';
    this.status = status;
  }
}

export interface StorageConfig {
  url: string;
  serviceRoleKey: string;
  bucket: string;
}

export interface ProcessedItemImages {
  mode: 'item';
  imageBuffer: Buffer;
  imageContentType: 'image/webp';
  thumbBuffer: Buffer;
  thumbContentType: 'image/webp';
  thumbWidth: number;
  thumbQuality: number;
  thumbUnderTarget: boolean;
}

export interface ProcessedSingleImage {
  mode: 'alpha' | 'asset';
  imageBuffer: Buffer;
  imageContentType: 'image/webp';
  hasAlpha: boolean;
}

export type ProcessedUpload = ProcessedItemImages | ProcessedSingleImage;

export function normalizeUploadMode(raw: unknown): UploadMode {
  const mode = String(raw ?? 'item').trim().toLowerCase();
  if (mode === 'alpha') return 'alpha';
  if (mode === 'asset') return 'asset';
  return 'item';
}

export function getStorageConfig(envOverride?: Partial<StorageConfig>): StorageConfig | null {
  const url = (
    envOverride?.url ??
    import.meta.env?.SUPABASE_URL ??
    process.env.SUPABASE_URL ??
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  const serviceRoleKey = (
    envOverride?.serviceRoleKey ??
    import.meta.env?.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    ''
  ).trim();

  const bucket = (
    envOverride?.bucket ??
    import.meta.env?.SUPABASE_STORAGE_BUCKET ??
    process.env.SUPABASE_STORAGE_BUCKET ??
    'portfolio-media'
  )
    .trim()
    .replace(/^\/+|\/+$/g, '');

  if (
    !url ||
    !serviceRoleKey ||
    url.includes('[PROJECT-REF]') ||
    serviceRoleKey.includes('your-supabase-service-role-key')
  ) {
    return null;
  }

  return { url, serviceRoleKey, bucket: bucket || 'portfolio-media' };
}

function looksLikeTextOrMarkup(buffer: Buffer): boolean {
  const head = buffer.subarray(0, Math.min(256, buffer.length)).toString('utf8').trimStart().toLowerCase();
  return (
    head.startsWith('<svg') ||
    head.startsWith('<?xml') ||
    head.startsWith('<!doctype html') ||
    head.startsWith('<html') ||
    head.startsWith('<script')
  );
}

export async function validateUploadBuffer(opts: {
  buffer: Buffer;
  mimeType: string;
}): Promise<{ format: 'png' | 'jpeg' | 'webp'; hasAlpha: boolean }> {
  if (!opts.buffer || opts.buffer.length === 0) {
    throw new UploadValidationError('File gambar kosong.', 400);
  }

  if (opts.buffer.length > MAX_UPLOAD_BYTES) {
    throw new UploadValidationError('Ukuran file melebihi batas 8 MB.', 413);
  }

  const mime = opts.mimeType.trim().toLowerCase();
  if (!ALLOWED_UPLOAD_MIMES.has(mime)) {
    throw new UploadValidationError('Format file harus PNG, JPEG, atau WebP.', 415);
  }

  if (looksLikeTextOrMarkup(opts.buffer)) {
    throw new UploadValidationError('File SVG atau HTML tidak diizinkan.', 415);
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(opts.buffer).metadata();
  } catch {
    throw new UploadValidationError('File bukan gambar PNG, JPEG, atau WebP yang valid.', 415);
  }

  if (!metadata.format || !ALLOWED_SHARP_FORMATS.has(metadata.format)) {
    throw new UploadValidationError('Format konten gambar tidak didukung.', 415);
  }

  return {
    format: metadata.format as 'png' | 'jpeg' | 'webp',
    hasAlpha: Boolean(metadata.hasAlpha),
  };
}

export async function processUploadedImage(
  buffer: Buffer,
  mode: UploadMode,
): Promise<ProcessedUpload> {
  if (mode === 'alpha') {
    const output = await sharp(buffer)
      .rotate()
      .resize({ width: HD_MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer();
    const meta = await sharp(output).metadata();
    return {
      mode: 'alpha',
      imageBuffer: output,
      imageContentType: 'image/webp',
      hasAlpha: Boolean(meta.hasAlpha),
    };
  }

  const imageBuffer = await sharp(buffer)
    .rotate()
    .resize({ width: HD_MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();

  if (mode === 'asset') {
    const meta = await sharp(imageBuffer).metadata();
    return {
      mode: 'asset',
      imageBuffer,
      imageContentType: 'image/webp',
      hasAlpha: Boolean(meta.hasAlpha),
    };
  }

  let bestBuffer: Buffer | null = null;
  let bestWidth = THUMB_MAX_WIDTH;
  let bestQuality = THUMB_QUALITY_STEPS[THUMB_QUALITY_STEPS.length - 1];

  for (const width of THUMB_WIDTH_STEPS) {
    for (const quality of THUMB_QUALITY_STEPS) {
      const candidate = await sharp(buffer)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality })
        .toBuffer();

      bestBuffer = candidate;
      bestWidth = width;
      bestQuality = quality;

      if (candidate.byteLength < THUMB_TARGET_BYTES) {
        return {
          mode: 'item',
          imageBuffer,
          imageContentType: 'image/webp',
          thumbBuffer: candidate,
          thumbContentType: 'image/webp',
          thumbWidth: width,
          thumbQuality: quality,
          thumbUnderTarget: true,
        };
      }
    }
  }

  const finalThumb = bestBuffer!;
  return {
    mode: 'item',
    imageBuffer,
    imageContentType: 'image/webp',
    thumbBuffer: finalThumb,
    thumbContentType: 'image/webp',
    thumbWidth: bestWidth,
    thumbQuality: bestQuality,
    thumbUnderTarget: finalThumb.byteLength < THUMB_TARGET_BYTES,
  };
}

export function getOwnedStoragePublicPrefix(config: StorageConfig): string {
  return `${config.url}/storage/v1/object/public/${config.bucket}/`;
}

export function isOwnedStorageUrl(url: string | null | undefined, config?: StorageConfig | null): boolean {
  if (!url) return false;
  const resolved = config === undefined ? getStorageConfig() : config;
  if (!resolved) return false;
  return url.startsWith(getOwnedStoragePublicPrefix(resolved));
}

export async function uploadBufferToStorage(opts: {
  buffer: Buffer;
  contentType: string;
  objectPath: string;
  config?: StorageConfig;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const config = opts.config ?? getStorageConfig();
  if (!config) {
    throw new Error('SUPABASE_STORAGE_NOT_CONFIGURED');
  }

  const fetcher = opts.fetchImpl ?? fetch;
  const endpoint = `${config.url}/storage/v1/object/${config.bucket}/${opts.objectPath}`;
  const response = await fetcher(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.serviceRoleKey}`,
      apikey: config.serviceRoleKey,
      'Content-Type': opts.contentType,
      'x-upsert': 'true',
      'cache-control': '31536000',
    },
    body: new Uint8Array(opts.buffer),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`STORAGE_UPLOAD_FAILED:${response.status}:${details.slice(0, 200)}`);
  }

  return `${getOwnedStoragePublicPrefix(config)}${opts.objectPath}`;
}

export async function uploadProcessedMedia(
  processed: ProcessedUpload,
  opts?: { config?: StorageConfig; fetchImpl?: typeof fetch },
): Promise<{ imageUrl: string; thumbUrl: string | null; thumbBytes: number | null; thumbUnderTarget: boolean | null }> {
  const stamp = `${Date.now()}-${randomUUID().slice(0, 8)}`;

  if (processed.mode === 'item') {
    const imageUrl = await uploadBufferToStorage({
      buffer: processed.imageBuffer,
      contentType: processed.imageContentType,
      objectPath: `items/${stamp}-hd.webp`,
      config: opts?.config,
      fetchImpl: opts?.fetchImpl,
    });
    const thumbUrl = await uploadBufferToStorage({
      buffer: processed.thumbBuffer,
      contentType: processed.thumbContentType,
      objectPath: `items/${stamp}-thumb.webp`,
      config: opts?.config,
      fetchImpl: opts?.fetchImpl,
    });

    return {
      imageUrl,
      thumbUrl,
      thumbBytes: processed.thumbBuffer.byteLength,
      thumbUnderTarget: processed.thumbUnderTarget,
    };
  }

  const folder = processed.mode === 'alpha' ? 'hologram' : 'assets';
  const imageUrl = await uploadBufferToStorage({
    buffer: processed.imageBuffer,
    contentType: processed.imageContentType,
    objectPath: `${folder}/${stamp}.webp`,
    config: opts?.config,
    fetchImpl: opts?.fetchImpl,
  });

  return {
    imageUrl,
    thumbUrl: null,
    thumbBytes: null,
    thumbUnderTarget: null,
  };
}

export async function deleteOwnedStorageUrl(
  url: string | null | undefined,
  opts?: { config?: StorageConfig | null; fetchImpl?: typeof fetch },
): Promise<boolean> {
  const config = opts?.config === undefined ? getStorageConfig() : opts.config;
  if (!config || !url || !isOwnedStorageUrl(url, config)) {
    return false;
  }

  const objectPath = url.slice(getOwnedStoragePublicPrefix(config).length);
  if (!objectPath) return false;

  const fetcher = opts?.fetchImpl ?? fetch;
  try {
    const response = await fetcher(`${config.url}/storage/v1/object/${config.bucket}/${objectPath}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${config.serviceRoleKey}`,
        apikey: config.serviceRoleKey,
      },
    });
    return response.ok;
  } catch {
    return false;
  }
}
