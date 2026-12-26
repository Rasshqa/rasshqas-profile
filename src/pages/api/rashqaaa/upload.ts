import type { APIRoute } from 'astro';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import {
  MAX_UPLOAD_BYTES,
  isAnyStorageConfigured,
  normalizeUploadMode,
  processUploadedImage,
  uploadProcessedMedia,
  UploadValidationError,
  validateUploadBuffer,
} from '../../../lib/media-upload';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) {
    return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES + 1024 * 1024) {
      return new Response(
        JSON.stringify({ ok: false, code: 'VALIDATION_ERROR', message: 'Ukuran file melebihi batas 8 MB.' }),
        { status: 413, headers: { 'Content-Type': 'application/json' } },
      );
    }
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return new Response(
      JSON.stringify({ ok: false, message: 'Expected multipart/form-data upload.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return new Response(JSON.stringify({ ok: false, message: 'Missing file field.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return new Response(
      JSON.stringify({ ok: false, code: 'VALIDATION_ERROR', message: 'Ukuran file melebihi batas 8 MB.' }),
      { status: 413, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const mode = normalizeUploadMode(formData.get('mode'));
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    await validateUploadBuffer({ buffer, mimeType: file.type });
    if (!isAnyStorageConfigured()) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'STORAGE_NOT_CONFIGURED',
          message: 'BLOB_READ_WRITE_TOKEN or Supabase Storage credentials are not configured.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const processed = await processUploadedImage(buffer, mode);
    const uploaded = await uploadProcessedMedia(processed);

    return new Response(
      JSON.stringify({
        ok: true,
        mode,
        imageUrl: uploaded.imageUrl,
        thumbUrl: uploaded.thumbUrl,
        thumbBytes: uploaded.thumbBytes,
        thumbUnderTarget: uploaded.thumbUnderTarget,
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return new Response(
        JSON.stringify({ ok: false, code: 'VALIDATION_ERROR', message: error.message }),
        { status: error.status, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const msg = error instanceof Error ? error.message : 'UPLOAD_FAILED';
    if (msg === 'STORAGE_NOT_CONFIGURED' || msg === 'SUPABASE_STORAGE_NOT_CONFIGURED') {
      return new Response(
        JSON.stringify({ ok: false, code: 'STORAGE_NOT_CONFIGURED', message: 'Storage is not configured.' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }
    console.error('[api/rashqaaa/upload] Internal upload error:', error);
    return new Response(
      JSON.stringify({ ok: false, code: 'UPLOAD_FAILED', message: 'Upload gagal diproses.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};
