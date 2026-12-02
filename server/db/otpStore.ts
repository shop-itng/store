import crypto from 'crypto';
import { query as dbQuery, pingPostgres, withTransaction } from './postgres.js';
import { deriveSubKey } from '../lib/secrets.js';

export interface StoredOtpRecord {
  email: string;
  purpose: string;
  codeHash: string;
  createdAt: number;
  expiresAt: number;
  resendAvailableAt: number;
  attemptsRemaining: number;
  metadata?: Record<string, any>;
}

function parseJsonArray<T = any>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_EMAIL_REQUESTS = 5; // 5 per email per 15 mins
const MAX_DEVICE_REQUESTS = 10; // 10 per device per 15 mins
const SIGNUP_PROOF_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function hashOtp(code: string): string {
  const perRecordSalt = crypto.randomBytes(16).toString('hex');
  const otpKey = deriveSubKey('otp-hash', 32);
  const digest = crypto.createHmac('sha256', otpKey).update(`${perRecordSalt}:${code.trim()}`).digest('hex');
  return `${perRecordSalt}:${digest}`;
}

export function verifyOtpHash(enteredCode: string, storedHash: string): boolean {
  try {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [perRecordSalt, storedDigest] = parts;
    if (!perRecordSalt || !storedDigest) return false;

    const otpKey = deriveSubKey('otp-hash', 32);
    const computedDigest = crypto
      .createHmac('sha256', otpKey)
      .update(`${perRecordSalt}:${enteredCode.trim()}`)
      .digest('hex');

    const computedBuf = Buffer.from(computedDigest, 'utf8');
    const storedBuf = Buffer.from(storedDigest, 'utf8');
    if (computedBuf.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(computedBuf, storedBuf);
  } catch {
    return false;
  }
}

function getKvUrl(): string {
  return (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
}

function getKvToken(): string {
  return (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
}

async function runKvCommand(command: string, ...args: any[]): Promise<any> {
  const kvUrl = getKvUrl();
  const kvToken = getKvToken();
  if (!kvUrl || !kvToken) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const commandPayload = [
      command.toUpperCase(),
      ...args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))),
    ];
    const url = kvUrl.replace(/\/$/, '');

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commandPayload),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const json: any = await res.json();
    return json.result;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Generic shared rate limit checker & recorder using Redis + PostgreSQL (zero in-memory Maps).
 */
export async function checkAndRecordRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const now = Date.now();
  const cleanKey = `rl:${bucketKey}`;

  if (getKvUrl() && getKvToken()) {
    try {
      const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
      const countRaw = await runKvCommand('INCR', cleanKey);
      if (countRaw !== null && countRaw !== undefined) {
        const count = Number(countRaw);
        if (count === 1) {
          await runKvCommand('EXPIRE', cleanKey, windowSec);
        }
        if (count > maxRequests) {
          return { allowed: false, retryAfterSeconds: windowSec };
        }
        return { allowed: true };
      }
    } catch {}
  }

  return withTransaction(async client => {
    const res = await client.query(
      'SELECT timestamps FROM shopit_rate_limits WHERE key = $1 FOR UPDATE',
      [cleanKey]
    );
    const recent: number[] = parseJsonArray<number>(res.rows[0]?.timestamps).filter(
      (t: number) => now - t < windowMs
    );
    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      return { allowed: false, retryAfterSeconds };
    }
    recent.push(now);
    await client.query(
      'INSERT INTO shopit_rate_limits (key, timestamps) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET timestamps = $2',
      [cleanKey, JSON.stringify(recent)]
    );
    return { allowed: true };
  });
}

/**
 * Checks email (5 / 15m) and device (10 / 15m) rate limits strictly on the database / Redis.
 */
export async function checkRateLimit(
  email: string,
  deviceId?: string
): Promise<{ allowed: boolean; reason?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanDevice = (deviceId || 'dev_unknown').trim();
  const now = Date.now();

  const emailKey = `shopit_rl_email_${cleanEmail}`;
  const devKey = `shopit_rl_dev_${cleanDevice}`;

  if (getKvUrl() && getKvToken()) {
    try {
      const pingRes = await runKvCommand('PING');
      if (pingRes !== null) {
        const emailRaw = await runKvCommand('GET', emailKey);
        const emailTimes: number[] = (emailRaw ? JSON.parse(emailRaw) : []).filter(
          (t: number) => now - t < RATE_LIMIT_WINDOW_MS
        );
        if (emailTimes.length >= MAX_EMAIL_REQUESTS) {
          return {
            allowed: false,
            reason: 'Too many OTP requests for this email. Please wait before trying again.',
          };
        }

        if (cleanDevice !== 'dev_unknown') {
          const devRaw = await runKvCommand('GET', devKey);
          const devTimes: number[] = (devRaw ? JSON.parse(devRaw) : []).filter(
            (t: number) => now - t < RATE_LIMIT_WINDOW_MS
          );
          if (devTimes.length >= MAX_DEVICE_REQUESTS) {
            return {
              allowed: false,
              reason: 'Too many OTP requests from this device. Please wait before trying again.',
            };
          }
        }
        return { allowed: true };
      }
    } catch {}
  }

  const res = await dbQuery('SELECT timestamps FROM shopit_rate_limits WHERE key = $1', [emailKey]);
  const emailTimes: number[] = parseJsonArray<number>(res.rows[0]?.timestamps).filter(
    (t: number) => now - t < RATE_LIMIT_WINDOW_MS
  );
  if (emailTimes.length >= MAX_EMAIL_REQUESTS) {
    return {
      allowed: false,
      reason: 'Too many OTP requests for this email. Please wait before trying again.',
    };
  }

  if (cleanDevice !== 'dev_unknown') {
    const dRes = await dbQuery('SELECT timestamps FROM shopit_rate_limits WHERE key = $1', [devKey]);
    const devTimes: number[] = parseJsonArray<number>(dRes.rows[0]?.timestamps).filter(
      (t: number) => now - t < RATE_LIMIT_WINDOW_MS
    );
    if (devTimes.length >= MAX_DEVICE_REQUESTS) {
      return {
        allowed: false,
        reason: 'Too many OTP requests from this device. Please wait before trying again.',
      };
    }
  }
  return { allowed: true };
}

export async function recordRateLimit(email: string, deviceId?: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanDevice = (deviceId || 'dev_unknown').trim();
  const now = Date.now();

  const emailKey = `shopit_rl_email_${cleanEmail}`;
  const devKey = `shopit_rl_dev_${cleanDevice}`;

  if (getKvUrl() && getKvToken()) {
    try {
      const emailRaw = await runKvCommand('GET', emailKey);
      const emailTimes: number[] = (emailRaw ? JSON.parse(emailRaw) : []).filter(
        (t: number) => now - t < RATE_LIMIT_WINDOW_MS
      );
      emailTimes.push(now);
      const setOk = await runKvCommand('SET', emailKey, JSON.stringify(emailTimes));

      if (cleanDevice !== 'dev_unknown') {
        const devRaw = await runKvCommand('GET', devKey);
        const devTimes: number[] = (devRaw ? JSON.parse(devRaw) : []).filter(
          (t: number) => now - t < RATE_LIMIT_WINDOW_MS
        );
        devTimes.push(now);
        await runKvCommand('SET', devKey, JSON.stringify(devTimes));
      }
      if (setOk !== null) {
        return;
      }
    } catch {}
  }

  await withTransaction(async client => {
    const res = await client.query(
      'SELECT timestamps FROM shopit_rate_limits WHERE key = $1 FOR UPDATE',
      [emailKey]
    );
    const emailTimes: number[] = parseJsonArray<number>(res.rows[0]?.timestamps).filter(
      (t: number) => now - t < RATE_LIMIT_WINDOW_MS
    );
    emailTimes.push(now);
    await client.query(
      'INSERT INTO shopit_rate_limits (key, timestamps) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET timestamps = $2',
      [emailKey, JSON.stringify(emailTimes)]
    );

    if (cleanDevice !== 'dev_unknown') {
      const dRes = await client.query(
        'SELECT timestamps FROM shopit_rate_limits WHERE key = $1 FOR UPDATE',
        [devKey]
      );
      const devTimes: number[] = parseJsonArray<number>(dRes.rows[0]?.timestamps).filter(
        (t: number) => now - t < RATE_LIMIT_WINDOW_MS
      );
      devTimes.push(now);
      await client.query(
        'INSERT INTO shopit_rate_limits (key, timestamps) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET timestamps = $2',
        [devKey, JSON.stringify(devTimes)]
      );
    }
  });
}

export async function checkResendCooldown(
  email: string,
  purpose: string
): Promise<{ allowed: boolean; waitSeconds?: number }> {
  const record = await getOtpRecord(email, purpose);
  if (!record) return { allowed: true };

  const now = Date.now();
  if (now < record.resendAvailableAt) {
    const waitSeconds = Math.ceil((record.resendAvailableAt - now) / 1000);
    return { allowed: false, waitSeconds };
  }
  return { allowed: true };
}

/**
 * Saves hashed OTP into PostgreSQL shopit_otps (with row-level lockable consistency across instances).
 */
export async function saveHashedOtp(
  email: string,
  purpose: string,
  codeHash: string,
  metadata?: Record<string, any>
): Promise<StoredOtpRecord> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPurpose = purpose.trim();
  const now = Date.now();
  const key = `shopit_otp_${cleanEmail}_${cleanPurpose}`;

  const record: StoredOtpRecord = {
    email: cleanEmail,
    purpose: cleanPurpose,
    codeHash,
    createdAt: now,
    expiresAt: now + OTP_EXPIRY_MS,
    resendAvailableAt: now + RESEND_COOLDOWN_MS,
    attemptsRemaining: 3,
    metadata,
  };

  await dbQuery(
    'INSERT INTO shopit_otps (key, data, expires_at) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET data = $2, expires_at = $3',
    [key, JSON.stringify(record), record.expiresAt]
  );
  return record;
}

export async function getOtpRecord(email: string, purpose: string): Promise<StoredOtpRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPurpose = purpose.trim();
  const key = `shopit_otp_${cleanEmail}_${cleanPurpose}`;

  const res = await dbQuery('SELECT data, expires_at FROM shopit_otps WHERE key = $1', [key]);
  if (res.rows[0]) {
    const data = res.rows[0].data;
    return typeof data === 'string' ? JSON.parse(data) : (data as StoredOtpRecord);
  }
  return null;
}

export async function updateOtpRecord(record: StoredOtpRecord): Promise<void> {
  const key = `shopit_otp_${record.email}_${record.purpose}`;
  await dbQuery(
    'INSERT INTO shopit_otps (key, data, expires_at) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET data = $2, expires_at = $3',
    [key, JSON.stringify(record), record.expiresAt]
  );
}

export async function deleteOtpRecord(email: string, purpose: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPurpose = purpose.trim();
  const key = `shopit_otp_${cleanEmail}_${cleanPurpose}`;
  await dbQuery('DELETE FROM shopit_otps WHERE key = $1', [key]);
}

/**
 * Atomic OTP verification & consumption inside a PostgreSQL transaction (`SELECT ... FOR UPDATE`).
 * Prevents parallel brute-force race conditions on the 3-attempt limit.
 */
export async function verifyAndConsumeOtp(
  email: string,
  purpose: string,
  enteredCode: string
): Promise<{ success: boolean; error?: string; attemptsRemaining?: number; record?: StoredOtpRecord }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPurpose = purpose.trim();
  const key = `shopit_otp_${cleanEmail}_${cleanPurpose}`;

  if (!enteredCode || !/^\d{6}$/.test(enteredCode.trim())) {
    return { success: false, error: 'Please enter the 6-digit verification code.' };
  }

  return withTransaction(async client => {
    const res = await client.query(
      'SELECT data, expires_at FROM shopit_otps WHERE key = $1 FOR UPDATE',
      [key]
    );

    if (res.rows.length === 0) {
      return { success: false, error: 'No active verification code found. Please request a new code.' };
    }

    const record: StoredOtpRecord =
      typeof res.rows[0].data === 'string' ? JSON.parse(res.rows[0].data) : res.rows[0].data;

    if (Date.now() > Number(record.expiresAt)) {
      await client.query('DELETE FROM shopit_otps WHERE key = $1', [key]);
      return { success: false, error: 'Verification code has expired. Please request a new code.' };
    }

    if (verifyOtpHash(enteredCode.trim(), record.codeHash)) {
      await client.query('DELETE FROM shopit_otps WHERE key = $1', [key]);
      return { success: true, record };
    }

    const nextAttempts = Math.max(0, Number(record.attemptsRemaining) - 1);
    if (nextAttempts <= 0) {
      await client.query('DELETE FROM shopit_otps WHERE key = $1', [key]);
      return {
        success: false,
        attemptsRemaining: 0,
        error: 'Too many incorrect attempts. This verification code has been invalidated. Request a new code.',
      };
    }

    record.attemptsRemaining = nextAttempts;
    await client.query(
      'UPDATE shopit_otps SET data = $1 WHERE key = $2',
      [JSON.stringify(record), key]
    );

    return {
      success: false,
      attemptsRemaining: nextAttempts,
      error: `Invalid verification code. ${nextAttempts} attempt(s) remaining.`,
    };
  });
}

/**
 * Issues a single-use server token proving an email passed OTP verification for 'signup'.
 */
export async function issueSignupVerificationToken(email: string): Promise<string> {
  const cleanEmail = email.trim().toLowerCase();
  const rawToken = 'sproof_' + crypto.randomBytes(32).toString('hex');
  const signupKey = deriveSubKey('signup-proof', 32);
  const tokenHash = crypto
    .createHmac('sha256', signupKey)
    .update(`${cleanEmail}:${rawToken}`)
    .digest('hex');
  const expiresAt = Date.now() + SIGNUP_PROOF_TTL_MS;

  await dbQuery(
    `INSERT INTO shopit_verified_signups (email, token_hash, expires_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET token_hash = $2, expires_at = $3`,
    [cleanEmail, tokenHash, expiresAt]
  );
  return rawToken;
}

/**
 * Validates and consumes a signup verification token inside an existing PostgreSQL transaction
 * so `shopit_verified_signups` consumption and `shopit_users` creation commit or roll back together.
 */
export async function consumeSignupVerificationTokenInTx(
  client: any,
  email: string,
  rawToken: string
): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase();
  if (!rawToken || typeof rawToken !== 'string') return false;

  const signupKey = deriveSubKey('signup-proof', 32);
  const expectedHash = crypto
    .createHmac('sha256', signupKey)
    .update(`${cleanEmail}:${rawToken.trim()}`)
    .digest('hex');

  const res = await client.query(
    'SELECT token_hash, expires_at FROM shopit_verified_signups WHERE email = $1 FOR UPDATE',
    [cleanEmail]
  );
  if (res.rows.length === 0) return false;

  const row = res.rows[0];
  if (Date.now() > Number(row.expires_at)) {
    await client.query('DELETE FROM shopit_verified_signups WHERE email = $1', [cleanEmail]);
    return false;
  }

  const storedBuf = Buffer.from(String(row.token_hash));
  const expectedBuf = Buffer.from(expectedHash);
  if (storedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(storedBuf, expectedBuf)) {
    return false;
  }

  await client.query('DELETE FROM shopit_verified_signups WHERE email = $1', [cleanEmail]);
  return true;
}

/**
 * Atomically consumes and validates a signup verification token before creating a user account.
 */
export async function consumeSignupVerificationToken(email: string, rawToken: string): Promise<boolean> {
  return withTransaction(client => consumeSignupVerificationTokenInTx(client, email, rawToken));
}

// -------------------------------------------------------------
// Payment Records Store (PostgreSQL Authoritative)
// -------------------------------------------------------------

export interface PaymentRecord {
  reference: string;
  orderId: string;
  amountKobo: number;
  amountNaira: number;
  currency: string;
  channel: string;
  status: 'pending' | 'pending_payment' | 'paid' | 'failed' | 'refunded';
  webhookReceived: boolean;
  customerEmail: string;
  data?: any;
  createdAt: string;
  updatedAt: string;
}

export async function savePaymentRecord(record: PaymentRecord): Promise<void> {
  const amountKobo = Number.isFinite(Number(record.amountKobo)) && Number(record.amountKobo) > 0
    ? Math.round(Number(record.amountKobo))
    : Math.round(Number(record.amountNaira || 0) * 100);
  await dbQuery(
    `INSERT INTO shopit_payments (
      reference, order_id, amount_kobo, currency, channel, status, webhook_received, customer_email, data, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
    ON CONFLICT (reference) DO UPDATE SET
      status = $6,
      webhook_received = $7,
      channel = COALESCE($5, shopit_payments.channel),
      updated_at = NOW(),
      data = $9`,
    [
      record.reference,
      record.orderId,
      amountKobo,
      record.currency || 'NGN',
      record.channel?.trim() || null,
      record.status,
      record.webhookReceived,
      record.customerEmail,
      JSON.stringify(record.data || {}),
    ]
  );
}

export async function getPaymentRecord(reference: string): Promise<PaymentRecord | null> {
  const res = await dbQuery('SELECT * FROM shopit_payments WHERE reference = $1', [reference]);
  if (res.rows.length > 0) {
    const row = res.rows[0];
    const amountKobo = Number(row.amount_kobo || 0);
    return {
      reference: row.reference,
      orderId: row.order_id,
      amountKobo,
      amountNaira: Math.round(amountKobo) / 100,
      currency: row.currency,
      channel: row.channel,
      status: row.status,
      webhookReceived: Boolean(row.webhook_received),
      customerEmail: row.customer_email,
      data: row.data,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
    };
  }
  return null;
}

export async function getAllPaymentRecords(): Promise<PaymentRecord[]> {
  const res = await dbQuery('SELECT * FROM shopit_payments ORDER BY created_at DESC LIMIT 200');
  return res.rows.map((row: any) => {
    const amountKobo = Number(row.amount_kobo || 0);
    return {
      reference: row.reference,
      orderId: row.order_id,
      amountKobo,
      amountNaira: Math.round(amountKobo) / 100,
      currency: row.currency,
      channel: row.channel,
      status: row.status,
      webhookReceived: Boolean(row.webhook_received),
      customerEmail: row.customer_email,
      data: row.data,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
    };
  });
}

// -------------------------------------------------------------
// Report Records Store (PostgreSQL Authoritative)
// -------------------------------------------------------------

export interface ReportRecord {
  id: string;
  targetType: 'product' | 'seller' | 'review' | 'chat' | 'chat_message';
  targetId: string;
  targetTitle: string;
  reporterId?: string;
  reporterEmail?: string;
  reason: string;
  details: string;
  status: 'new' | 'open' | 'reviewing' | 'resolved' | 'dismissed';
  actionLogs: Array<{ action: string; note: string; timestamp: string }>;
  createdAt: string;
}

export async function saveReportRecord(report: ReportRecord): Promise<void> {
  await dbQuery(
    `INSERT INTO shopit_reports (id, target_type, target_id, target_title, reporter_id, reporter_email, reason, details, status, action_logs, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
     ON CONFLICT (id) DO UPDATE SET status = $9, action_logs = $10, updated_at = NOW()`,
    [
      report.id,
      report.targetType,
      report.targetId,
      report.targetTitle,
      report.reporterId || null,
      report.reporterEmail || null,
      report.reason,
      report.details || '',
      report.status,
      JSON.stringify(report.actionLogs || []),
    ]
  );
}

export async function getAllReportRecords(): Promise<ReportRecord[]> {
  const res = await dbQuery('SELECT * FROM shopit_reports ORDER BY created_at DESC LIMIT 200');
  return res.rows.map((row: any) => ({
    id: row.id,
    targetType: row.target_type,
    targetId: row.target_id,
    targetTitle: row.target_title,
    reporterId: row.reporter_id || undefined,
    reporterEmail: row.reporter_email,
    reason: row.reason,
    details: row.details || '',
    status: row.status || 'new',
    actionLogs: parseJsonArray(row.action_logs),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  }));
}

export async function updateReportStatus(
  reportId: string,
  status: 'new' | 'open' | 'reviewing' | 'resolved' | 'dismissed',
  actionNote?: string,
  actionLabel?: string
): Promise<void> {
  const existing = await dbQuery('SELECT action_logs FROM shopit_reports WHERE id = $1', [reportId]);
  const logs = parseJsonArray<{ action: string; note: string; timestamp: string }>(existing.rows[0]?.action_logs);
  if (actionNote || actionLabel) {
    logs.push({
      action: actionLabel || `Status changed to ${status}`,
      note: actionNote || '',
      timestamp: new Date().toISOString(),
    });
  }
  await dbQuery('UPDATE shopit_reports SET status = $1, action_logs = $2, updated_at = NOW() WHERE id = $3', [
    status,
    JSON.stringify(logs),
    reportId,
  ]);
}

export async function pingHealth(): Promise<{
  app: 'ok';
  database: 'connected' | 'not_configured' | 'error';
  redis: 'connected' | 'not_configured' | 'error';
  timestamp: string;
}> {
  let dbStatus: 'connected' | 'not_configured' | 'error' = 'not_configured';
  let redisStatus: 'connected' | 'not_configured' | 'error' = 'not_configured';

  try {
    const pg = await pingPostgres();
    dbStatus = pg.ok ? 'connected' : 'error';
  } catch {
    dbStatus = 'error';
  }

  if (getKvUrl() && getKvToken()) {
    try {
      const pong = await runKvCommand('PING');
      redisStatus = pong ? 'connected' : 'error';
    } catch {
      redisStatus = 'error';
    }
  }

  return {
    app: 'ok',
    database: dbStatus,
    redis: redisStatus,
    timestamp: new Date().toISOString(),
  };
}
