import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import AdmZip from 'adm-zip';
import { createWorker, type Worker } from 'tesseract.js';
import { containsForbiddenContactInfo } from './validation.js';

const require = createRequire(import.meta.url);

export interface MediaNumberScanResult {
  flagged: boolean;
  flagType:
    | 'image_number'
    | 'document_number'
    | 'metadata_number'
    | 'filename_number'
    | 'contact_bypass'
    | 'clean';
  reason: string;
  detectedPatterns: string[];
  snippet: string;
  maskedSnippet: string;
  source: 'ocr' | 'document' | 'metadata' | 'filename' | 'none';
}

const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
  'hundred',
  'thousand',
  'million',
  'billion',
  'naira',
  'kobo',
  'ngn',
];

const NUMBER_WORD_REGEX = new RegExp(`\\b(${NUMBER_WORDS.join('|')})\\b`, 'gi');
const CONTACT_HINTS_REGEX =
  /\b(call|dial|text|dm|whatsapp|watsap|telegram|opay|palmpay|kuda|bank|account|acct|transfer|pay|price|cost|send|reach|contact|phone|number|pin)\b/i;

function normalizeUnicodeDigits(input: string): string {
  let out = '';
  for (const ch of input) {
    const code = ch.codePointAt(0);
    if (!code) continue;
    // Fullwidth digits ０-９
    if (code >= 0xff10 && code <= 0xff19) {
      out += String(code - 0xff10);
      continue;
    }
    // Arabic-Indic digits ٠-٩
    if (code >= 0x0660 && code <= 0x0669) {
      out += String(code - 0x0660);
      continue;
    }
    // Eastern Arabic-Indic ۰-۹
    if (code >= 0x06f0 && code <= 0x06f9) {
      out += String(code - 0x06f0);
      continue;
    }
    // Circled digits ①-⑨ -> 1..9, ⓪ -> 0
    if (code >= 0x2460 && code <= 0x2468) {
      out += String(code - 0x2460 + 1);
      continue;
    }
    if (code === 0x24ea) {
      out += '0';
      continue;
    }
    out += ch;
  }
  return out;
}

function maskSensitiveText(text: string): string {
  return String(text || '')
    .replace(/\d/g, '#')
    .replace(NUMBER_WORD_REGEX, '[num]')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[blocked-email]')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, '[blocked-link]')
    .trim()
    .slice(0, 220);
}

function isBenignCameraFilename(fileName: string): boolean {
  const base = path.basename(String(fileName || ''), path.extname(String(fileName || ''))).trim();
  if (!base) return true;
  if (/^(?:upload|photo|image|img|file|doc|document|attachment|scan)$/i.test(base)) return true;
  // Standard camera / screenshot / WhatsApp / platform IDs
  if (
    /^(?:IMG|DSC|DSCN|PXL|MVIMG|VID|Screenshot|Screen_Shot|Photo|Image|WhatsApp[ _-]Image|file)[_-]?[0-9._ -]{1,40}$/i.test(
      base
    )
  ) {
    return true;
  }
  return false;
}

function resolveLocalEngTrainedDataDir(): string | undefined {
  const candidates = [
    path.resolve(process.cwd(), 'node_modules/@tesseract.js-data/eng/4.0.0'),
    path.resolve(process.cwd(), 'node_modules/@tesseract.js-data/eng'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'eng.traineddata.gz'))) {
      return dir;
    }
  }
  return undefined;
}

let ocrWorkerPromise: Promise<Worker | null> | null = null;
let ocrQueue: Promise<unknown> = Promise.resolve();

async function getOcrWorker(): Promise<Worker | null> {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = (async () => {
      try {
        const langPath = resolveLocalEngTrainedDataDir();
        const worker = await createWorker('eng', 1, {
          ...(langPath ? { langPath, gzip: true } : {}),
          cacheMethod: 'none',
          logger: () => {},
        });
        return worker;
      } catch (err: any) {
        console.warn('[MediaScanner] OCR worker init fallback:', err?.message || err);
        ocrWorkerPromise = null;
        return null;
      }
    })();
  }
  return ocrWorkerPromise;
}

async function runImageOcr(
  buffer: Buffer
): Promise<{ fullText: string; highConfidenceTokens: string[] }> {
  // Tiny synthetic test buffers without raster pixel dimensions cannot be OCR'd
  if (!buffer || buffer.length < 64) {
    return { fullText: '', highConfidenceTokens: [] };
  }

  let preprocessed: Buffer;
  try {
    const meta = await sharp(buffer, { limitInputPixels: 36_000_000 }).metadata();
    if (!meta.width || !meta.height || meta.width < 12 || meta.height < 12) {
      return { fullText: '', highConfidenceTokens: [] };
    }

    let pipeline = sharp(buffer, { limitInputPixels: 36_000_000 })
      .rotate()
      .grayscale()
      .normalize();

    if (meta.width < 950) {
      pipeline = pipeline.resize({
        width: Math.min(1600, Math.max(950, meta.width * 2)),
        withoutEnlargement: false,
      });
    } else if (meta.width > 1600) {
      pipeline = pipeline.resize({ width: 1600, withoutEnlargement: true });
    }

    preprocessed = await pipeline.png().toBuffer();
  } catch {
    return { fullText: '', highConfidenceTokens: [] };
  }

  // Serialize OCR calls across concurrent requests against the singleton worker
  const task = ocrQueue.then(async () => {
    const worker = await getOcrWorker();
    if (!worker) return { fullText: '', highConfidenceTokens: [] };
    try {
      const result = await worker.recognize(preprocessed);
      const fullText = normalizeUnicodeDigits(String(result?.data?.text || '')).trim();
      const highConfidenceTokens: string[] = [];

      const words = (result?.data as any)?.words;
      if (Array.isArray(words)) {
        for (const w of words) {
          const token = normalizeUnicodeDigits(String(w?.text || '')).trim();
          const conf = Number(w?.confidence ?? 0);
          if (!token) continue;
          // Accept multi-digit tokens at >= 38 confidence, or single-digit standalone tokens at >= 62 confidence
          if (/\d{2,}/.test(token) && conf >= 38) {
            highConfidenceTokens.push(token);
          } else if (/^\d$/.test(token) && conf >= 62) {
            highConfidenceTokens.push(token);
          } else if (/\d/.test(token) && conf >= 58) {
            highConfidenceTokens.push(token);
          }
        }
      }

      return { fullText, highConfidenceTokens };
    } catch {
      return { fullText: '', highConfidenceTokens: [] };
    }
  });

  ocrQueue = task.catch(() => undefined);
  return task;
}

function extractImageMetadataText(buffer: Buffer, mimeType: string): string {
  const collected: string[] = [];

  // 1. PNG tEXt / iTXt / zTXt chunk text payloads
  if (mimeType === 'image/png' && buffer.length > 8) {
    let offset = 8;
    while (offset + 12 <= buffer.length) {
      const length = buffer.readUInt32BE(offset);
      const chunkType = buffer.subarray(offset + 4, offset + 8).toString('ascii');
      if (offset + 12 + length > buffer.length) break;
      const chunkData = buffer.subarray(offset + 8, offset + 8 + length);
      if (chunkType === 'tEXt' || chunkType === 'iTXt') {
        const text = chunkData.toString('utf8').replace(/\0+/g, ' ').trim();
        if (text) collected.push(text);
      }
      offset += 12 + length;
      if (chunkType === 'IEND') break;
    }
  }

  // 2. JPEG COM (0xFE) & APP1/APP13 readable text blocks (skipping standard date/EXIF header boilerplate)
  if (mimeType === 'image/jpeg' && buffer.length > 4) {
    let offset = 2;
    while (offset + 4 < buffer.length) {
      if (buffer[offset] !== 0xff) break;
      const marker = buffer[offset + 1];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        offset += 2;
        continue;
      }
      const segLen = buffer.readUInt16BE(offset + 2);
      if (segLen < 2 || offset + 2 + segLen > buffer.length) break;
      if (marker === 0xfe || marker === 0xe1 || marker === 0xed) {
        const raw = buffer.subarray(offset + 4, offset + 2 + segLen).toString('latin1');
        // Strip EXIF date stamps like 2026:12:09 10:20:30 so camera timestamps do not trigger
        const cleaned = raw
          .replace(/\b\d{4}[:\-]\d{2}[:\-]\d{2}(?:[ T]\d{2}:\d{2}:\d{2})?\b/g, ' ')
          .replace(/[^\x20-\x7E]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (cleaned) collected.push(cleaned);
      }
      offset += 2 + segLen;
    }
  }

  return normalizeUnicodeDigits(collected.join(' ')).trim();
}

function extractPdfTextFallback(buffer: Buffer): string {
  const latin = buffer.toString('latin1');
  const pieces: string[] = [];
  const textBlocks = latin.match(/BT[\s\S]{1,12000}?ET/g) || [];
  for (const block of textBlocks) {
    const literalMatches = block.match(/\(([^()]{1,400})\)/g) || [];
    for (const m of literalMatches) {
      pieces.push(m.slice(1, -1).replace(/\\([()\\])/g, '$1'));
    }
  }
  return pieces.join(' ').trim();
}

async function extractDocumentText(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === 'text/plain' || mimeType === 'text/csv') {
    const isUtf16Le = buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe;
    const raw = isUtf16Le ? buffer.subarray(2).toString('utf16le') : buffer.toString('utf8');
    return normalizeUnicodeDigits(raw).trim();
  }

  if (mimeType === 'application/pdf') {
    let parsedText = '';
    try {
      const pdfParseModule = require('pdf-parse/lib/pdf-parse.js');
      const pdfParse = typeof pdfParseModule === 'function' ? pdfParseModule : pdfParseModule?.default;
      if (typeof pdfParse === 'function') {
        const parsed = await pdfParse(buffer);
        parsedText = String(parsed?.text || '').trim();
      }
    } catch {
      parsedText = '';
    }
    const fallbackText = extractPdfTextFallback(buffer);
    return normalizeUnicodeDigits([parsedText, fallbackText].filter(Boolean).join(' ')).trim();
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    try {
      const zip = new AdmZip(buffer);
      const entries = zip.getEntries();
      const chunks: string[] = [];
      for (const entry of entries) {
        const name = entry.entryName.toLowerCase();
        if (
          name.endsWith('.xml') &&
          (name.startsWith('word/document') ||
            name.startsWith('word/header') ||
            name.startsWith('word/footer') ||
            name.startsWith('word/comments') ||
            name.startsWith('xl/sharedstrings') ||
            name.startsWith('xl/worksheets/') ||
            name === 'docprops/core.xml')
        ) {
          const xml = entry.getData().toString('utf8');
          const textOnly = xml
            .replace(/<[^>]+>/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/\s+/g, ' ')
            .trim();
          if (textOnly) chunks.push(textOnly);
        }
      }
      return normalizeUnicodeDigits(chunks.join(' ')).trim();
    } catch {
      return '';
    }
  }

  return '';
}

function analyzeTextForNumbersAndContact(
  text: string,
  options: {
    strictAllDigits: boolean;
    highConfidenceTokens?: string[];
  }
): {
  flagged: boolean;
  patterns: string[];
  reason: string;
} {
  const normalized = normalizeUnicodeDigits(String(text || '')).trim();
  const patterns: string[] = [];

  // 1. Contact info (phone numbers, links, emails, handles, bank keywords)
  const contact = containsForbiddenContactInfo(normalized);
  if (contact.blocked) {
    patterns.push('contact_or_link');
  }

  // 2. Spaced digits (e.g., "0 8 0 1 2 3 4")
  if (/\d(?:[\s._-]*\d){2,}/.test(normalized)) {
    patterns.push('multi_digit_sequence');
  }

  // 3. Explicit digits
  if (options.strictAllDigits) {
    if (/\d{2,}/.test(normalized)) {
      patterns.push('digits_detected');
    } else if (
      Array.isArray(options.highConfidenceTokens) &&
      options.highConfidenceTokens.some(t => /\d/.test(t))
    ) {
      patterns.push('digit_character_detected');
    } else if (/\d/.test(normalized) && !options.highConfidenceTokens) {
      // Documents without OCR token uncertainty: block any digit
      patterns.push('digits_detected');
    }
  } else {
    // Relaxed mode (e.g. packed_proof / dispute evidence): still block 7+ digit phone/account numbers
    if (/(?:\d[\s._-]*){7,}/.test(normalized)) {
      patterns.push('long_number_sequence');
    }
  }

  // 4. Spelled-out number words (two or more number words OR single number word with contact cue)
  const wordMatches = normalized.match(NUMBER_WORD_REGEX) || [];
  if (wordMatches.length >= 2 || (wordMatches.length >= 1 && CONTACT_HINTS_REGEX.test(normalized))) {
    patterns.push('spelled_number_words');
  }

  const uniquePatterns = Array.from(new Set(patterns));
  if (uniquePatterns.length === 0) {
    return { flagged: false, patterns: [], reason: '' };
  }

  const reason =
    contact.reason ||
    (uniquePatterns.includes('spelled_number_words')
      ? 'Numbers or spelled-out numeric sequences are not allowed in uploaded files.'
      : 'Numbers detected inside uploaded file. Files containing numbers or contact info are automatically flagged and deleted.');

  return {
    flagged: true,
    patterns: uniquePatterns,
    reason,
  };
}

export async function scanMediaOrDocumentForNumbers(params: {
  rawBuffer: Buffer;
  mimeType: string;
  fileName: string;
  kind: 'image' | 'document';
  purpose: string;
}): Promise<MediaNumberScanResult> {
  const { rawBuffer, mimeType, fileName, kind, purpose } = params;
  const strictAllDigits =
    kind === 'document' || (purpose !== 'packed_proof' && purpose !== 'dispute');

  // 1. Check custom filenames (skip benign standard camera filenames)
  if (fileName && !isBenignCameraFilename(fileName)) {
    const cleanFileName = normalizeUnicodeDigits(
      path.basename(fileName, path.extname(fileName))
    );
    const contactInName = containsForbiddenContactInfo(cleanFileName);
    if (contactInName.blocked || /(?:\d[\s._-]*){6,}/.test(cleanFileName)) {
      return {
        flagged: true,
        flagType: 'filename_number',
        reason: contactInName.reason || 'Suspicious number or contact pattern in filename.',
        detectedPatterns: ['filename_number'],
        snippet: cleanFileName.slice(0, 120),
        maskedSnippet: maskSensitiveText(cleanFileName),
        source: 'filename',
      };
    }
  }

  // 2. Scan Document Text (PDF, TXT, CSV, DOCX, XLSX)
  if (kind === 'document') {
    const docText = await extractDocumentText(rawBuffer, mimeType);
    const analysis = analyzeTextForNumbersAndContact(docText, { strictAllDigits: true });
    if (analysis.flagged) {
      return {
        flagged: true,
        flagType: 'document_number',
        reason: analysis.reason,
        detectedPatterns: analysis.patterns,
        snippet: docText.slice(0, 220),
        maskedSnippet: maskSensitiveText(docText),
        source: 'document',
      };
    }
    return {
      flagged: false,
      flagType: 'clean',
      reason: '',
      detectedPatterns: [],
      snippet: '',
      maskedSnippet: '',
      source: 'none',
    };
  }

  // 3. Scan Embedded Image Metadata BEFORE EXIF Stripping
  const metaText = extractImageMetadataText(rawBuffer, mimeType);
  if (metaText) {
    const metaContact = containsForbiddenContactInfo(metaText);
    const hasCustomPngNumber =
      mimeType === 'image/png' && /(?:\d[\s._-]*){2,}/.test(metaText);
    if (metaContact.blocked || hasCustomPngNumber) {
      return {
        flagged: true,
        flagType: 'metadata_number',
        reason:
          metaContact.reason ||
          'Numbers or contact details detected in embedded image metadata.',
        detectedPatterns: ['metadata_number'],
        snippet: metaText.slice(0, 220),
        maskedSnippet: maskSensitiveText(metaText),
        source: 'metadata',
      };
    }
  }

  // 4. Scan Image Pixels with Tesseract OCR
  const { fullText, highConfidenceTokens } = await runImageOcr(rawBuffer);
  if (fullText || highConfidenceTokens.length > 0) {
    const ocrAnalysis = analyzeTextForNumbersAndContact(fullText, {
      strictAllDigits,
      highConfidenceTokens,
    });
    if (ocrAnalysis.flagged) {
      return {
        flagged: true,
        flagType: ocrAnalysis.patterns.includes('contact_or_link')
          ? 'contact_bypass'
          : 'image_number',
        reason: ocrAnalysis.reason,
        detectedPatterns: ocrAnalysis.patterns,
        snippet: fullText.slice(0, 220),
        maskedSnippet: maskSensitiveText(fullText),
        source: 'ocr',
      };
    }
  }

  return {
    flagged: false,
    flagType: 'clean',
    reason: '',
    detectedPatterns: [],
    snippet: '',
    maskedSnippet: '',
    source: 'none',
  };
}
