import { withCsrfHeaders } from './csrf';

export type UploadPurpose =
  | 'avatar'
  | 'cover'
  | 'product'
  | 'chat'
  | 'packed_proof'
  | 'dispute'
  | 'general';

export interface UploadedFileResult {
  id: string;
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'document';
  purpose: UploadPurpose;
  isPublic: boolean;
  createdAt: string;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

function inferMimeTypeFromFilename(fileName: string): string {
  const lower = String(fileName || '').toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.txt')) return 'text/plain';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lower.endsWith('.xlsx')) {
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  }
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

const getUploadAuthHeaders = (): Record<string, string> =>
  withCsrfHeaders({
    'Content-Type': 'application/json',
  });

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file contents.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(blob);
  });
}

async function compressImageIfNeeded(dataUrl: string, mime: string, sizeBytes: number): Promise<string> {
  // Pre-compress raster images larger than 350 KB or wide mobile photos to max 1280px before upload
  if (sizeBytes <= 350 * 1024 || mime === 'image/gif' || typeof document === 'undefined') {
    return dataUrl;
  }

  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = mime === 'image/png' ? 'image/jpeg' : mime;
        const compressed = canvas.toDataURL(outMime, 0.8);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function uploadFileToServer(
  input: File | Blob | string,
  purpose: UploadPurpose,
  options?: {
    fileName?: string;
    conversationId?: string;
    orderId?: string;
  }
): Promise<UploadedFileResult> {
  let dataUrl: string;
  let fileName = options?.fileName || 'upload.jpg';
  const allowDocuments = purpose === 'chat' || purpose === 'dispute' || purpose === 'general';

  if (typeof input === 'string') {
    const isImageUrl = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(input);
    const mimeMatch = /^data:([^;]+);base64,/i.exec(input);
    const mime = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/jpeg';
    const isDocUrl = allowDocuments && ALLOWED_DOCUMENT_MIME_TYPES.has(mime);

    if (!isImageUrl && !isDocUrl) {
      throw new Error(
        allowDocuments
          ? 'Only JPG, PNG, WebP, GIF images or PDF, TXT, CSV, DOCX, XLSX documents are permitted.'
          : 'Only JPEG, PNG, WEBP, or GIF image uploads are permitted.'
      );
    }

    const approxBytes = Math.floor((input.length * 3) / 4);
    if (approxBytes > 4 * 1024 * 1024) {
      throw new Error('Selected file is larger than 4 MB. Please pick a smaller file.');
    }
    dataUrl = isImageUrl ? await compressImageIfNeeded(input, mime, approxBytes) : input;
  } else {
    fileName = options?.fileName || (input instanceof File ? input.name : 'upload.jpg');
    const detectedMime = (input.type || '').toLowerCase() || inferMimeTypeFromFilename(fileName);
    if (input.size <= 0) {
      throw new Error('Selected file is empty.');
    }

    const isImage = ALLOWED_IMAGE_MIME_TYPES.has(detectedMime);
    const isDocument = allowDocuments && ALLOWED_DOCUMENT_MIME_TYPES.has(detectedMime);

    if (!isImage && !isDocument) {
      throw new Error(
        allowDocuments
          ? 'Only JPG, PNG, WebP, GIF images or PDF, TXT, CSV, DOCX, XLSX documents are allowed.'
          : 'Only JPEG, PNG, WEBP, or GIF images are allowed.'
      );
    }

    if (isImage && input.size > 4 * 1024 * 1024) {
      throw new Error('Images must be smaller than 4 MB before compression.');
    }
    if (isDocument) {
      const maxDocBytes =
        detectedMime === 'text/plain' || detectedMime === 'text/csv'
          ? 512 * 1024
          : 2 * 1024 * 1024;
      if (input.size > maxDocBytes) {
        throw new Error(
          maxDocBytes < 1024 * 1024
            ? 'Text and CSV documents must be 512 KB or smaller.'
            : 'Documents must be 2 MB or smaller.'
        );
      }
    }

    const rawUrl = await readAsDataUrl(input);
    if (isImage) {
      dataUrl = await compressImageIfNeeded(rawUrl, detectedMime, input.size);
    } else {
      // Ensure data URI includes explicit MIME type even if browser left File.type empty
      dataUrl = /^data:[^;]+;base64,/i.test(rawUrl)
        ? rawUrl.replace(/^data:application\/octet-stream;base64,/i, `data:${detectedMime};base64,`)
        : rawUrl;
    }
  }

  const res = await fetch('/api/files/upload', {
    method: 'POST',
    headers: getUploadAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify({
      dataUrl,
      fileName,
      purpose,
      ...(options?.conversationId ? { conversationId: options.conversationId } : {}),
      ...(options?.orderId ? { orderId: options.orderId } : {}),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.status || !data.file) {
    const err = new Error(
      data.message || 'Upload failed. Please check the file type and size.'
    ) as Error & { flagged?: boolean; deleted?: boolean; flagId?: string };
    err.flagged = Boolean(data.flagged);
    err.deleted = Boolean(data.deleted);
    err.flagId = data.flagId;
    throw err;
  }

  return data.file as UploadedFileResult;
}
