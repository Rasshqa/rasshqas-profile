import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import {
  MAX_UPLOAD_BYTES,
  THUMB_MAX_WIDTH,
  THUMB_TARGET_BYTES,
  UploadValidationError,
  deleteOwnedStorageUrl,
  isOwnedBlobUrl,
  isOwnedStorageUrl,
  processUploadedImage,
  validateUploadBuffer,
  type StorageConfig,
} from '../src/lib/media-upload';

async function createSamplePng(width: number, height: number, alpha = false): Promise<Buffer> {
  const channels = alpha ? 4 : 3;
  const raw = Buffer.alloc(width * height * channels);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * channels;
      raw[idx] = Math.floor((x / width) * 255);
      raw[idx + 1] = Math.floor((y / height) * 200);
      raw[idx + 2] = 110;
      if (alpha) {
        // Transparent outer border, opaque center cutout
        const inCenter = x > width * 0.25 && x < width * 0.75 && y > height * 0.2 && y < height * 0.8;
        raw[idx + 3] = inCenter ? 255 : 0;
      }
    }
  }

  return sharp(raw, { raw: { width, height, channels } }).png().toBuffer();
}

const TEST_STORAGE: StorageConfig = {
  url: 'https://demo.supabase.co',
  serviceRoleKey: 'test-service-role-key',
  bucket: 'portfolio-media',
};

describe('media-upload validation, sharp WebP pipeline, and storage cleanup', () => {
  it('compresses item mode into HD WebP (<=1600px) and thumbnail WebP (<=300px, <25 KB)', async () => {
    const png = await createSamplePng(1800, 1200, false);
    const validated = await validateUploadBuffer({ buffer: png, mimeType: 'image/png' });
    expect(validated.format).toBe('png');

    const processed = await processUploadedImage(png, 'item');
    expect(processed.mode).toBe('item');
    if (processed.mode !== 'item') return;

    const hdMeta = await sharp(processed.imageBuffer).metadata();
    expect(hdMeta.format).toBe('webp');
    expect((hdMeta.width ?? 0) <= 1600).toBe(true);

    const thumbMeta = await sharp(processed.thumbBuffer).metadata();
    expect(thumbMeta.format).toBe('webp');
    expect((thumbMeta.width ?? 0) <= THUMB_MAX_WIDTH).toBe(true);
    expect(processed.thumbBuffer.byteLength).toBeLessThan(THUMB_TARGET_BYTES);
    expect(processed.thumbUnderTarget).toBe(true);
  });

  it('preserves alpha transparency in alpha mode for Core Hologram cutouts', async () => {
    const png = await createSamplePng(600, 800, true);
    const processed = await processUploadedImage(png, 'alpha');
    expect(processed.mode).toBe('alpha');
    if (processed.mode !== 'alpha') return;
    expect(processed.hasAlpha).toBe(true);

    const meta = await sharp(processed.imageBuffer).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.hasAlpha).toBe(true);
  });

  it('rejects SVG, HTML, arbitrary binary, and oversized (>8 MB) uploads', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    await expect(validateUploadBuffer({ buffer: svg, mimeType: 'image/svg+xml' })).rejects.toThrow(
      UploadValidationError,
    );
    await expect(validateUploadBuffer({ buffer: svg, mimeType: 'image/png' })).rejects.toThrow(
      UploadValidationError,
    );

    const html = Buffer.from('<!doctype html><html><body>not an image</body></html>');
    await expect(validateUploadBuffer({ buffer: html, mimeType: 'image/webp' })).rejects.toThrow(
      UploadValidationError,
    );

    const garbage = Buffer.from([0xde, 0xad, 0xbe, 0xef, 0x00, 0x11, 0x22]);
    await expect(validateUploadBuffer({ buffer: garbage, mimeType: 'image/jpeg' })).rejects.toThrow(
      UploadValidationError,
    );

    const oversize = Buffer.alloc(MAX_UPLOAD_BYTES + 1);
    await expect(validateUploadBuffer({ buffer: oversize, mimeType: 'image/png' })).rejects.toThrow(
      UploadValidationError,
    );
  });

  it('only deletes owned Supabase Storage URLs and never touches /images/* or external URLs', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));

    expect(isOwnedStorageUrl('/images/lanyard-front-1.png', TEST_STORAGE)).toBe(false);
    expect(isOwnedStorageUrl('https://cdn.example.com/photo.webp', TEST_STORAGE)).toBe(false);
    expect(
      isOwnedStorageUrl('https://demo.supabase.co/storage/v1/object/public/portfolio-media/items/a.webp', TEST_STORAGE),
    ).toBe(true);

    expect(
      await deleteOwnedStorageUrl('/images/lanyard-front-1.png', {
        config: TEST_STORAGE,
        fetchImpl: fetchMock,
      }),
    ).toBe(false);
    expect(
      await deleteOwnedStorageUrl('https://evil.example/storage/v1/object/public/portfolio-media/x.webp', {
        config: TEST_STORAGE,
        fetchImpl: fetchMock,
      }),
    ).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    const deleted = await deleteOwnedStorageUrl(
      'https://demo.supabase.co/storage/v1/object/public/portfolio-media/items/123-thumb.webp',
      {
        config: TEST_STORAGE,
        fetchImpl: fetchMock,
      },
    );
    expect(deleted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://demo.supabase.co/storage/v1/object/portfolio-media/items/123-thumb.webp',
      expect.objectContaining({
        method: 'DELETE',
        headers: {
          Authorization: 'Bearer test-service-role-key',
          apikey: 'test-service-role-key',
        },
      }),
    );
  });

  it('rejects traversal, percent-encoding, query strings, hashes, and MIME/format mismatches', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));

    const badUrls = [
      'https://demo.supabase.co/storage/v1/object/public/portfolio-media/items/%2e%2e/secret.webp',
      'https://demo.supabase.co/storage/v1/object/public/portfolio-media/items/a.webp?token=1',
      'https://demo.supabase.co/storage/v1/object/public/portfolio-media/items/a.webp#frag',
      'https://demo.supabase.co/storage/v1/object/public/portfolio-media/other/a.webp',
      'https://demo.supabase.co/storage/v1/object/public/portfolio-media/items/a.png',
    ];

    for (const bad of badUrls) {
      expect(isOwnedStorageUrl(bad, TEST_STORAGE), bad).toBe(false);
      expect(
        await deleteOwnedStorageUrl(bad, { config: TEST_STORAGE, fetchImpl: fetchMock }),
        bad,
      ).toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();

    const png = await createSamplePng(64, 64, false);
    await expect(validateUploadBuffer({ buffer: png, mimeType: 'image/jpeg' })).rejects.toThrow(
      UploadValidationError,
    );
  });

  it('validates owned Vercel Blob URLs strictly', () => {
    expect(
      isOwnedBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/items/1234-ab12-hd.webp',
      ),
    ).toBe(true);
    expect(
      isOwnedBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/hologram/5678.webp',
      ),
    ).toBe(true);
    expect(
      isOwnedBlobUrl(
        'https://abc123.public.blob.vercel-storage.com/assets/9999.webp',
      ),
    ).toBe(true);

    expect(isOwnedBlobUrl('/images/lanyard-front-1.webp')).toBe(false);
    expect(isOwnedBlobUrl('http://abc123.public.blob.vercel-storage.com/items/a.webp')).toBe(false);
    expect(isOwnedBlobUrl('https://evil.example/items/a.webp')).toBe(false);
    expect(
      isOwnedBlobUrl('https://abc123.public.blob.vercel-storage.com/items/%2e%2e/a.webp'),
    ).toBe(false);
    expect(
      isOwnedBlobUrl('https://abc123.public.blob.vercel-storage.com/items/a.webp?download=1'),
    ).toBe(false);
    expect(
      isOwnedBlobUrl('https://abc123.public.blob.vercel-storage.com/other/a.webp'),
    ).toBe(false);
    expect(
      isOwnedBlobUrl('https://abc123.public.blob.vercel-storage.com/items/a.png'),
    ).toBe(false);
  });
});
