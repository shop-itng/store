import express, { Response } from 'express';
import crypto from 'crypto';
import { query as dbQuery } from '../db/postgres.js';
import {
  requireAuth,
  requireModerator,
  optionalAuth,
  type AuthenticatedRequest,
} from '../auth/middleware.js';
import { checkAndRecordRateLimit } from '../db/otpStore.js';
import { logAuditEvent } from '../auth/sessionStore.js';
import {
  ALLOWED_UPLOAD_PURPOSES,
  rejectUnknownFields,
  sanitizePlainText,
  type UploadFilePurpose,
} from '../lib/validation.js';
import { buildSafeServerFilename, fileStorage, processAndValidateUpload } from '../lib/fileStorage.js';
import { scanMediaOrDocumentForNumbers } from '../lib/mediaNumberScanner.js';

const router = express.Router();

const PUBLIC_PURPOSES = new Set<UploadFilePurpose>(['avatar', 'cover', 'product']);

function isConversationParticipant(convRow: any, userId: string, sellerId?: string): boolean {
  if (!convRow) return false;
  if (convRow.buyer_id === userId) return true;
  if (convRow.seller_id === userId) return true;
  if (sellerId && convRow.seller_id === sellerId) return true;
  return false;
}

function isOrderParticipant(orderRow: any, userId: string, sellerId?: string): boolean {
  if (!orderRow) return false;
  if (orderRow.buyer_id === userId) return true;
  const items = Array.isArray(orderRow.items)
    ? orderRow.items
    : typeof orderRow.items === 'string'
      ? (() => {
          try {
            return JSON.parse(orderRow.items);
          } catch {
            return [];
          }
        })()
      : [];
  return items.some(
    (it: any) =>
      it?.sellerId === userId ||
      (sellerId && it?.sellerId === sellerId)
  );
}

/**
 * POST /api/files/upload
 * Unified persistent storage endpoint with 4 MB raw limit, sharp image resizing (<=1280px, <400KB),
 * 2 MB PDF cap, EXIF stripping, and 25 MB per-user storage quota.
 */
router.post('/files/upload', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const caller = req.user!;
    const check = rejectUnknownFields(req.body, [
      'dataUrl',
      'fileName',
      'purpose',
      'conversationId',
      'orderId',
    ]);
    if (!check.ok) {
      return res.status(400).json({ status: false, message: check.message });
    }

    const { dataUrl, fileName, purpose: rawPurpose, conversationId, orderId } = check.obj;
    const purpose = String(rawPurpose || 'general').trim() as UploadFilePurpose;
    if (!ALLOWED_UPLOAD_PURPOSES.includes(purpose)) {
      return res.status(400).json({ status: false, message: 'Invalid upload purpose.' });
    }

    const rl = await checkAndRecordRateLimit(`file_upload:${caller.userId}`, 45, 10 * 60 * 1000);
    if (!rl.allowed) {
      return res.status(429).json({
        status: false,
        message: 'Too many file uploads. Please wait a few minutes and try again.',
      });
    }

    const cleanConversationId = conversationId ? String(conversationId).trim() : null;
    const cleanOrderId = orderId ? String(orderId).trim() : null;

    if (cleanConversationId) {
      const convRes = await dbQuery(
        'SELECT id, buyer_id, seller_id FROM shopit_chat_conversations WHERE id = $1 LIMIT 1',
        [cleanConversationId]
      );
      if (convRes.rows.length === 0) {
        return res.status(404).json({ status: false, message: 'Conversation not found.' });
      }
      if (caller.role !== 'admin' && !isConversationParticipant(convRes.rows[0], caller.userId, caller.sellerId)) {
        return res.status(403).json({ status: false, message: 'You are not a participant in this conversation.' });
      }
    }

    if (cleanOrderId) {
      const ordRes = await dbQuery(
        'SELECT id, buyer_id, items FROM shopit_orders WHERE id = $1 LIMIT 1',
        [cleanOrderId]
      );
      if (ordRes.rows.length === 0) {
        return res.status(404).json({ status: false, message: 'Order not found.' });
      }
      if (caller.role !== 'admin' && !isOrderParticipant(ordRes.rows[0], caller.userId, caller.sellerId)) {
        return res.status(403).json({ status: false, message: 'You are not authorized to attach files to this order.' });
      }
    }

    const validated = await processAndValidateUpload({ dataUrl, fileName, purpose });
    if (!validated.valid) {
      return res.status(validated.statusCode || 400).json({ status: false, message: validated.message });
    }

    const usage = await fileStorage.getUserStorageUsage(caller.userId);
    if (usage.usedBytes + validated.sizeBytes > usage.limitBytes) {
      return res.status(413).json({
        status: false,
        error: 'STORAGE_QUOTA_EXCEEDED',
        message: 'You have reached the 25 MB account storage limit. Delete old files to upload new ones.',
        usage,
      });
    }

    const fileId = 'file_' + crypto.randomBytes(12).toString('hex');
    const isPublic = PUBLIC_PURPOSES.has(purpose);
    const serverFileName = buildSafeServerFilename(fileId, validated.mimeType);

    // Scan picture/document for numbers, digits, phone numbers, accounts, or links BEFORE storing
    const scanResult = await scanMediaOrDocumentForNumbers({
      rawBuffer: validated.rawBuffer,
      mimeType: validated.mimeType,
      fileName: validated.cleanName,
      kind: validated.kind,
      purpose,
    });

    if (scanResult.flagged) {
      const flagId = 'flag_' + crypto.randomBytes(8).toString('hex');
      const userName = caller.name || caller.email || caller.userId;

      await dbQuery(
        `INSERT INTO shopit_anti_bypass_flags (
          id, user_id, user_name, user_role, conversation_id,
          file_id, file_name, file_mime_type, file_purpose,
          flag_type, reason, message_snippet, masked_snippet,
          detected_patterns, file_deleted, deleted_at, deleted_by,
          status, action_taken, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9,
          $10, $11, $12, $13,
          $14::jsonb, true, NOW(), 'auto_scanner',
          'file_deleted', 'Auto-flagged and permanently deleted file containing numbers/contact info', NOW(), NOW()
        )`,
        [
          flagId,
          caller.userId,
          userName,
          caller.role,
          cleanConversationId,
          fileId,
          validated.cleanName,
          validated.mimeType,
          purpose,
          scanResult.flagType,
          scanResult.reason,
          scanResult.snippet,
          scanResult.maskedSnippet,
          JSON.stringify(scanResult.detectedPatterns),
        ]
      );

      // Ensure zero residual bytes remain for this file ID
      await fileStorage.deleteFile(fileId).catch(() => {});

      // If uploaded inside a conversation, increment conversation violation counter
      if (cleanConversationId) {
        await dbQuery(
          `UPDATE shopit_chat_conversations
           SET bypass_violations_count = COALESCE(bypass_violations_count, 0) + 1
           WHERE id = $1`,
          [cleanConversationId]
        ).catch(() => {});
      }

      await logAuditEvent({
        action: 'MEDIA_NUMBER_FLAGGED_AND_DELETED',
        actor: { id: caller.userId, email: caller.email, role: caller.role },
        target: { type: 'anti_bypass_flag', id: flagId },
        details: {
          fileId,
          fileName: validated.cleanName,
          mimeType: validated.mimeType,
          purpose,
          flagType: scanResult.flagType,
          patterns: scanResult.detectedPatterns,
          source: scanResult.source,
          conversationId: cleanConversationId,
        },
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });

      return res.status(422).json({
        status: false,
        flagged: true,
        deleted: true,
        flagId,
        detectedPatterns: scanResult.detectedPatterns,
        message:
          scanResult.reason ||
          'Upload deleted: pictures and documents containing numbers or contact details are automatically flagged and removed.',
      });
    }

    const saved = await fileStorage.saveFile({
      id: fileId,
      ownerId: caller.userId,
      purpose,
      originalName: serverFileName,
      mimeType: validated.mimeType,
      sizeBytes: validated.sizeBytes,
      sha256: validated.sha256,
      base64Data: validated.base64Data,
      isPublic,
      conversationId: cleanConversationId,
      orderId: cleanOrderId,
    });

    await logAuditEvent({
      action: 'FILE_UPLOADED',
      actor: { id: caller.userId, email: caller.email, role: caller.role },
      target: { type: 'file', id: fileId },
      details: {
        purpose,
        kind: validated.kind,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
        isPublic,
        conversationId: cleanConversationId,
        orderId: cleanOrderId,
      },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    const url = `/api/files/${fileId}`;
    return res.status(201).json({
      status: true,
      file: {
        id: saved.id,
        url,
        originalName: saved.originalName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        kind: validated.kind,
        purpose: saved.purpose,
        isPublic: saved.isPublic,
        createdAt: saved.createdAt,
      },
      usage: {
        usedBytes: usage.usedBytes + saved.sizeBytes,
        limitBytes: usage.limitBytes,
        remainingBytes: Math.max(0, usage.limitBytes - (usage.usedBytes + saved.sizeBytes)),
        fileCount: usage.fileCount + 1,
      },
    });
  } catch (err: any) {
    console.error('[Files Upload Error]:', err?.message || err);
    return res.status(500).json({ status: false, message: 'Failed to store uploaded file.' });
  }
});

/**
 * GET /api/files/mine
 * Lists metadata-only rows (never data_base64) + storage quota usage for the current user.
 */
router.get('/files/mine', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const caller = req.user!;
    const [rows, usage] = await Promise.all([
      fileStorage.listUserFilesMetadata(caller.userId, 100),
      fileStorage.getUserStorageUsage(caller.userId),
    ]);

    const files = rows.map(r => ({
      id: r.id,
      url: `/api/files/${r.id}`,
      purpose: r.purpose,
      originalName: r.originalName,
      mimeType: r.mimeType,
      sizeBytes: r.sizeBytes,
      kind: String(r.mimeType || '').startsWith('image/') ? 'image' : 'document',
      isPublic: r.isPublic,
      conversationId: r.conversationId,
      orderId: r.orderId,
      createdAt: r.createdAt,
    }));

    return res.json({ status: true, files, usage });
  } catch (err: any) {
    return res.status(500).json({ status: false, message: 'Unable to fetch your uploaded files.' });
  }
});

/**
 * GET /api/files/:id
 * Serves file binary from storage adapter with strict private access enforcement and safe headers.
 */
router.get('/files/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const fileId = String(req.params.id || '').trim();
    if (!/^file_[a-zA-Z0-9_-]+$/.test(fileId)) {
      return res.status(404).json({ status: false, message: 'File not found.' });
    }

    const row = await fileStorage.getFileById(fileId);
    if (!row) {
      return res.status(404).json({ status: false, message: 'File not found.' });
    }

    const mustBeAuthorized = !row.isPublic || !PUBLIC_PURPOSES.has(row.purpose);

    if (mustBeAuthorized) {
      const caller = req.user;
      if (!caller) {
        return res.status(401).json({ status: false, message: 'Sign in required to access this private file.' });
      }

      let authorized = caller.role === 'admin' || row.ownerId === caller.userId;

      if (!authorized && row.conversationId) {
        const convRes = await dbQuery(
          'SELECT buyer_id, seller_id FROM shopit_chat_conversations WHERE id = $1 LIMIT 1',
          [row.conversationId]
        );
        if (convRes.rows.length > 0 && isConversationParticipant(convRes.rows[0], caller.userId, caller.sellerId)) {
          authorized = true;
        }
      }

      if (!authorized && row.orderId) {
        const ordRes = await dbQuery(
          'SELECT buyer_id, items FROM shopit_orders WHERE id = $1 LIMIT 1',
          [row.orderId]
        );
        if (ordRes.rows.length > 0 && isOrderParticipant(ordRes.rows[0], caller.userId, caller.sellerId)) {
          authorized = true;
        }
      }

      if (!authorized) {
        return res.status(403).json({ status: false, message: 'You do not have permission to view this file.' });
      }
    }

    const buf = Buffer.from(String(row.dataBase64 || ''), 'base64');
    const isImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
      String(row.mimeType || '').toLowerCase()
    );
    const forceDownload = req.query.download === '1' || !isImage;
    const safeFileName = buildSafeServerFilename(row.id, row.mimeType);

    res.setHeader('Content-Type', isImage ? row.mimeType : 'application/octet-stream');
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Cache-Control',
      mustBeAuthorized ? 'private, max-age=3600' : 'public, max-age=86400'
    );
    res.setHeader(
      'Content-Disposition',
      `${forceDownload ? 'attachment' : 'inline'}; filename="${safeFileName}"`
    );

    return res.status(200).send(buf);
  } catch (err: any) {
    console.error('[Files Serve Error]:', err?.message || err);
    return res.status(500).json({ status: false, message: 'Failed to load file.' });
  }
});

/**
 * DELETE /api/files/:id
 * Deletes an uploaded file (owner or admin only).
 */
router.delete('/files/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const caller = req.user!;
    const fileId = String(req.params.id || '').trim();
    const existing = await dbQuery('SELECT id, owner_id FROM shopit_files WHERE id = $1 LIMIT 1', [fileId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ status: false, message: 'File not found.' });
    }
    const row = existing.rows[0];
    if (caller.role !== 'admin' && row.owner_id !== caller.userId) {
      return res.status(403).json({ status: false, message: 'You can only delete files you uploaded.' });
    }

    await fileStorage.deleteFile(fileId);
    await logAuditEvent({
      action: 'FILE_DELETED',
      actor: { id: caller.userId, email: caller.email, role: caller.role },
      target: { type: 'file', id: fileId },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.json({ status: true, message: 'File deleted.' });
  } catch (err: any) {
    return res.status(500).json({ status: false, message: 'Failed to delete file.' });
  }
});

/**
 * GET /api/admin/anti-bypass-flags
 * Moderator/Admin view of flagged numbers in chat, pictures, and documents.
 */
router.get('/admin/anti-bypass-flags', requireAuth, requireModerator, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await dbQuery(
      `SELECT * FROM shopit_anti_bypass_flags ORDER BY created_at DESC LIMIT 200`
    );

    const flags = result.rows.map((r: any) => ({
      id: r.id,
      userId: r.user_id || '',
      userName: r.user_name || 'Member',
      userRole: r.user_role || 'buyer',
      conversationId: r.conversation_id || undefined,
      fileId: r.file_id || undefined,
      fileName: r.file_name || undefined,
      fileMimeType: r.file_mime_type || undefined,
      filePurpose: r.file_purpose || undefined,
      flagType: r.flag_type || 'image_number',
      reason: r.reason || '',
      messageSnippet: r.masked_snippet || r.message_snippet || '',
      rawSnippet: r.message_snippet || '',
      detectedPatterns: Array.isArray(r.detected_patterns)
        ? r.detected_patterns
        : typeof r.detected_patterns === 'string'
          ? (() => {
              try {
                return JSON.parse(r.detected_patterns);
              } catch {
                return [];
              }
            })()
          : [],
      fileDeleted: Boolean(r.file_deleted),
      deletedAt: r.deleted_at || undefined,
      deletedBy: r.deleted_by || undefined,
      status: r.status || 'pending',
      actionTaken: r.action_taken || undefined,
      reviewedBy: r.reviewed_by || undefined,
      reviewedAt: r.reviewed_at || undefined,
      timestamp: r.created_at,
    }));

    return res.json({ status: true, flags });
  } catch (err: any) {
    console.error('[AntiBypass Flags List Error]:', err?.message || err);
    return res.status(500).json({ status: false, message: 'Unable to fetch moderation flags.' });
  }
});

/**
 * PATCH /api/admin/anti-bypass-flags/:id
 * Moderator action on flagged numbers/files: delete_file, lock_chat, freeze_account, warn, dismiss
 */
router.patch('/admin/anti-bypass-flags/:id', requireAuth, requireModerator, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const caller = req.user!;
    const flagId = String(req.params.id || '').trim();
    const action = sanitizePlainText(req.body?.action || '', 40).toLowerCase();
    const note = sanitizePlainText(req.body?.note || '', 300);

    const allowedActions = ['delete_file', 'lock_chat', 'freeze_account', 'warn', 'dismiss'];
    if (!allowedActions.includes(action)) {
      return res.status(400).json({ status: false, message: 'Invalid moderation action.' });
    }

    const flagRes = await dbQuery('SELECT * FROM shopit_anti_bypass_flags WHERE id = $1 LIMIT 1', [flagId]);
    if (flagRes.rows.length === 0) {
      return res.status(404).json({ status: false, message: 'Flag record not found.' });
    }
    const flag = flagRes.rows[0];

    let nextStatus = flag.status || 'pending';
    let actionLabel = '';
    let fileDeletedNow = Boolean(flag.file_deleted);

    if (action === 'delete_file') {
      if (flag.file_id) {
        await fileStorage.deleteFile(String(flag.file_id));
        const fileUrl = `/api/files/${flag.file_id}`;
        // Scrub any dangling attachment references in chat messages or product images
        await dbQuery(
          `UPDATE shopit_chat_messages
           SET attachment = NULL,
               content = CASE
                 WHEN COALESCE(content, '') = '' THEN '[Deleted by safety moderation: file contained numbers or contact info]'
                 ELSE content || ' [Attachment deleted]'
               END,
               is_blocked_bypass = true
           WHERE attachment::text LIKE $1`,
          [`%${flag.file_id}%`]
        ).catch(() => {});
        await dbQuery(
          `UPDATE shopit_products
           SET image_url = '', updated_at = NOW()
           WHERE image_url = $1`,
          [fileUrl]
        ).catch(() => {});
      }
      fileDeletedNow = true;
      nextStatus = 'file_deleted';
      actionLabel = note || 'Deleted flagged file and scrubbed references';
    } else if (action === 'lock_chat') {
      if (flag.conversation_id) {
        await dbQuery(
          `UPDATE shopit_chat_conversations SET is_chat_locked = true, updated_at = NOW() WHERE id = $1`,
          [flag.conversation_id]
        );
      }
      nextStatus = 'chat_locked';
      actionLabel = note || 'Locked conversation due to anti-bypass violation';
    } else if (action === 'freeze_account') {
      if (flag.user_id) {
        await dbQuery(
          `UPDATE shopit_wallets SET is_frozen = true, freeze_reason = $1, updated_at = NOW() WHERE user_id = $2`,
          [note || 'Frozen by moderation after repeated bypass flags', flag.user_id]
        ).catch(() => {});
        await dbQuery(
          `UPDATE shopit_sellers SET is_suspended = true, suspension_reason = $1, suspended_at = NOW(), updated_at = NOW() WHERE user_id = $2`,
          [note || 'Suspended by moderation after bypass violation', flag.user_id]
        ).catch(() => {});
      }
      nextStatus = 'account_frozen';
      actionLabel = note || 'Froze user wallet and suspended seller privileges';
    } else if (action === 'warn') {
      if (flag.user_id) {
        await dbQuery(
          `INSERT INTO shopit_notifications (id, user_id, title, message, type, is_read, link, created_at)
           VALUES ($1, $2, $3, $4, 'warning', false, '/account', NOW())`,
          [
            'notif_' + crypto.randomBytes(8).toString('hex'),
            flag.user_id,
            'Safety Warning: Numbers & Off-Platform Info',
            note || 'A file or message you sent contained numbers or off-platform contact details and was removed.',
          ]
        ).catch(() => {});
      }
      nextStatus = 'warned';
      actionLabel = note || 'Issued safety warning notification';
    } else if (action === 'dismiss') {
      nextStatus = 'dismissed';
      actionLabel = note || 'Dismissed by moderator';
    }

    await dbQuery(
      `UPDATE shopit_anti_bypass_flags
       SET status = $1,
           action_taken = $2,
           file_deleted = $3,
           deleted_at = CASE WHEN $3 = true AND deleted_at IS NULL THEN NOW() ELSE deleted_at END,
           deleted_by = CASE WHEN $3 = true AND deleted_by IS NULL THEN $4 ELSE deleted_by END,
           reviewed_by = $4,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id = $5`,
      [nextStatus, actionLabel, fileDeletedNow, caller.email || caller.userId, flagId]
    );

    await logAuditEvent({
      action: 'ADMIN_ANTI_BYPASS_ACTION',
      actor: { id: caller.userId, email: caller.email, role: caller.role },
      target: { type: 'anti_bypass_flag', id: flagId },
      details: { action, nextStatus, fileDeletedNow, fileId: flag.file_id },
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.json({
      status: true,
      flagId,
      flagStatus: nextStatus,
      fileDeleted: fileDeletedNow,
      actionTaken: actionLabel,
    });
  } catch (err: any) {
    console.error('[AntiBypass Flag Patch Error]:', err?.message || err);
    return res.status(500).json({ status: false, message: 'Failed to update moderation flag.' });
  }
});

/**
 * POST /api/admin/files/:id/scan-and-purge
 * Scans an already-stored file for numbers/contacts and immediately flags + deletes it if found.
 */
router.post('/admin/files/:id/scan-and-purge', requireAuth, requireModerator, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const caller = req.user!;
    const fileId = String(req.params.id || '').trim();
    const row = await fileStorage.getFileById(fileId);
    if (!row) {
      return res.status(404).json({ status: false, message: 'File not found.' });
    }

    const rawBuf = Buffer.from(String(row.dataBase64 || ''), 'base64');
    const kind = String(row.mimeType || '').startsWith('image/') ? 'image' : 'document';
    const scanResult = await scanMediaOrDocumentForNumbers({
      rawBuffer: rawBuf,
      mimeType: row.mimeType,
      fileName: row.originalName,
      kind,
      purpose: row.purpose,
    });

    const forceDelete = Boolean(req.body?.forceDelete);
    if (!scanResult.flagged && !forceDelete) {
      return res.json({ status: true, flagged: false, deleted: false, message: 'No numbers or bypass content detected.' });
    }

    const flagId = 'flag_' + crypto.randomBytes(8).toString('hex');
    await dbQuery(
      `INSERT INTO shopit_anti_bypass_flags (
        id, user_id, user_name, user_role, conversation_id,
        file_id, file_name, file_mime_type, file_purpose,
        flag_type, reason, message_snippet, masked_snippet,
        detected_patterns, file_deleted, deleted_at, deleted_by,
        status, action_taken, reviewed_by, reviewed_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, 'member', $4,
        $5, $6, $7, $8,
        $9, $10, $11, $12,
        $13::jsonb, true, NOW(), $14,
        'file_deleted', 'Scanned and deleted by admin moderation', $14, NOW(), NOW(), NOW()
      )`,
      [
        flagId,
        row.ownerId,
        row.ownerId,
        row.conversationId || null,
        row.id,
        row.originalName,
        row.mimeType,
        row.purpose,
        scanResult.flagged ? scanResult.flagType : 'manual_purge',
        scanResult.flagged ? scanResult.reason : 'Removed manually by safety moderator',
        scanResult.snippet || '',
        scanResult.maskedSnippet || '',
        JSON.stringify(scanResult.detectedPatterns || []),
        caller.email || caller.userId,
      ]
    );

    await fileStorage.deleteFile(fileId);
    const fileUrl = `/api/files/${fileId}`;
    await dbQuery(
      `UPDATE shopit_chat_messages
       SET attachment = NULL,
           content = CASE
             WHEN COALESCE(content, '') = '' THEN '[Deleted by safety moderation]'
             ELSE content || ' [Attachment deleted]'
           END
       WHERE attachment::text LIKE $1`,
      [`%${fileId}%`]
    ).catch(() => {});
    await dbQuery(`UPDATE shopit_products SET image_url = '', updated_at = NOW() WHERE image_url = $1`, [fileUrl]).catch(
      () => {}
    );

    return res.json({
      status: true,
      flagged: scanResult.flagged,
      deleted: true,
      flagId,
      reason: scanResult.reason || 'File deleted by moderation.',
    });
  } catch (err: any) {
    console.error('[Scan & Purge File Error]:', err?.message || err);
    return res.status(500).json({ status: false, message: 'Failed to scan and purge file.' });
  }
});

export default router;
