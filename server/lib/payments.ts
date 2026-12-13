import crypto from 'crypto';
import { query as dbQuery, withTransaction } from '../db/postgres.js';
import { deriveSubKey } from './secrets.js';
import { renderTransactionalEmail } from '../../shared/transactionalEmails.js';

export function nairaToKobo(naira: number | string): number {
  const num = typeof naira === 'string' ? parseFloat(naira) : naira;
  return Math.round((Number.isFinite(num) ? num : 0) * 100);
}

export function koboToNaira(kobo: number | string): number {
  const num = typeof kobo === 'string' ? parseInt(kobo, 10) : kobo;
  return (Number.isFinite(num) ? num : 0) / 100;
}

export function getPaystackSecretKey(): string {
  return (process.env.PAYSTACK_SECRET_KEY || '').trim().replace(/^["']|["']$/g, '');
}

export function sanitizeGatewayErrorMessage(err: any): string {
  const raw = typeof err === 'string' ? err : err?.message || err?.gateway_response || 'Payment provider error';
  return String(raw)
    .replace(/sk_(?:live|test)_[a-zA-Z0-9]+/gi, '[REDACTED_KEY]')
    .replace(/pk_(?:live|test)_[a-zA-Z0-9]+/gi, '[REDACTED_KEY]')
    .replace(/Bearer\s+[a-zA-Z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\b\d{10,19}\b/g, '[REDACTED_ACCOUNT]')
    .slice(0, 300);
}

export function sanitizePaystackDataForStorage(raw: any, extras?: Record<string, any>): Record<string, any> {
  const src = raw && typeof raw === 'object' ? raw : {};
  const clean: Record<string, any> = {};
  const allowedKeys = [
    'paystackTransactionId',
    'gatewayResponse',
    'channel',
    'fees',
    'subaccountCode',
    'platformFeeKobo',
    'sellerShareKobo',
    'domain',
    'paidAt',
  ];
  for (const k of allowedKeys) {
    if (src[k] !== undefined && src[k] !== null) {
      clean[k] = src[k];
    }
  }
  if (extras) {
    for (const k of allowedKeys) {
      if (extras[k] !== undefined && extras[k] !== null) {
        clean[k] = extras[k];
      }
    }
  }
  return clean;
}

export function isPaymentsActive(): boolean {
  const envVal = String(process.env.PAYMENTS_ENABLED || '').toLowerCase();
  if (envVal === 'false') return false;
  if (envVal === 'true') return true;
  return Boolean(getPaystackSecretKey());
}

export function isPayoutsActive(): boolean {
  const envVal = String(process.env.PAYOUTS_ENABLED || '').toLowerCase();
  if (envVal === 'false') return false;
  if (envVal === 'true') return true;
  return Boolean(getPaystackSecretKey());
}

export async function listPaystackBanks(): Promise<Array<{ name: string; code: string; slug: string; active: boolean }>> {
  const paystackSecret = getPaystackSecretKey();
  if (!paystackSecret) {
    throw new Error('Paystack secret key is not configured on the server.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch('https://api.paystack.co/bank?country=nigeria&perPage=100', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.status || !Array.isArray(data?.data)) {
      throw new Error(sanitizeGatewayErrorMessage(data?.message || 'Unable to fetch bank list from Paystack.'));
    }
    return data.data
      .filter((b: any) => b && b.code && b.name && b.active !== false)
      .map((b: any) => ({
        name: String(b.name).trim(),
        code: String(b.code).trim(),
        slug: String(b.slug || '').trim(),
        active: b.active !== false,
      }));
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolvePaystackBankAccount(params: {
  bankCode: string;
  accountNumber: string;
}): Promise<{ accountName: string; bankCode: string; last4: string }> {
  const paystackSecret = getPaystackSecretKey();
  if (!paystackSecret) {
    throw new Error('Paystack secret key is not configured on the server.');
  }
  const bankCode = String(params.bankCode || '').trim();
  const accountNumber = String(params.accountNumber || '').replace(/\D/g, '');
  if (!bankCode || accountNumber.length !== 10) {
    throw new Error('Enter a valid bank and 10-digit NUBAN account number.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(
      `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.status || !data?.data?.account_name) {
      throw new Error(sanitizeGatewayErrorMessage(data?.message || 'Could not resolve bank account details.'));
    }
    return {
      accountName: String(data.data.account_name).trim(),
      bankCode,
      last4: accountNumber.slice(-4),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function createPaystackSubaccount(params: {
  businessName: string;
  bankCode?: string;
  settlementBank?: string;
  accountNumber: string;
  primaryContactEmail?: string;
  primaryContactName?: string;
}): Promise<{ subaccountCode: string; settlementBank: string; accountName: string }> {
  const paystackSecret = getPaystackSecretKey();
  if (!paystackSecret) {
    throw new Error('Paystack secret key is not configured on the server.');
  }
  const accountNumber = String(params.accountNumber || '').replace(/\D/g, '');
  const bankCode = String(params.settlementBank || params.bankCode || '').trim();
  const businessName = String(params.businessName || 'Shop It Seller').trim().slice(0, 120);
  if (!bankCode || accountNumber.length !== 10) {
    throw new Error('Valid bank code and 10-digit account number are required.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch('https://api.paystack.co/subaccount', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        business_name: businessName,
        settlement_bank: bankCode,
        account_number: accountNumber,
        percentage_charge: 0,
        ...(params.primaryContactEmail ? { primary_contact_email: params.primaryContactEmail } : {}),
        ...(params.primaryContactName ? { primary_contact_name: params.primaryContactName } : {}),
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.status || !data?.data?.subaccount_code) {
      throw new Error(sanitizeGatewayErrorMessage(data?.message || 'Failed to create Paystack subaccount.'));
    }
    return {
      subaccountCode: String(data.data.subaccount_code).trim(),
      settlementBank: String(data.data.settlement_bank || '').trim(),
      accountName: String(data.data.account_name || '').trim(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function updatePaystackSubaccount(
  subaccountCode: string,
  params: {
    businessName: string;
    bankCode?: string;
    settlementBank?: string;
    accountNumber: string;
    primaryContactEmail?: string;
    primaryContactName?: string;
  }
): Promise<{ subaccountCode: string; settlementBank: string; accountName: string }> {
  const paystackSecret = getPaystackSecretKey();
  if (!paystackSecret) {
    throw new Error('Paystack secret key is not configured on the server.');
  }
  const cleanCode = String(subaccountCode || '').trim();
  const accountNumber = String(params.accountNumber || '').replace(/\D/g, '');
  const bankCode = String(params.settlementBank || params.bankCode || '').trim();
  const businessName = String(params.businessName || 'Shop It Seller').trim().slice(0, 120);
  if (!cleanCode || !bankCode || accountNumber.length !== 10) {
    throw new Error('Valid subaccount code, bank code, and 10-digit account number are required.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`https://api.paystack.co/subaccount/${encodeURIComponent(cleanCode)}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        business_name: businessName,
        settlement_bank: bankCode,
        account_number: accountNumber,
        percentage_charge: 0,
        active: true,
        ...(params.primaryContactEmail ? { primary_contact_email: params.primaryContactEmail } : {}),
        ...(params.primaryContactName ? { primary_contact_name: params.primaryContactName } : {}),
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.status) {
      throw new Error(sanitizeGatewayErrorMessage(data?.message || 'Failed to update Paystack subaccount.'));
    }
    return {
      subaccountCode: String(data.data?.subaccount_code || cleanCode).trim(),
      settlementBank: String(data.data?.settlement_bank || '').trim(),
      accountName: String(data.data?.account_name || '').trim(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Tiered Shop It service fee in integer kobo (matches src/utils/pricing.ts):
 * - Under ₦2,000 (200,000 kobo) -> ₦200 (20,000 kobo)
 * - ₦2,000 to ₦10,000 -> ₦500 (50,000 kobo)
 * - Above ₦10,000 -> 5% rounded to nearest ₦50 (5,000 kobo)
 */
export function calculateTieredServiceFeeKobo(sellerPriceKobo: number): number {
  const safeKobo = Math.max(0, Math.round(Number(sellerPriceKobo) || 0));
  if (safeKobo < 200000) {
    return 20000;
  }
  if (safeKobo <= 1000000) {
    return 50000;
  }
  const rawFivePercent = safeKobo * 0.05;
  return Math.round(rawFivePercent / 5000) * 5000;
}

export function calculatePricingInKobo(sellerPriceKobo: number) {
  const serviceFeeKobo = calculateTieredServiceFeeKobo(sellerPriceKobo);
  const displayPriceKobo = sellerPriceKobo + serviceFeeKobo;
  return {
    sellerPriceKobo,
    serviceFeeKobo,
    displayPriceKobo,
    sellerPriceNaira: koboToNaira(sellerPriceKobo),
    serviceFeeNaira: koboToNaira(serviceFeeKobo),
    displayPriceNaira: koboToNaira(displayPriceKobo),
  };
}

export function calculateConfiguredServiceFeeKobo(
  sellerPriceKobo: number,
  feeSettings?: {
    firstMonthPromoFree?: boolean;
    tierLowFee?: number;
    tierMidFee?: number;
    tierHighPercentage?: number;
  }
): number {
  const safeKobo = Math.max(0, Math.round(Number(sellerPriceKobo) || 0));
  if (feeSettings?.firstMonthPromoFree) {
    return 0;
  }
  const lowKobo = feeSettings?.tierLowFee !== undefined ? Math.max(0, nairaToKobo(feeSettings.tierLowFee)) : 20000;
  const midKobo = feeSettings?.tierMidFee !== undefined ? Math.max(0, nairaToKobo(feeSettings.tierMidFee)) : 50000;
  const highPct = feeSettings?.tierHighPercentage !== undefined ? Math.max(0, Math.min(0.25, Number(feeSettings.tierHighPercentage))) : 0.05;

  if (safeKobo < 200000) return lowKobo;
  if (safeKobo <= 1000000) return midKobo;
  return Math.round((safeKobo * highPct) / 5000) * 5000;
}

// ============================================================================
// AES-256-GCM Encryption for Sensitive Identity Documents (NDPA 2023)
// Derived strictly via HKDF from APP_SECRET with label 'doc-encryption'
// ============================================================================
const IS_PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

function getDocAesKey(): Buffer {
  return deriveSubKey('doc-encryption', 32);
}

export function encryptSensitiveData(plaintext: string): string {
  const key = getDocAesKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitiveData(ciphertext: string): string {
  const parts = ciphertext.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format.');
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = getDocAesKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
  return decrypted.toString('utf8');
}

// ============================================================================
// Transactional Email & Deduplicated Admin Alert Helpers
// ============================================================================

export async function sendBrevoDirect(
  to: string,
  subject: string,
  text: string,
  html: string,
  name?: string
): Promise<boolean> {
  const apiKey = (process.env.BREVO_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  if (!apiKey || apiKey.startsWith('xkeysib-...')) {
    if (!IS_PROD) {
      console.log(`[Brevo Dev Log] To: ${to} | Subject: ${subject}`);
    } else {
      console.error('[Brevo Critical] BREVO_API_KEY missing in production.');
    }
    return false;
  }

  try {
    const emailFrom = (process.env.EMAIL_FROM || 'shopitverified@gmail.com').trim().replace(/^["']|["']$/g, '');
    const emailFromName = (process.env.EMAIL_FROM_NAME || 'Shop It').trim().replace(/^["']|["']$/g, '');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: emailFromName, email: emailFrom },
        to: [{ email: to, name: name || to.split('@')[0] }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok;
  } catch (err: any) {
    console.warn('[Brevo Direct Warning]:', err.message);
    return false;
  }
}

function escapeHtmlSafe(str: any): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function sendAdminAlert(
  key: string,
  subject: string,
  htmlDetails: string
): Promise<void> {
  try {
    const ins = await dbQuery(
      'INSERT INTO shopit_admin_alerts (alert_key, alert_type, title, message, created_at) VALUES ($1, $2, $3, $4, NOW()) ON CONFLICT (alert_key) DO NOTHING RETURNING alert_key',
      [key, 'security', subject, htmlDetails]
    );
    if (ins.rows.length === 0) return;
  } catch {
    // Allow dispatch once if dedup table temporarily unavailable
  }

  const safeSubject = escapeHtmlSafe(subject);
  const adminEmail = (process.env.ADMIN_ALERT_EMAIL || 'shopitverified@gmail.com').trim();
  try {
    await sendBrevoDirect(
      adminEmail,
      `[Shop It Alert] ${subject}`,
      subject,
      `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #1e293b; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <div style="margin-bottom: 16px;">
          <span style="background: #FF6B00; color: #ffffff; padding: 4px 8px; border-radius: 6px; font-size: 11px; font-weight: 800; text-transform: uppercase;">Admin Notification</span>
          <h2 style="color: #0f172a; margin: 8px 0 0; font-size: 18px;">${safeSubject}</h2>
        </div>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; font-size: 14px; line-height: 1.6;">
          ${htmlDetails}
        </div>
        <div style="margin-top: 20px; padding-top: 14px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px;">
          Shop It Operations &amp; Safety Alert · Sent to <strong>${escapeHtmlSafe(adminEmail)}</strong>
        </div>
      </div>`,
      'Shop It Admin'
    );
  } catch (err: any) {
    console.warn('[Admin Alert Warning]', err.message);
  }
}

// ============================================================================
// Order Expiration & Stock Restoration Helpers
// ============================================================================

export async function restoreOrderStockInTx(client: any, order: any): Promise<void> {
  if (!order.stock_reserved) return;
  const items: any[] = Array.isArray(order.items) ? order.items : [];
  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    if (item.productId) {
      await client.query(
        'UPDATE shopit_products SET stock = stock + $1, is_sold_out = false, updated_at = NOW() WHERE id = $2',
        [qty, item.productId]
      );
    }
  }
  await client.query('UPDATE shopit_orders SET stock_reserved = false, updated_at = NOW() WHERE id = $1', [order.id]);
  await client
    .query(
      `UPDATE shopit_chat_offers
       SET status = 'accepted', used_in_order_id = NULL, updated_at = NOW()
       WHERE used_in_order_id = $1 AND status = 'used'`,
      [order.id]
    )
    .catch(() => {});
}

export async function expireStalePendingOrders(batchLimit = 50): Promise<{
  expiredCount: number;
  orderIds: string[];
  purgedDocsCount: number;
}> {
  const safeLimit = Math.max(1, Math.min(100, Math.floor(batchLimit)));
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const result = await withTransaction(async client => {
    const staleRes = await client.query(
      `SELECT id, status, items, stock_reserved, expires_at, created_at
       FROM shopit_orders
       WHERE status = 'pending_payment'
         AND (
           (expires_at IS NOT NULL AND expires_at <= NOW())
           OR (expires_at IS NULL AND created_at < NOW() - INTERVAL '60 minutes')
         )
       ORDER BY created_at ASC
       LIMIT $1
       FOR UPDATE`,
      [safeLimit]
    );

    const expiredIds: string[] = [];
    for (const row of staleRes.rows) {
      await restoreOrderStockInTx(client, row);
      await client.query(
        `UPDATE shopit_orders
         SET status = 'cancelled',
             stock_reserved = false,
             notes = COALESCE(notes || ' | ', '') || 'Expired without completed payment',
             updated_at = NOW()
         WHERE id = $1`,
        [row.id]
      );
      await client.query(
        `UPDATE shopit_payments
         SET status = 'expired', updated_at = NOW()
         WHERE order_id = $1 AND status IN ('pending', 'pending_payment')`,
        [row.id]
      );
      await client.query(
        `INSERT INTO shopit_order_status_history (id, order_id, previous_status, new_status, changed_by, notes, created_at)
         VALUES ($1, $2, 'pending_payment', 'cancelled', 'expire_orders_cron', 'Pending order expired (60m window) and reserved stock restored.', NOW())`,
        [`osh_exp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`, row.id]
      );
      expiredIds.push(row.id);
    }

    // Safety fallback purge of any orphaned completed KYC docs older than 30 days
    const purgedRes = await client.query(
      `DELETE FROM shopit_verification_documents
       WHERE created_at < $1
         AND seller_id IN (
           SELECT seller_id FROM shopit_verifications
           WHERE status IN ('verified', 'approved', 'rejected') AND submitted_at < $1
         )
       RETURNING id`,
      [thirtyDaysAgo]
    );
    await client.query(
      `UPDATE shopit_verifications
       SET document_url = '[Purged after 30 days]',
           selfie_url = '[Purged after 30 days]',
           updated_at = NOW()
       WHERE submitted_at < $1
         AND status IN ('verified', 'approved', 'rejected')
         AND (
           COALESCE(document_url, '') <> '[Purged after 30 days]'
           OR COALESCE(selfie_url, '') <> '[Purged after 30 days]'
         )`,
      [thirtyDaysAgo]
    );

    return {
      expiredCount: expiredIds.length,
      orderIds: expiredIds,
      purgedDocsCount: purgedRes.rowCount || 0,
    };
  });
  return result;
}

/**
 * Lazy pending-order expiration executed inline when checkout, order, or wallet traffic arrives.
 * Fast existence probe avoids transaction overhead when nothing is due.
 */
export async function runLazyPendingOrderExpiry(): Promise<number> {
  try {
    const dueCheck = await dbQuery(
      `SELECT id
       FROM shopit_orders
       WHERE status = 'pending_payment'
         AND (
           (expires_at IS NOT NULL AND expires_at <= NOW())
           OR (expires_at IS NULL AND created_at < NOW() - INTERVAL '60 minutes')
         )
       LIMIT 1`
    );
    if (dueCheck.rows.length === 0) return 0;
    const res = await expireStalePendingOrders(50);
    return res.expiredCount;
  } catch {
    return 0;
  }
}

// ============================================================================
// Atomic Server-Side Payment Settlement (Shared by Webhook & Verify Endpoint)
// ============================================================================

export interface SettleOrderResult {
  found: boolean;
  committed: boolean;
  alreadyPaid: boolean;
  amountMismatch?: boolean;
  currencyMismatch?: boolean;
  expired?: boolean;
  invalidState?: string;
  order?: any;
}

export async function commitPaidOrderTransaction(params: {
  reference: string;
  confirmedAmountKobo: number;
  currency: string;
  channel: string;
  webhookReceived: boolean;
  customerEmail?: string;
  gatewayData?: any;
  metadata?: any;
  source: string;
}): Promise<SettleOrderResult> {
  const cleanCurrency = String(params.currency || '').trim().toUpperCase();
  if (cleanCurrency !== 'NGN') {
    return { found: true, committed: false, alreadyPaid: false, currencyMismatch: true };
  }

  const sanitizedGateway = sanitizePaystackDataForStorage(params.gatewayData);
  const lateAlertHolder: { alert: { orderId: string; amountNaira: number; txRef: string; gatewayId: any } | null } = {
    alert: null,
  };

  const txResult = await withTransaction(async client => {
    const metaOrderId = String(params.metadata?.orderId || '').trim();
    let orderRes = await client.query(
      'SELECT * FROM shopit_orders WHERE payment_reference = $1 FOR UPDATE',
      [params.reference]
    );

    if (orderRes.rows.length === 0 && metaOrderId) {
      orderRes = await client.query(
        'SELECT * FROM shopit_orders WHERE id = $1 FOR UPDATE',
        [metaOrderId]
      );
      if (orderRes.rows.length > 0 && !orderRes.rows[0].payment_reference) {
        await client.query('UPDATE shopit_orders SET payment_reference = $1 WHERE id = $2', [
          params.reference,
          metaOrderId,
        ]);
        orderRes.rows[0].payment_reference = params.reference;
      }
    }

    if (orderRes.rows.length === 0) {
      return { found: false, committed: false, alreadyPaid: false } as SettleOrderResult;
    }

    const order = orderRes.rows[0];
    const paidStatuses = ['paid', 'confirmed', 'packed', 'shipped', 'delivered', 'completed'];

    if (paidStatuses.includes(order.status) || order.payment_status === 'paid') {
      if (params.webhookReceived || sanitizedGateway.paystackTransactionId) {
        const payRowRes = await client.query('SELECT data FROM shopit_payments WHERE reference = $1', [params.reference]);
        const rawExisting = payRowRes.rows[0]?.data;
        let existingObj: Record<string, any> = {};
        if (rawExisting) {
          existingObj =
            typeof rawExisting === 'string'
              ? (() => {
                  try {
                    return JSON.parse(rawExisting);
                  } catch {
                    return {};
                  }
                })()
              : typeof rawExisting === 'object'
                ? rawExisting
                : {};
        }
        const mergedData = sanitizePaystackDataForStorage({ ...existingObj, ...sanitizedGateway });
        await client.query(
          `UPDATE shopit_payments
           SET webhook_received = COALESCE(webhook_received, false) OR $1,
               verified_at = COALESCE(verified_at, NOW()),
               data = $2,
               updated_at = NOW()
           WHERE reference = $3`,
          [params.webhookReceived, JSON.stringify(mergedData), params.reference]
        );
      }
      return { found: true, committed: false, alreadyPaid: true, order } as SettleOrderResult;
    }

    const expectedKobo = Number(order.grand_total_kobo || 0);
    const confirmedKobo = Number(params.confirmedAmountKobo);
    if (!Number.isFinite(confirmedKobo) || confirmedKobo <= 0 || confirmedKobo !== expectedKobo) {
      return {
        found: true,
        committed: false,
        alreadyPaid: false,
        amountMismatch: true,
        order,
      } as SettleOrderResult;
    }

    // Check if pending order expired before payment arrived (or was already cancelled)
    const isExpired =
      order.status === 'cancelled' ||
      (order.status === 'pending_payment' &&
        order.expires_at &&
        new Date(order.expires_at).getTime() <= Date.now());

    if (isExpired) {
      if (order.status === 'pending_payment') {
        await restoreOrderStockInTx(client, order);
        await client.query(
          `UPDATE shopit_orders
           SET status = 'cancelled',
               payment_status = 'late_after_expiry',
               stock_reserved = false,
               notes = COALESCE(notes || ' | ', '') || 'Late payment received after expiry',
               updated_at = NOW()
           WHERE id = $1`,
          [order.id]
        );
        await client.query(
          `INSERT INTO shopit_order_status_history (id, order_id, previous_status, new_status, changed_by, notes, created_at)
           VALUES ($1, $2, 'pending_payment', 'cancelled', $3, 'Late payment received after expiry; stock restored and flagged for refund.', NOW())`,
          [`osh_late_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`, order.id, params.source]
        );
      }

      await client.query(
        `INSERT INTO shopit_payments (
          reference, order_id, seller_id, amount_kobo, platform_fee_kobo, seller_share_kobo, subaccount_code,
          currency, channel, status, webhook_received, verified_at, customer_email, data, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'NGN', $8, 'late_after_expiry', $9, NOW(), $10, $11, NOW())
        ON CONFLICT (reference) DO UPDATE SET
          status = 'late_after_expiry',
          webhook_received = COALESCE(shopit_payments.webhook_received, false) OR $9,
          verified_at = COALESCE(shopit_payments.verified_at, NOW()),
          data = $11,
          updated_at = NOW()`,
        [
          params.reference,
          order.id,
          order.seller_id || params.metadata?.sellerId || null,
          params.confirmedAmountKobo,
          Math.max(0, Number(order.service_fee_kobo || 0) - Number(order.discount_total_kobo || 0)),
          Number(order.seller_share_kobo || 0),
          order.paystack_subaccount_code || params.metadata?.subaccountCode || null,
          params.channel || 'online',
          params.webhookReceived,
          params.customerEmail || order.buyer_email || '',
          JSON.stringify(sanitizedGateway),
        ]
      );

      lateAlertHolder.alert = {
        orderId: order.id,
        amountNaira: koboToNaira(params.confirmedAmountKobo),
        txRef: params.reference,
        gatewayId: sanitizedGateway.paystackTransactionId || 'N/A',
      };

      return {
        found: true,
        committed: false,
        alreadyPaid: false,
        expired: true,
        invalidState: 'cancelled',
        order,
      } as SettleOrderResult;
    }

    if (order.status !== 'pending_payment') {
      return {
        found: true,
        committed: false,
        alreadyPaid: false,
        invalidState: order.status,
        order,
      } as SettleOrderResult;
    }

    const cleanChannel = String(params.channel || 'online')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .slice(0, 32);
    const confirmedPaymentMethod = cleanChannel ? `paystack_${cleanChannel}` : 'online';

    const items: any[] = Array.isArray(order.items)
      ? order.items
      : typeof order.items === 'string'
        ? (() => {
            try {
              return JSON.parse(order.items);
            } catch {
              return [];
            }
          })()
        : [];
    const sellerTotalsKobo: Record<string, number> = {};

    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      if (item.productId && !order.stock_reserved) {
        const pRes = await client.query('SELECT stock FROM shopit_products WHERE id = $1 FOR UPDATE', [item.productId]);
        if (pRes.rows.length > 0) {
          const nextStock = Math.max(0, parseInt(String(pRes.rows[0].stock || '0'), 10) - qty);
          await client.query(
            'UPDATE shopit_products SET stock = $1, is_sold_out = $2, updated_at = NOW() WHERE id = $3',
            [nextStock, nextStock <= 0, item.productId]
          );
        }
      }
      if (item.sellerId) {
        const itemTotalKobo = (Number(item.sellerPriceKobo) || Math.round(Number(item.sellerPrice || 0) * 100)) * qty;
        sellerTotalsKobo[item.sellerId] = (sellerTotalsKobo[item.sellerId] || 0) + itemTotalKobo;
      }
    }

    const primarySellerId = order.seller_id || Object.keys(sellerTotalsKobo)[0] || params.metadata?.sellerId || null;
    const subaccountCode = order.paystack_subaccount_code || params.metadata?.subaccountCode || null;
    const computedSellerSumKobo = Object.values(sellerTotalsKobo).reduce((a, b) => a + b, 0);
    const sellerShareKobo =
      Number(order.seller_share_kobo || 0) > 0
        ? Number(order.seller_share_kobo)
        : Number(params.metadata?.sellerShareKobo || 0) || computedSellerSumKobo;
    const platformFeeKobo = Math.max(0, expectedKobo - sellerShareKobo);

    // 1. Update order strictly from pending_payment -> paid
    await client.query(
      `UPDATE shopit_orders
       SET status = 'paid',
           payment_status = 'paid',
           seller_id = COALESCE(seller_id, $3),
           seller_share_kobo = CASE WHEN COALESCE(seller_share_kobo, 0) > 0 THEN seller_share_kobo ELSE $4 END,
           paystack_subaccount_code = COALESCE(paystack_subaccount_code, $5),
           payment_method = $2,
           stock_reserved = true,
           paid_at = COALESCE(paid_at, NOW()),
           auto_release_at = NOW() + INTERVAL '5 days',
           updated_at = NOW()
       WHERE id = $1 AND status = 'pending_payment'`,
      [order.id, confirmedPaymentMethod, primarySellerId, sellerShareKobo, subaccountCode]
    );

    order.seller_id = order.seller_id || primarySellerId;
    order.seller_share_kobo = sellerShareKobo;
    order.payment_status = 'paid';
    order.paystack_subaccount_code = subaccountCode;

    // 2. Append order status history
    await client.query(
      `INSERT INTO shopit_order_status_history (
        id, order_id, previous_status, new_status, changed_by, notes, created_at
      ) VALUES ($1, $2, 'pending_payment', 'paid', $3, $4, NOW())`,
      [
        `osh_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        order.id,
        params.source,
        subaccountCode
          ? `Payment verified via Paystack (${cleanChannel || 'online'}). Automatic subaccount payout to seller bank.`
          : `Payment verified via Paystack (${cleanChannel || 'online'}) into escrow.`,
      ]
    );

    if (order.coupon_code) {
      await client.query(
        'UPDATE shopit_coupons SET current_uses = current_uses + 1 WHERE code = $1',
        [String(order.coupon_code).trim().toUpperCase()]
      );
    }

    const enrichedGatewayData = sanitizePaystackDataForStorage(sanitizedGateway, {
      subaccountCode,
      platformFeeKobo,
      sellerShareKobo,
    });

    // 3. Persist/update shopit_payments inside the same transaction
    await client.query(
      `INSERT INTO shopit_payments (
        reference, order_id, seller_id, amount_kobo, platform_fee_kobo, seller_share_kobo, subaccount_code,
        currency, channel, status, failure_reason, webhook_received, verified_at, customer_email, data, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'NGN', $8, 'paid', NULL, $9, NOW(), $10, $11, NOW())
      ON CONFLICT (reference) DO UPDATE SET
        seller_id = COALESCE(shopit_payments.seller_id, $3),
        platform_fee_kobo = $5,
        seller_share_kobo = $6,
        subaccount_code = COALESCE(shopit_payments.subaccount_code, $7),
        status = 'paid',
        failure_reason = NULL,
        webhook_received = COALESCE(shopit_payments.webhook_received, false) OR $9,
        verified_at = COALESCE(shopit_payments.verified_at, NOW()),
        channel = COALESCE($8, shopit_payments.channel),
        data = $11,
        updated_at = NOW()`,
      [
        params.reference,
        order.id,
        primarySellerId,
        expectedKobo,
        platformFeeKobo,
        sellerShareKobo,
        subaccountCode,
        params.channel || 'online',
        params.webhookReceived,
        params.customerEmail || order.buyer_email || '',
        JSON.stringify(enrichedGatewayData),
      ]
    );

    // 4. Record seller ledger entry idempotently:
    // If order uses Paystack subaccount split, Paystack automatically settles seller_share directly to their bank
    // so we record an audit ledger entry ('split_payout', balance_type 'direct') WITHOUT double-crediting escrow wallet.
    const sellerEntries =
      Object.keys(sellerTotalsKobo).length > 0
        ? Object.entries(sellerTotalsKobo)
        : primarySellerId
          ? [[primarySellerId, sellerShareKobo] as [string, number]]
          : [];

    for (const [sId, sellerEarningsKobo] of sellerEntries) {
      await client.query(
        `INSERT INTO shopit_wallets (
          seller_id, is_frozen,
          pending_balance_kobo, available_balance_kobo, total_withdrawn_kobo, created_at, updated_at
        ) VALUES ($1, false, 0, 0, 0, NOW(), NOW())
        ON CONFLICT (seller_id) DO NOTHING`,
        [sId]
      );

      const wRes = await client.query(
        'SELECT pending_balance_kobo, available_balance_kobo FROM shopit_wallets WHERE seller_id = $1 FOR UPDATE',
        [sId]
      );
      const currentPendingKobo = parseInt(wRes.rows[0]?.pending_balance_kobo || '0', 10);
      const currentAvailKobo = parseInt(wRes.rows[0]?.available_balance_kobo || '0', 10);

      if (subaccountCode) {
        const directShare = Object.keys(sellerTotalsKobo).length === 1 ? sellerShareKobo : sellerEarningsKobo;
        const idempotencyKey = `split_payout:${order.id}:${sId}`;
        await client.query(
          `INSERT INTO shopit_ledger_entries (
            id, wallet_id, order_id, type, balance_type, status,
            amount_kobo, fee_kobo, balance_after_kobo, description, reference, idempotency_key, created_at
          ) VALUES (
            $1, $2, $3, 'split_payout', 'direct', 'settled_via_paystack',
            $4, $5, $6, $7, $8, $9, NOW()
          )
          ON CONFLICT (idempotency_key) DO NOTHING`,
          [
            `LEDGER-SPLIT-${order.id}-${sId.slice(-6)}`,
            sId,
            order.id,
            directShare,
            platformFeeKobo,
            currentAvailKobo,
            `Automatic Paystack subaccount payout for Order #${order.id}`,
            params.reference,
            idempotencyKey,
          ]
        );
      } else {
        const newPendingKobo = currentPendingKobo + sellerEarningsKobo;
        const idempotencyKey = `sale_pending:${order.id}:${sId}`;
        const ledgerIns = await client.query(
          `INSERT INTO shopit_ledger_entries (
            id, wallet_id, order_id, type, balance_type, status,
            amount_kobo, fee_kobo, balance_after_kobo, description, reference, idempotency_key, created_at
          ) VALUES (
            $1, $2, $3, 'sale_pending', 'pending', 'held',
            $4, 0, $5, $6, $7, $8, NOW()
          )
          ON CONFLICT (idempotency_key) DO NOTHING
          RETURNING id`,
          [
            `LEDGER-PEND-${order.id}-${sId.slice(-6)}`,
            sId,
            order.id,
            sellerEarningsKobo,
            newPendingKobo,
            `Escrow holding for Order #${order.id}`,
            params.reference,
            idempotencyKey,
          ]
        );

        if (ledgerIns.rows.length > 0) {
          await client.query(
            `UPDATE shopit_wallets
             SET pending_balance_kobo = $1,
                 updated_at = NOW()
             WHERE seller_id = $2`,
            [newPendingKobo, sId]
          );
        }
      }
    }

    // 5. Selectively remove only paid order items from buyer's persistent cart (preserves other sellers' items in multi-seller carts)
    if (order.buyer_id) {
      const cartRes = await client.query('SELECT items FROM shopit_carts WHERE user_id = $1 FOR UPDATE', [order.buyer_id]);
      if (cartRes.rows.length > 0) {
        let cartItems: any[] = [];
        try {
          cartItems = Array.isArray(cartRes.rows[0].items)
            ? cartRes.rows[0].items
            : JSON.parse(String(cartRes.rows[0].items || '[]'));
        } catch {
          cartItems = [];
        }
        const paidProductIds = new Set(items.map((it: any) => String(it.productId || '')).filter(Boolean));
        const remaining = Array.isArray(cartItems)
          ? cartItems.filter((ci: any) => {
              const pId = String(ci?.product?.id || ci?.productId || '');
              const sId = String(ci?.product?.sellerId || ci?.sellerId || '');
              if (primarySellerId && sId && sId === String(primarySellerId)) return false;
              if (pId && paidProductIds.has(pId)) return false;
              return true;
            })
          : [];
        if (remaining.length === 0) {
          await client.query('DELETE FROM shopit_carts WHERE user_id = $1', [order.buyer_id]);
        } else {
          await client.query('UPDATE shopit_carts SET items = $1, updated_at = NOW() WHERE user_id = $2', [
            JSON.stringify(remaining),
            order.buyer_id,
          ]);
        }
      }
    }

    return { found: true, committed: true, alreadyPaid: false, order } as SettleOrderResult;
  });

  if (lateAlertHolder.alert) {
    const alertInfo = lateAlertHolder.alert;
    await sendAdminAlert(
      `late_payment_${alertInfo.txRef}`,
      `Late Payment Received for Expired Order #${alertInfo.orderId}`,
      `Paystack confirmed a payment after the checkout order expired/cancelled.<br/>
       Order ID: <strong>#${escapeHtmlSafe(alertInfo.orderId)}</strong><br/>
       Reference: <code>${escapeHtmlSafe(alertInfo.txRef)}</code><br/>
       Paystack TX ID: <code>${escapeHtmlSafe(alertInfo.gatewayId)}</code><br/>
       Amount: <strong>₦${alertInfo.amountNaira.toLocaleString()}</strong><br/>
       Action Required: Issue refund to buyer via Admin Panel.`
    ).catch(() => {});
  }

  // Post-commit awaiting notifications & high-value alert
  if (txResult.committed && txResult.order) {
    const order = txResult.order;
    const items: any[] = Array.isArray(order.items)
      ? order.items
      : typeof order.items === 'string'
        ? (() => {
            try {
              const parsed = JSON.parse(order.items);
              return Array.isArray(parsed) ? parsed : [];
            } catch {
              return [];
            }
          })()
        : [];
    const sellerIds = Array.from(new Set(items.map(i => i.sellerId).filter(Boolean)));

    try {
      const emailTasks: Promise<any>[] = [];
      const firstTitle = items[0]?.title || 'handmade craft';
      const extraCount = items.length > 1 ? ` + ${items.length - 1} more` : '';
      const totalNaira = koboToNaira(order.grand_total_kobo || 0);

      // In-app notification for Buyer: new_order
      if (order.buyer_id) {
        emailTasks.push(
          dbQuery(
            `INSERT INTO shopit_notifications (id, user_id, title, message, type, is_read, link, created_at)
             VALUES ($1, $2, $3, $4, 'new_order', false, $5, NOW())`,
            [
              `notif_ord_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
              order.buyer_id,
              `Order Placed (#${order.id})`,
              `Payment of ₦${totalNaira.toLocaleString()} confirmed for ${firstTitle}${extraCount}. Track your order step-by-step.`,
              `/orders?order=${encodeURIComponent(order.id)}`,
            ]
          )
        );
      }

      const buyerEmail = params.customerEmail || order.buyer_email;
      if (buyerEmail) {
        const buyerMail = renderTransactionalEmail('order_placed_buyer', {
          name: order.buyer_name || 'Customer',
          order_id: order.id,
          total: totalNaira,
        });
        emailTasks.push(sendBrevoDirect(buyerEmail, buyerMail.subject, buyerMail.text, buyerMail.html, order.buyer_name));
      }

      for (const sId of sellerIds) {
        const sRes = await dbQuery('SELECT user_id, email, shop_name FROM shopit_sellers WHERE id = $1 OR user_id = $1 LIMIT 1', [sId]);
        const targetSellerUserId = sRes.rows[0]?.user_id || sId;
        const sellerItems = items.filter(i => i.sellerId === sId);
        const sellerSummary = sellerItems.map(i => `${i.title || 'Item'} ×${i.quantity || 1}`).join(', ').slice(0, 120);
        const sellerGrossKobo = sellerItems.reduce(
          (sum, it) => sum + (Number(it.sellerPriceKobo) || Math.round(Number(it.sellerPrice || 0) * 100)) * Math.max(1, Number(it.quantity) || 1),
          0
        );

        // In-app notification for Seller: item_sold
        if (targetSellerUserId) {
          emailTasks.push(
            dbQuery(
              `INSERT INTO shopit_notifications (id, user_id, title, message, type, is_read, link, created_at)
               VALUES ($1, $2, $3, $4, 'item_sold', false, $5, NOW())`,
              [
                `notif_sold_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
                targetSellerUserId,
                `Item Sold! (#${order.id})`,
                `Sold ${sellerSummary || 'handmade item'} (₦${koboToNaira(sellerGrossKobo).toLocaleString()} in escrow). Confirm order in Seller Studio.`,
                `/dashboard?tab=orders&order=${encodeURIComponent(order.id)}`,
              ]
            )
          );
        }

        const sellerEmail = sRes.rows[0]?.email;
        if (sellerEmail) {
          const sMail = renderTransactionalEmail('new_order_seller', {
            name: sRes.rows[0]?.shop_name || 'Artisan',
            order_id: order.id,
            item: sellerItems[0]?.title || 'Craft item',
          });
          emailTasks.push(sendBrevoDirect(sellerEmail, sMail.subject, sMail.text, sMail.html, sRes.rows[0]?.shop_name));
        }
      }

      const settledKobo = Number(order.grand_total_kobo) || Number(params.confirmedAmountKobo);
      if (settledKobo >= 5000000) {
        emailTasks.push(
          sendAdminAlert(
            `high_order_${params.reference}`,
            `High-Value Order Confirmed (₦${koboToNaira(settledKobo).toLocaleString()})`,
            `An order above ₦50,000 has been verified and committed to Escrow.<br/>
             Order ID: <strong>#${escapeHtmlSafe(order.id)}</strong><br/>
             Amount: <strong>₦${koboToNaira(settledKobo).toLocaleString()}</strong><br/>
             Payment Channel: <strong>${escapeHtmlSafe(params.channel || 'online')}</strong>`
          )
        );
      }

      await Promise.allSettled(emailTasks);
    } catch {}
  }

  return txResult;
}

export async function recordFailedOrderPayment(params: {
  reference: string;
  reason?: string;
  channel?: string;
  webhookReceived?: boolean;
}): Promise<void> {
  const safeReason = sanitizeGatewayErrorMessage(params.reason || 'Payment failed or was abandoned');
  await withTransaction(async client => {
    const ordRes = await client.query(
      'SELECT id, payment_status, status FROM shopit_orders WHERE payment_reference = $1 FOR UPDATE',
      [params.reference]
    );
    const order = ordRes.rows[0];
    if (order && order.payment_status !== 'paid' && order.status === 'pending_payment') {
      await client.query(
        `UPDATE shopit_orders
         SET payment_status = 'failed',
             updated_at = NOW()
         WHERE id = $1`,
        [order.id]
      );
    }

    await client.query(
      `UPDATE shopit_payments
       SET status = CASE WHEN status = 'paid' THEN status ELSE 'failed' END,
           failure_reason = CASE WHEN status = 'paid' THEN failure_reason ELSE $2 END,
           channel = COALESCE($3, channel),
           webhook_received = COALESCE(webhook_received, false) OR $4,
           updated_at = NOW()
       WHERE reference = $1`,
      [params.reference, safeReason, params.channel || null, Boolean(params.webhookReceived)]
    );
  }).catch((err: any) => {
    console.warn('[recordFailedOrderPayment Warning]:', sanitizeGatewayErrorMessage(err));
  });
}

// ============================================================================
// Never-Shipped Orders Rule (Option A):
// - Day 3: Reminder to seller (skips open disputes & admin holds)
// - Day 5: Auto-cancel & full buyer refund via Flutterwave (skips open disputes & admin holds)
// ============================================================================

export async function processUnshippedOrders(batchLimit = 50): Promise<{
  remindedCount: number;
  remindedOrderIds: string[];
  refundedCount: number;
  refundedOrderIds: string[];
}> {
  const safeLimit = Math.max(1, Math.min(100, Math.floor(batchLimit)));
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();

  const remindedOrderIds: string[] = [];
  const refundedOrderIds: string[] = [];

  try {
    // 1. Day 3+ Reminders (orders >= 3 days and < 5 days unshipped, no open dispute, no admin hold, not yet reminded)
    const remindCandidates = await dbQuery(
      `SELECT o.id
       FROM shopit_orders o
       LEFT JOIN shopit_disputes d ON d.order_id = o.id AND d.status IN ('open', 'investigating')
       WHERE o.status IN ('paid', 'packed')
         AND COALESCE(o.admin_hold, false) = false
         AND o.unshipped_reminder_sent_at IS NULL
         AND COALESCE(o.paid_at, o.created_at) <= $1
         AND COALESCE(o.paid_at, o.created_at) > $2
         AND d.id IS NULL
       ORDER BY COALESCE(o.paid_at, o.created_at) ASC
       LIMIT $3`,
      [threeDaysAgo, fiveDaysAgo, safeLimit]
    );

    for (const row of remindCandidates.rows) {
      const orderToRemind = await withTransaction(async client => {
        const oRes = await client.query('SELECT * FROM shopit_orders WHERE id = $1 FOR UPDATE', [row.id]);
        if (oRes.rows.length === 0) return null;
        const ord = oRes.rows[0];
        if (!['paid', 'packed'].includes(ord.status) || ord.admin_hold || ord.unshipped_reminder_sent_at) {
          return null;
        }
        const disp = await client.query(
          `SELECT id FROM shopit_disputes WHERE order_id = $1 AND status IN ('open', 'investigating') FOR UPDATE`,
          [ord.id]
        );
        if (disp.rows.length > 0) return null;

        await client.query(
          `UPDATE shopit_orders SET unshipped_reminder_sent_at = NOW(), updated_at = NOW() WHERE id = $1`,
          [ord.id]
        );
        return ord;
      });

      if (orderToRemind) {
        remindedOrderIds.push(orderToRemind.id);
        const items: any[] = Array.isArray(orderToRemind.items) ? orderToRemind.items : [];
        const sellerIds = Array.from(new Set(items.map(i => i.sellerId).filter(Boolean)));

        for (const sId of sellerIds) {
          try {
            const sRes = await dbQuery('SELECT user_id, email, shop_name FROM shopit_sellers WHERE id = $1 OR user_id = $1', [sId]);
            const targetUserId = sRes.rows[0]?.user_id || sId;
            const sellerEmail = sRes.rows[0]?.email;
            const shopName = sRes.rows[0]?.shop_name || 'Artisan';

            await dbQuery(
              `INSERT INTO shopit_notifications (id, user_id, title, message, type, is_read, link, created_at)
               VALUES ($1, $2, $3, $4, 'warning', false, '/dashboard', NOW())`,
              [
                `notif_unshipped_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
                targetUserId,
                'Shipping Reminder (Day 3)',
                `Order #${orderToRemind.id} has been awaiting dispatch for 3 days. Please ship within 48 hours or it will be auto-cancelled and refunded to the buyer on Day 5.`,
              ]
            );

            if (sellerEmail) {
              const subj = `Action Required: Ship Order #${orderToRemind.id} within 48 hours`;
              const txt = `Hi ${shopName}, Order #${orderToRemind.id} was paid 3 days ago and has not been marked as shipped. Please upload your packing photo and mark it shipped within 48 hours, or it will be automatically cancelled and refunded to the buyer on Day 5.`;
              await sendBrevoDirect(
                sellerEmail,
                subj,
                txt,
                `<p>Hi <strong>${escapeHtmlSafe(shopName)}</strong>,</p><p>Order <strong>#${escapeHtmlSafe(orderToRemind.id)}</strong> was paid 3 days ago and has not yet been marked as shipped.</p><p>Please upload your packing photo and dispatch within 48 hours, or the order will be automatically cancelled and refunded in full to the buyer on Day 5.</p>`,
                shopName
              );
            }
          } catch {}
        }
      }
    }

    // 2. Day 5+ Auto-Cancel & Full Buyer Refund (never shipped, no open dispute, no admin hold, batch-limited)
    const refundCandidates = await dbQuery(
      `SELECT o.*
       FROM shopit_orders o
       LEFT JOIN shopit_disputes d ON d.order_id = o.id AND d.status IN ('open', 'investigating')
       WHERE o.status IN ('paid', 'packed')
         AND COALESCE(o.admin_hold, false) = false
         AND COALESCE(o.paid_at, o.created_at) <= $1
         AND d.id IS NULL
       ORDER BY COALESCE(o.paid_at, o.created_at) ASC
       LIMIT $2`,
      [fiveDaysAgo, safeLimit]
    );

    const paystackSecret = (process.env.PAYSTACK_SECRET_KEY || '').trim().replace(/^["']|["']$/g, '');
    const paymentsEnabled = process.env.PAYMENTS_ENABLED === 'true';

    for (const candidate of refundCandidates.rows) {
      if (!paymentsEnabled || !paystackSecret) {
        console.warn(`[Unshipped Cron] Skipped Day-5 auto-refund for ${candidate.id}: payments or PAYSTACK_SECRET_KEY disabled.`);
        continue;
      }

      // Call Paystack Refund API BEFORE mutating escrow balances
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      let paystackOk = false;
      let paystackRefundData: any = {};
      try {
        const refundRes = await fetch('https://api.paystack.co/refund', {
          method: 'POST',
          headers: { Authorization: `Bearer ${paystackSecret}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transaction: candidate.payment_reference,
            amount: Number(candidate.grand_total_kobo || 0),
          }),
          signal: controller.signal,
        });
        paystackRefundData = await refundRes.json().catch(() => ({}));
        paystackOk = refundRes.ok && Boolean(paystackRefundData?.status);
      } catch (err: any) {
        console.warn(`[Unshipped Cron] Paystack refund timeout/error for ${candidate.id}:`, err.message);
      } finally {
        clearTimeout(timeout);
      }

      if (!paystackOk) {
        await sendAdminAlert(
          `unshipped_paystack_fail_${candidate.id}`,
          `Auto-Refund Failed for Unshipped Order #${candidate.id}`,
          `Order #${escapeHtmlSafe(candidate.id)} exceeded 5 days unshipped, but Paystack refund returned: ${escapeHtmlSafe(paystackRefundData?.message || 'Gateway error')}`
        ).catch(() => {});
        continue;
      }

      const txCommitted = await withTransaction(async client => {
        const oRes = await client.query('SELECT * FROM shopit_orders WHERE id = $1 FOR UPDATE', [candidate.id]);
        if (oRes.rows.length === 0) return false;
        const ord = oRes.rows[0];
        if (!['paid', 'packed'].includes(ord.status) || ord.admin_hold) return false;

        const dispCheck = await client.query(
          `SELECT id FROM shopit_disputes WHERE order_id = $1 AND status IN ('open', 'investigating') FOR UPDATE`,
          [ord.id]
        );
        if (dispCheck.rows.length > 0) return false;

        await restoreOrderStockInTx(client, ord);

        const items: any[] = Array.isArray(ord.items)
          ? ord.items
          : typeof ord.items === 'string'
            ? (() => {
                try {
                  return JSON.parse(ord.items);
                } catch {
                  return [];
                }
              })()
            : [];
        const sellerTotalsKobo: Record<string, number> = {};
        for (const item of items) {
          if (item.sellerId) {
            const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
            const kobo = (Number(item.sellerPriceKobo) || Math.round(Number(item.sellerPrice || 0) * 100)) * qty;
            sellerTotalsKobo[item.sellerId] = (sellerTotalsKobo[item.sellerId] || 0) + kobo;
          }
        }

        if (!ord.paystack_subaccount_code) {
          for (const [sId, sellerEarningsKobo] of Object.entries(sellerTotalsKobo)) {
            const wRes = await client.query(
              'SELECT pending_balance_kobo FROM shopit_wallets WHERE seller_id = $1 FOR UPDATE',
              [sId]
            );
            if (wRes.rows.length > 0) {
              const curPending = parseInt(String(wRes.rows[0].pending_balance_kobo || '0'), 10);
              const newPending = Math.max(0, curPending - sellerEarningsKobo);
              const idempKey = `unshipped_refund:${ord.id}:${sId}`;
              const ins = await client.query(
                `INSERT INTO shopit_ledger_entries (
                  id, wallet_id, order_id, type, balance_type, status,
                  amount_kobo, fee_kobo, balance_after_kobo, description, reference, idempotency_key, created_at
                ) VALUES ($1, $2, $3, 'refund', 'pending', 'completed', $4, 0, $5, $6, $7, $8, NOW())
                ON CONFLICT (idempotency_key) DO NOTHING
                RETURNING id`,
                [
                  `LEDGER-UNSHP-${ord.id}-${sId.slice(-6)}`,
                  sId,
                  ord.id,
                  sellerEarningsKobo,
                  newPending,
                  `Auto-refund for never-shipped Order #${ord.id} (Day 5)`,
                  ord.payment_reference || ord.id,
                  idempKey,
                ]
              );
              if (ins.rows.length > 0) {
                await client.query(
                  `UPDATE shopit_wallets
                   SET pending_balance_kobo = $1, updated_at = NOW()
                   WHERE seller_id = $2`,
                  [newPending, sId]
                );
              }
            }
          }
        }

        await client.query(
          `UPDATE shopit_orders
           SET status = 'refunded',
               auto_release_at = NULL,
               notes = COALESCE(notes || ' | ', '') || 'Auto-cancelled & refunded after 5 days unshipped',
               updated_at = NOW()
           WHERE id = $1`,
          [ord.id]
        );

        if (ord.payment_reference) {
          const payRes = await client.query('SELECT data FROM shopit_payments WHERE reference = $1', [ord.payment_reference]);
          let existingData: any = {};
          if (payRes.rows.length > 0) {
            try {
              existingData = typeof payRes.rows[0].data === 'string' ? JSON.parse(payRes.rows[0].data) : (payRes.rows[0].data || {});
            } catch {}
          }
          const mergedData = {
            ...existingData,
            refundId: paystackRefundData?.data?.id,
            paystackRefundReference: paystackRefundData?.data?.reference,
          };
          await client.query(
            `UPDATE shopit_payments
             SET status = 'refunded',
                 data = $1,
                 updated_at = NOW()
             WHERE reference = $2`,
            [JSON.stringify(mergedData), ord.payment_reference]
          );
        }

        await client.query(
          `INSERT INTO shopit_order_status_history (id, order_id, previous_status, new_status, changed_by, notes, created_at)
           VALUES ($1, $2, $3, 'refunded', 'unshipped_auto_refund_cron', 'Order auto-cancelled and full buyer refund issued after 5 days without dispatch.', NOW())`,
          [`osh_unshp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`, ord.id, ord.status]
        );

        return true;
      });

      if (txCommitted) {
        refundedOrderIds.push(candidate.id);
        if (candidate.buyer_email) {
          const refundNaira = koboToNaira(Number(candidate.grand_total_kobo || 0));
          await sendBrevoDirect(
            candidate.buyer_email,
            `Full Refund Issued for Unshipped Order #${candidate.id}`,
            `Hi ${candidate.buyer_name || 'Customer'}, because the seller did not ship Order #${candidate.id} within 5 days, Shop It automatically cancelled the order and initiated a full refund of ₦${refundNaira.toLocaleString()} back to your original payment method.`,
            `<p>Hi <strong>${escapeHtmlSafe(candidate.buyer_name || 'Customer')}</strong>,</p><p>Because the seller did not dispatch Order <strong>#${escapeHtmlSafe(candidate.id)}</strong> within 5 days, Shop It automatically cancelled the order and triggered a full refund of <strong>₦${refundNaira.toLocaleString()}</strong> to your payment method.</p>`,
            candidate.buyer_name
          ).catch(() => {});
        }
      }
    }
  } catch (err: any) {
    console.warn('[processUnshippedOrders Error]:', err.message);
  }

  return {
    remindedCount: remindedOrderIds.length,
    remindedOrderIds,
    refundedCount: refundedOrderIds.length,
    refundedOrderIds,
  };
}

/**
 * Daily Ledger & Wallet Reconciliation Check:
 * Verifies zero negative balances and double-entry conservation between wallets and ledger entries.
 * Returns only non-sensitive pass/fail status & count; alerts admin via email if drift occurs.
 */
export async function runDailyReconciliationCheck(): Promise<{
  ok: boolean;
  discrepancyCount: number;
}> {
  let discrepancyCount = 0;
  try {
    const negRes = await dbQuery(
      `SELECT seller_id
       FROM shopit_wallets
       WHERE pending_balance_kobo < 0 OR available_balance_kobo < 0
       LIMIT 50`
    );
    discrepancyCount += negRes.rows.length;

    const walletsRes = await dbQuery(
      `SELECT seller_id, pending_balance_kobo, available_balance_kobo
       FROM shopit_wallets
       LIMIT 500`
    );

    for (const w of walletsRes.rows) {
      const ledRes = await dbQuery(
        `SELECT type, balance_type, amount_kobo, fee_kobo
         FROM shopit_ledger_entries
         WHERE wallet_id = $1`,
        [w.seller_id]
      );

      let derivedPending = 0;
      let derivedAvailable = 0;
      for (const l of ledRes.rows) {
        if (l.type === 'split_payout' || l.balance_type === 'direct') {
          continue;
        }
        const amt = Number(l.amount_kobo || 0);
        const fee = Number(l.fee_kobo || 0);
        if (l.type === 'sale_pending') {
          derivedPending += amt;
        } else if (l.type === 'escrow_release') {
          derivedPending -= amt;
          derivedAvailable += amt;
        } else if (l.type === 'withdrawal') {
          derivedAvailable -= amt + fee;
        } else if (l.type === 'refund' || l.type === 'reversal') {
          if (l.balance_type === 'pending') derivedPending -= amt;
          else derivedAvailable += amt;
        }
      }

      const wPending = Number(w.pending_balance_kobo || 0);
      const wAvail = Number(w.available_balance_kobo || 0);
      if (wPending !== derivedPending || wAvail !== derivedAvailable) {
        discrepancyCount++;
      }
    }

    if (discrepancyCount > 0) {
      const dayKey = new Date().toISOString().slice(0, 10);
      await sendAdminAlert(
        `daily_reconcile_${dayKey}`,
        `Daily Ledger Reconciliation Discrepancy Detected (${discrepancyCount})`,
        `The automated daily reconciliation check detected <strong>${discrepancyCount}</strong> wallet/ledger discrepancy count(s). Run <code>npx tsx scripts/reconcile-ledger.ts</code> to inspect.`
      );
    }
  } catch (err: any) {
    console.warn('[Daily Reconciliation Warning]:', err.message);
  }

  return {
    ok: discrepancyCount === 0,
    discrepancyCount,
  };
}

