import { db } from '../db/index.ts';
import { auditLogs, notifications } from '../db/schema.ts';

export async function recordAuditLog(params: {
  actorUserId?: number | null;
  actorEmail?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | number | null;
  details?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actorUserId ?? null,
      actorEmail: params.actorEmail ?? null,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId !== undefined && params.resourceId !== null ? String(params.resourceId) : null,
      details: params.details ?? {},
    });
  } catch (err) {
    console.error('Failed to record audit log:', err);
  }
}

export async function createNotification(params: {
  userId?: number | null;
  type: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  linkUrl?: string;
}) {
  try {
    await db.insert(notifications).values({
      userId: params.userId ?? null,
      type: params.type,
      titleEn: params.titleEn,
      titleAr: params.titleAr,
      bodyEn: params.bodyEn,
      bodyAr: params.bodyAr,
      linkUrl: params.linkUrl ?? null,
    });
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}
