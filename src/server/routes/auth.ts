import crypto from 'node:crypto';
import { Router } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  addresses,
  favorites,
  notifications,
  products,
  roles,
  siteSettings,
  userRoles,
  users,
} from '../../db/schema.ts';
import {
  type AuthRequest,
  ensurePersistentSessionSecret,
  hashPassword,
  isSuperAdminClaimed,
  loadUserWithRbacById,
  rateLimit,
  requireAuth,
  signLocalToken,
  verifyPassword,
} from '../../middleware/auth.ts';
import { recordAuditLog } from '../audit.ts';

export const authRouter = Router();

const ADMIN_TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;

authRouter.get('/auth/me', async (req: AuthRequest, res) => {
  try {
    const claimed = await isSuperAdminClaimed();
    const envPasscodeConfigured = Boolean(process.env.SUPER_ADMIN_PASSCODE && process.env.SUPER_ADMIN_PASSCODE.length > 0);
    res.json({
      user: req.authUser || null,
      adminBootstrapRequired: !claimed && !envPasscodeConfigured,
      envPasscodeConfigured,
    });
  } catch (error) {
    console.error('GET /auth/me failed:', error);
    res.status(500).json({ error: 'Failed to check auth state' });
  }
});

// One-time Super Admin bootstrap when SUPER_ADMIN_PASSCODE is unset and no admin has been claimed yet
authRouter.post('/auth/admin-claim', rateLimit('auth-claim', 10, 60_000), async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    password: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid setup fields. Password must be at least 8 characters.' });
  }

  try {
    if (process.env.SUPER_ADMIN_PASSCODE && process.env.SUPER_ADMIN_PASSCODE.length > 0) {
      return res.status(403).json({ error: 'Admin access is configured via SUPER_ADMIN_PASSCODE secret.' });
    }
    const alreadyClaimed = await isSuperAdminClaimed();
    if (alreadyClaimed) {
      return res.status(409).json({ error: 'Super Admin has already been claimed. Please sign in.' });
    }

    await ensurePersistentSessionSecret();
    const passwordHash = hashPassword(parsed.data.password);
    const uid = `admin-local-${crypto.randomUUID()}`;

    const [createdUser] = await db
      .insert(users)
      .values({
        uid,
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name,
        passwordHash,
        emailVerified: true,
      })
      .returning();

    const [superRole] = await db.select().from(roles).where(eq(roles.slug, 'super_admin'));
    if (superRole) {
      await db.insert(userRoles).values({ userId: createdUser.id, roleId: superRole.id });
    }

    await db.insert(siteSettings).values({
      key: 'super_admin_claim',
      valueJson: { claimedByUserId: createdUser.id, claimedAt: new Date().toISOString() },
    });

    await recordAuditLog({
      actorUserId: createdUser.id,
      actorEmail: createdUser.email,
      action: 'admin.bootstrap_claimed',
      resourceType: 'user',
      resourceId: createdUser.id,
    });

    const fullUser = await loadUserWithRbacById(createdUser.id);
    const token = signLocalToken({
      userId: createdUser.id,
      uid: createdUser.uid,
      email: createdUser.email,
      exp: Date.now() + ADMIN_TOKEN_TTL_MS,
    });

    res.status(201).json({ token, user: fullUser });
  } catch (error) {
    console.error('POST /auth/admin-claim failed:', error);
    res.status(500).json({ error: 'Failed to claim Super Admin account' });
  }
});

// Admin / Staff password or passcode login (server-verified scrypt or timing-safe env passcode)
authRouter.post('/auth/admin-login', rateLimit('auth-login', 15, 60_000), async (req, res) => {
  const schema = z.object({
    email: z.string().trim().email().optional(),
    password: z.string().min(1).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Credentials required' });
  }

  try {
    await ensurePersistentSessionSecret();
    const envPass = process.env.SUPER_ADMIN_PASSCODE;
    if (envPass && envPass.length > 0) {
      const a = Buffer.from(parsed.data.password);
      const b = Buffer.from(envPass);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const email = (parsed.data.email || 'admin@bitecraft.local').toLowerCase();
        const existing = await db.select().from(users).where(eq(users.email, email));
        let userId: number;
        if (existing[0]) {
          userId = existing[0].id;
        } else {
          const [u] = await db
            .insert(users)
            .values({ uid: `env-admin-${crypto.randomUUID()}`, email, name: 'Super Admin', emailVerified: true })
            .returning();
          userId = u.id;
        }
        const [superRole] = await db.select().from(roles).where(eq(roles.slug, 'super_admin'));
        if (superRole) {
          await db.insert(userRoles).values({ userId, roleId: superRole.id }).onConflictDoNothing();
        }
        const fullUser = await loadUserWithRbacById(userId);
        const token = signLocalToken({
          userId,
          uid: fullUser!.uid,
          email: fullUser!.email,
          exp: Date.now() + ADMIN_TOKEN_TTL_MS,
        });
        return res.json({ token, user: fullUser });
      }
    }

    if (!parsed.data.email) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email.toLowerCase()));

    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'Account disabled' });
    }

    const fullUser = await loadUserWithRbacById(user.id);
    const token = signLocalToken({
      userId: user.id,
      uid: user.uid,
      email: user.email,
      exp: Date.now() + ADMIN_TOKEN_TTL_MS,
    });
    res.json({ token, user: fullUser });
  } catch (error) {
    console.error('POST /auth/admin-login failed:', error);
    res.status(500).json({ error: 'Sign-in failed' });
  }
});

// Profile management
authRouter.patch('/users/me', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z.string().trim().max(30).nullable().optional(),
    preferredLang: z.enum(['en', 'ar']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid profile update' });

  try {
    await db
      .update(users)
      .set({
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
        ...(parsed.data.preferredLang !== undefined ? { preferredLang: parsed.data.preferredLang } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.authUser!.id));
    const updated = await loadUserWithRbacById(req.authUser!.id);
    res.json({ user: updated });
  } catch (error) {
    console.error('PATCH /users/me failed:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

authRouter.get('/users/me/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(addresses).where(eq(addresses.userId, req.authUser!.id)).orderBy(desc(addresses.isDefault));
    res.json({ addresses: rows });
  } catch (error) {
    console.error('GET addresses failed:', error);
    res.status(500).json({ error: 'Failed to load addresses' });
  }
});

authRouter.post('/users/me/addresses', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    label: z.string().trim().min(1).max(40),
    street: z.string().trim().min(3).max(200),
    building: z.string().trim().max(40).optional(),
    floor: z.string().trim().max(20).optional(),
    apartment: z.string().trim().max(20).optional(),
    city: z.string().trim().min(2).max(60).default('Cairo'),
    zoneId: z.number().int().positive().optional(),
    phone: z.string().trim().min(6).max(30),
    notes: z.string().trim().max(300).optional(),
    isDefault: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid address fields' });

  try {
    if (parsed.data.isDefault) {
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, req.authUser!.id));
    }
    const [created] = await db
      .insert(addresses)
      .values({
        userId: req.authUser!.id,
        ...parsed.data,
        isDefault: Boolean(parsed.data.isDefault),
      })
      .returning();
    res.status(201).json({ address: created });
  } catch (error) {
    console.error('POST address failed:', error);
    res.status(500).json({ error: 'Failed to save address' });
  }
});

authRouter.delete('/users/me/addresses/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid ID' });
  try {
    await db.delete(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, req.authUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE address failed:', error);
    res.status(500).json({ error: 'Failed to delete address' });
  }
});

authRouter.get('/users/me/favorites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({ favoriteId: favorites.id, product: products })
      .from(favorites)
      .innerJoin(products, eq(favorites.productId, products.id))
      .where(eq(favorites.userId, req.authUser!.id));
    res.json({ favorites: rows });
  } catch (error) {
    console.error('GET favorites failed:', error);
    res.status(500).json({ error: 'Failed to load favorites' });
  }
});

authRouter.post('/users/me/favorites/:productId', requireAuth, async (req: AuthRequest, res) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId)) return res.status(400).json({ error: 'Invalid product ID' });
  try {
    const existing = await db
      .select()
      .from(favorites)
      .where(and(eq(favorites.userId, req.authUser!.id), eq(favorites.productId, productId)));
    if (existing[0]) {
      await db.delete(favorites).where(eq(favorites.id, existing[0].id));
      return res.json({ favorited: false });
    }
    await db.insert(favorites).values({ userId: req.authUser!.id, productId });
    res.json({ favorited: true });
  } catch (error) {
    console.error('Toggle favorite failed:', error);
    res.status(500).json({ error: 'Failed to toggle favorite' });
  }
});

authRouter.get('/users/me/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.authUser!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(30);
    res.json({ notifications: rows });
  } catch (error) {
    console.error('GET notifications failed:', error);
    res.status(500).json({ error: 'Failed to load notifications' });
  }
});

authRouter.post('/users/me/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid notification ID' });
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.authUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Mark notification read failed:', error);
    res.status(500).json({ error: 'Failed to update notification' });
  }
});
