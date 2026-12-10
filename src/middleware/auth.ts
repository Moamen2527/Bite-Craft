import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { permissions, rolePermissions, roles, siteSettings, userRoles, users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { hasPermission } from '../lib/pricing.ts';

// Ephemeral fallback only used before DB initialization completes; runtime persists a DB-backed random secret
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
let persistedSessionSecret: string | null = null;
let sessionSecretPromise: Promise<string> | null = null;

export async function ensurePersistentSessionSecret(): Promise<string> {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (persistedSessionSecret) return persistedSessionSecret;
  if (!sessionSecretPromise) {
    sessionSecretPromise = (async () => {
      try {
        const [existing] = await db
          .select()
          .from(siteSettings)
          .where(eq(siteSettings.key, 'session_hmac_secret'));
        const existingVal =
          existing?.valueJson && typeof (existing.valueJson as { secret?: unknown }).secret === 'string'
            ? ((existing.valueJson as { secret: string }).secret)
            : null;
        if (existingVal && existingVal.length >= 32) {
          persistedSessionSecret = existingVal;
          return existingVal;
        }
        const generated = crypto.randomBytes(32).toString('hex');
        await db
          .insert(siteSettings)
          .values({ key: 'session_hmac_secret', valueJson: { secret: generated } })
          .onConflictDoNothing({ target: siteSettings.key });
        const [after] = await db
          .select()
          .from(siteSettings)
          .where(eq(siteSettings.key, 'session_hmac_secret'));
        const finalSecret =
          after?.valueJson && typeof (after.valueJson as { secret?: unknown }).secret === 'string'
            ? ((after.valueJson as { secret: string }).secret)
            : generated;
        persistedSessionSecret = finalSecret;
        return finalSecret;
      } catch {
        return EPHEMERAL_SECRET;
      }
    })();
  }
  return sessionSecretPromise;
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  return persistedSessionSecret || EPHEMERAL_SECRET;
}

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  preferredLang: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
  guestToken?: string;
}

export function signLocalToken(payload: { userId: number; uid: string; email: string; exp: number }): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  return `bc.${data}.${sig}`;
}

export function verifyLocalToken(token: string): { userId: number; uid: string; email: string; exp: number } | null {
  if (!token.startsWith('bc.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, data, sig] = parts;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function loadUserWithRbacById(userId: number): Promise<AuthenticatedUser | null> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return null;

  const userRoleRows = await db
    .select({
      roleId: roles.id,
      slug: roles.slug,
    })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, user.id));

  const roleSlugs = userRoleRows.map((r) => r.slug);
  const permSet = new Set<string>();

  if (roleSlugs.length > 0) {
    for (const r of userRoleRows) {
      const rpRows = await db
        .select({ key: permissions.key })
        .from(rolePermissions)
        .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
        .where(eq(rolePermissions.roleId, r.roleId));
      for (const rp of rpRows) permSet.add(rp.key);
    }
  }

  return {
    id: user.id,
    uid: user.uid,
    email: user.email,
    name: user.name,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    preferredLang: user.preferredLang,
    isActive: user.isActive,
    roles: roleSlugs.length ? roleSlugs : ['customer'],
    permissions: Array.from(permSet),
  };
}

export async function upsertFirebaseUser(params: {
  uid: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  emailVerified?: boolean;
}): Promise<AuthenticatedUser> {
  const normalizedEmail = params.email.trim().toLowerCase();

  // Check if UID already exists first; if not and email is verified, link existing matching-email user
  const [byUid] = await db.select().from(users).where(eq(users.uid, params.uid));
  let targetUser = byUid;

  if (!targetUser && params.emailVerified && normalizedEmail) {
    const emailMatches = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${normalizedEmail}`);
    if (emailMatches.length === 1 && !emailMatches[0].uid.startsWith('firebase-') && emailMatches[0].uid.length < 28) {
      const [updatedExisting] = await db
        .update(users)
        .set({
          uid: params.uid,
          ...(params.name ? { name: params.name } : {}),
          ...(params.avatarUrl ? { avatarUrl: params.avatarUrl } : {}),
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, emailMatches[0].id))
        .returning();
      targetUser = updatedExisting;
    }
  }

  const upserted =
    targetUser ||
    (
      await db
        .insert(users)
        .values({
          uid: params.uid,
          email: normalizedEmail,
          name: params.name || normalizedEmail.split('@')[0] || 'Guest Chef',
          avatarUrl: params.avatarUrl || null,
          emailVerified: Boolean(params.emailVerified),
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: normalizedEmail,
            ...(params.name ? { name: params.name } : {}),
            ...(params.avatarUrl ? { avatarUrl: params.avatarUrl } : {}),
            updatedAt: new Date(),
          },
        })
        .returning()
    )[0];

  // If this verified Google email also belongs to an existing staff/admin record in users, sync elevated roles
  if (params.emailVerified && normalizedEmail) {
    const matchingUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${normalizedEmail}`);
    for (const m of matchingUsers) {
      if (m.id === upserted.id) continue;
      const peerRoles = await db.select().from(userRoles).where(eq(userRoles.userId, m.id));
      for (const pr of peerRoles) {
        await db
          .insert(userRoles)
          .values({ userId: upserted.id, roleId: pr.roleId })
          .onConflictDoNothing();
      }
    }
  }

  // Assign default customer role if user has no roles yet
  const existingRoles = await db.select().from(userRoles).where(eq(userRoles.userId, upserted.id));
  if (existingRoles.length === 0) {
    const [custRole] = await db.select().from(roles).where(eq(roles.slug, 'customer'));
    if (custRole) {
      await db.insert(userRoles).values({ userId: upserted.id, roleId: custRole.id }).onConflictDoNothing();
    }
  }

  return (await loadUserWithRbacById(upserted.id))!;
}

export async function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  await ensurePersistentSessionSecret();

  const guestHeader = req.header('x-guest-token');
  if (guestHeader && /^[a-zA-Z0-9_-]{8,64}$/.test(guestHeader)) {
    req.guestToken = guestHeader;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return next();

  try {
    if (token.startsWith('bc.')) {
      const local = verifyLocalToken(token);
      if (local) {
        const loaded = await loadUserWithRbacById(local.userId);
        if (loaded && loaded.isActive) {
          req.authUser = loaded;
        }
      }
      return next();
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const loaded = await upsertFirebaseUser({
      uid: decoded.uid,
      email: decoded.email || `${decoded.uid}@firebase.local`,
      name: decoded.name,
      avatarUrl: decoded.picture,
      emailVerified: decoded.email_verified,
    });
    if (loaded.isActive) {
      req.authUser = loaded;
    }
  } catch (err) {
    console.warn('Token verification failed:', err instanceof Error ? err.message : 'invalid');
  }
  next();
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.authUser) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!req.authUser.isActive) {
    return res.status(403).json({ error: 'Account is disabled' });
  }
  next();
}

export function requirePermission(permissionKey: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!req.authUser.isActive) {
      return res.status(403).json({ error: 'Account is disabled' });
    }
    if (!hasPermission(req.authUser.permissions, permissionKey)) {
      return res.status(403).json({ error: `Missing required permission: ${permissionKey}` });
    }
    next();
  };
}

// Simple sliding-window rate limiter per IP + route bucket
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(bucket: string, maxRequests = 60, windowMs = 60_000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${bucket}:${ip}`;
    const now = Date.now();
    const entry = rateBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' });
    }
    entry.count += 1;
    next();
  };
}

export async function isSuperAdminClaimed(): Promise<boolean> {
  const [adminMeta] = await db.select().from(siteSettings).where(eq(siteSettings.key, 'super_admin_claim'));
  if (adminMeta) return true;
  const [superRole] = await db.select().from(roles).where(eq(roles.slug, 'super_admin'));
  if (!superRole) return false;
  const assigned = await db.select().from(userRoles).where(eq(userRoles.roleId, superRole.id));
  return assigned.length > 0;
}
