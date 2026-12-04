import crypto from 'crypto';

const HKDF_SALT = Buffer.from('shopit-hkdf-v1-salt', 'utf8');

let cachedMasterHex: string | null = null;
const derivedKeyCache = new Map<string, Buffer>();

/**
 * Validates that process.env.APP_SECRET is present and at least 64 hexadecimal characters (32 bytes).
 * Refuses to start (throws) if missing or invalid. Never logs APP_SECRET or auto-generates runtime keys.
 */
export function validateAppSecret(): void {
  const envVal = process.env.APP_SECRET;
  const raw = typeof envVal === 'string' ? envVal.trim() : '';
  const isSet = raw.length > 0;
  const hasNonHex = isSet && /[^0-9a-fA-F]/.test(raw);
  const isLengthValid = raw.length >= 64;
  const hasLowEntropy = isLengthValid && new Set(raw.toLowerCase()).size < 4;

  if (!isSet || !isLengthValid || hasNonHex || hasLowEntropy) {
    throw new Error(
      `[SECURITY FATAL] APP_SECRET invalid: length ${raw.length} (need 64), non-hex: ${hasNonHex ? 'yes' : 'no'}, set: ${isSet ? 'yes' : 'no'}. Refusing to boot.`
    );
  }

  if (cachedMasterHex !== raw) {
    cachedMasterHex = raw;
    derivedKeyCache.clear();
  }
}

/**
 * Verifies all required server-side secrets are present at boot and stops startup if any are missing.
 */
export function validateRequiredServerSecrets(): void {
  validateAppSecret();

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  if (!isProd) {
    return;
  }

  const missing: string[] = [];
  const hasDbUrl = Boolean(
    (
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.POSTGRES_PRISMA_URL ||
      process.env.POSTGRES_URL_NON_POOLING ||
      process.env.NEON_DATABASE_URL ||
      process.env.DATABASE_URL_UNPOOLED ||
      ''
    ).trim()
  );
  const mustRequireExternalDb =
    Boolean(process.env.VERCEL) ||
    String(process.env.REQUIRE_DATABASE_URL || '').toLowerCase() === 'true';
  if (mustRequireExternalDb && !hasDbUrl) {
    missing.push('DATABASE_URL');
  }

  const paymentsOrPayoutsOn =
    String(process.env.PAYMENTS_ENABLED || '').toLowerCase() === 'true' ||
    String(process.env.PAYOUTS_ENABLED || '').toLowerCase() === 'true';
  if (paymentsOrPayoutsOn && !(process.env.PAYSTACK_SECRET_KEY || '').trim()) {
    missing.push('PAYSTACK_SECRET_KEY');
  }

  if (missing.length > 0) {
    throw new Error(
      `[SECURITY FATAL] Missing required production server secret(s): ${missing.join(', ')}. Refusing to boot.`
    );
  }
}

function getMasterKeyBuffer(): Buffer {
  validateAppSecret();
  return Buffer.from(cachedMasterHex!, 'hex');
}

/**
 * Derives a cryptographic sub-key from APP_SECRET using HKDF-SHA256 with a domain-specific label.
 * Never uses the master secret directly.
 */
export function deriveSubKey(
  label: 'doc-encryption' | 'nin-hash' | 'otp-hash' | 'signup-proof' | string,
  lengthBytes = 32
): Buffer {
  validateAppSecret();
  const cacheKey = `${label}:${lengthBytes}`;
  const existing = derivedKeyCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const masterBuf = getMasterKeyBuffer();
  const info = Buffer.from(`shopit:${label}`, 'utf8');
  const rawDerived = crypto.hkdfSync('sha256', masterBuf, HKDF_SALT, info, lengthBytes);
  const keyBuf = Buffer.from(rawDerived);
  derivedKeyCache.set(cacheKey, keyBuf);
  return keyBuf;
}
