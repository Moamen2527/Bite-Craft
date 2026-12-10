import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { and, desc, eq, gte, isNull, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  aiConversations,
  aiMessages,
  allergens,
  auditLogs,
  categories,
  cmsSections,
  communityPosts,
  contentReports,
  coupons,
  deliveryZones,
  foodModelAssets,
  ingredientAllergens,
  ingredients,
  inventoryMovements,
  orderItems,
  orders,
  orderStatusHistory,
  permissions,
  products,
  reviews,
  rolePermissions,
  roles,
  siteSettings,
  userRoles,
  users,
} from '../../db/schema.ts';
import {
  generateUniqueAssetSlug,
  MAX_MODEL_UPLOAD_BYTES,
  MAX_THUMBNAIL_UPLOAD_BYTES,
  stripBase64DataUrlPrefix,
  validateModelBinaryContent,
} from '../../lib/adminAssetHelpers.ts';
import { hasPermission, isValidOrderTransition } from '../../lib/pricing.ts';
import { type AuthRequest, hashPassword, requirePermission } from '../../middleware/auth.ts';
import { createNotification, recordAuditLog } from '../audit.ts';

export const adminRouter = Router();

// ==========================================
// A. REAL-TIME DATABASE OVERVIEW ANALYTICS
// ==========================================

adminRouter.get('/dashboard', requirePermission('dashboard.view'), async (req, res) => {
  try {
    const range = typeof req.query.range === 'string' ? req.query.range : '30d';
    const now = new Date();
    let startDate = new Date(now.getTime() - 30 * 86400_000);
    if (range === 'today') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === '7d') {
      startDate = new Date(now.getTime() - 7 * 86400_000);
    } else if (range === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (range === 'custom' && typeof req.query.from === 'string') {
      const parsedFrom = new Date(req.query.from);
      if (!Number.isNaN(parsedFrom.getTime())) startDate = parsedFrom;
    }

    const endDate =
      range === 'custom' && typeof req.query.to === 'string' && !Number.isNaN(new Date(req.query.to).getTime())
        ? new Date(req.query.to)
        : now;

    const allOrders = await db
      .select()
      .from(orders)
      .where(and(gte(orders.createdAt, startDate), lte(orders.createdAt, endDate)))
      .orderBy(desc(orders.createdAt));

    const validRevenueOrders = allOrders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
    const totalRevenueMinor = validRevenueOrders.reduce((s, o) => s + o.totalMinor, 0);
    const pendingOrdersCount = allOrders.filter((o) => ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'].includes(o.status)).length;
    const completedOrdersCount = allOrders.filter((o) => o.status === 'delivered').length;
    const cancelledOrdersCount = allOrders.filter((o) => o.status === 'cancelled' || o.status === 'refunded').length;

    const allUsers = await db.select({ id: users.id, name: users.name, email: users.email, isActive: users.isActive, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt));
    const allProducts = await db.select().from(products).where(isNull(products.archivedAt));
    const allIngredients = await db.select().from(ingredients);
    const lowStockIngredients = allIngredients.filter((i) => i.stockQty <= i.lowStockThreshold);

    const itemsInPeriod = await db
      .select({
        titleEn: orderItems.titleSnapshotEn,
        quantity: orderItems.quantity,
        lineTotalMinor: orderItems.lineTotalMinor,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(gte(orders.createdAt, startDate), lte(orders.createdAt, endDate)));

    const productSalesMap = new Map<string, { name: string; qty: number; revenueMinor: number }>();
    for (const item of itemsInPeriod) {
      const cur = productSalesMap.get(item.titleEn) || { name: item.titleEn, qty: 0, revenueMinor: 0 };
      cur.qty += item.quantity;
      cur.revenueMinor += item.lineTotalMinor;
      productSalesMap.set(item.titleEn, cur);
    }
    const bestSellingProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    const dailyMap = new Map<string, { date: string; revenueMinor: number; orders: number }>();
    for (const o of validRevenueOrders) {
      const day = new Date(o.createdAt).toISOString().slice(0, 10);
      const cur = dailyMap.get(day) || { date: day, revenueMinor: 0, orders: 0 };
      cur.revenueMinor += o.totalMinor;
      cur.orders += 1;
      dailyMap.set(day, cur);
    }
    const chartSeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const topCreations = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.status, 'published'))
      .orderBy(desc(communityPosts.likesCount))
      .limit(5);

    res.json({
      range,
      revenueNote: 'Revenue excludes cancelled and refunded orders.',
      kpis: {
        totalRevenueMinor,
        totalOrders: allOrders.length,
        pendingOrders: pendingOrdersCount,
        completedOrders: completedOrdersCount,
        cancelledOrders: cancelledOrdersCount,
        totalCustomers: allUsers.length,
        activeCustomers: allUsers.filter((u) => u.isActive).length,
        totalProducts: allProducts.length,
        lowStockCount: lowStockIngredients.length,
      },
      lowStockIngredients,
      bestSellingProducts,
      recentOrders: allOrders.slice(0, 8),
      recentCustomers: allUsers.slice(0, 6),
      chartSeries,
      topCreations,
    });
  } catch (error) {
    console.error('GET /admin/dashboard failed:', error);
    res.status(500).json({ error: 'Failed to load dashboard analytics' });
  }
});

// ==========================================
// B. PRODUCT & CATEGORY MANAGEMENT
// ==========================================

adminRouter.get('/products', requirePermission('products.manage'), async (_req, res) => {
  try {
    const rows = await db.select().from(products).where(isNull(products.archivedAt)).orderBy(products.displayOrder);
    res.json({ products: rows });
  } catch (error) {
    console.error('GET /admin/products failed:', error);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

const productUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(100),
  categoryId: z.number().int().positive(),
  nameEn: z.string().trim().min(2).max(120),
  nameAr: z.string().trim().min(2).max(120),
  descriptionEn: z.string().trim().min(2).max(1000),
  descriptionAr: z.string().trim().min(2).max(1000),
  priceMinor: z.number().int().min(100),
  salePriceMinor: z.number().int().min(100).nullable().optional(),
  imageUrl: z.string().trim().min(1),
  badgeEn: z.string().trim().max(40).nullable().optional(),
  badgeAr: z.string().trim().max(40).nullable().optional(),
  isAvailable: z.boolean().default(true),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
});

adminRouter.post('/products', requirePermission('products.manage'), async (req: AuthRequest, res) => {
  const parsed = productUpsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid product data', details: parsed.error.flatten() });
  try {
    const [created] = await db.insert(products).values(parsed.data).returning();
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'product.create',
      resourceType: 'product',
      resourceId: created.id,
      details: { nameEn: created.nameEn },
    });
    res.status(201).json({ product: created });
  } catch (error) {
    console.error('POST /admin/products failed:', error);
    res.status(500).json({ error: 'Failed to create product (slug may already exist)' });
  }
});

adminRouter.patch('/products/:id', requirePermission('products.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = productUpsertSchema.partial().safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid product update' });
  try {
    const [updated] = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'product.update',
      resourceType: 'product',
      resourceId: id,
    });
    res.json({ product: updated });
  } catch (error) {
    console.error('PATCH /admin/products failed:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

adminRouter.delete('/products/:id', requirePermission('products.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid product ID' });
  try {
    await db.update(products).set({ archivedAt: new Date(), isAvailable: false }).where(eq(products.id, id));
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'product.archive',
      resourceType: 'product',
      resourceId: id,
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /admin/products failed:', error);
    res.status(500).json({ error: 'Failed to archive product' });
  }
});

adminRouter.get('/categories', requirePermission('categories.manage'), async (_req, res) => {
  try {
    const rows = await db.select().from(categories).where(isNull(categories.archivedAt)).orderBy(categories.displayOrder);
    res.json({ categories: rows });
  } catch (error) {
    console.error('GET /admin/categories failed:', error);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

adminRouter.post('/categories', requirePermission('categories.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    slug: z.string().trim().min(2).max(80),
    nameEn: z.string().trim().min(2).max(80),
    nameAr: z.string().trim().min(2).max(80),
    displayOrder: z.number().int().default(0),
    isActive: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid category payload' });
  try {
    const [created] = await db.insert(categories).values(parsed.data).returning();
    await recordAuditLog({ actorUserId: req.authUser!.id, actorEmail: req.authUser!.email, action: 'category.create', resourceType: 'category', resourceId: created.id });
    res.status(201).json({ category: created });
  } catch (error) {
    console.error('POST /admin/categories failed:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

adminRouter.patch('/categories/:id', requirePermission('categories.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    nameEn: z.string().trim().min(2).max(80).optional(),
    nameAr: z.string().trim().min(2).max(80).optional(),
    displayOrder: z.number().int().optional(),
    isActive: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid category update' });
  try {
    const [updated] = await db.update(categories).set(parsed.data).where(eq(categories.id, id)).returning();
    res.json({ category: updated });
  } catch (error) {
    console.error('PATCH /admin/categories failed:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// ==========================================
// C. INGREDIENTS, STUDIO CONFIG & INVENTORY
// ==========================================

const ingredientCreateSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  groupId: z.number().int().positive(),
  studioType: z.enum(['burger', 'pizza', 'both']),
  nameEn: z.string().trim().min(1).max(100),
  nameAr: z.string().trim().min(1).max(100),
  extraPriceMinor: z.number().int().min(0).default(0),
  calories: z.number().int().min(0).default(40),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default('#F15A3B'),
  layerType: z.string().trim().min(1).max(40).default('topping'),
  finishType: z.string().trim().max(40).nullable().optional(),
  descriptionEn: z.string().trim().max(400).nullable().optional(),
  descriptionAr: z.string().trim().max(400).nullable().optional(),
  maxQty: z.number().int().min(1).max(10).default(3),
  stockQty: z.number().int().min(0).default(100),
  imageUrl: z.string().trim().max(400).nullable().optional(),
  modelAssetId: z.number().int().positive().nullable().optional(),
  allergenIds: z.array(z.number().int().positive()).optional(),
  isDefault: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
});

adminRouter.post('/ingredients', requirePermission('ingredients.manage'), async (req: AuthRequest, res) => {
  const parsed = ingredientCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid ingredient payload', details: parsed.error.flatten() });
  }
  try {
    const { allergenIds, ...vals } = parsed.data;
    const [created] = await db.insert(ingredients).values(vals).returning();
    if (allergenIds?.length) {
      await db.insert(ingredientAllergens).values(
        allergenIds.map((allergenId) => ({ ingredientId: created.id, allergenId })),
      );
    }
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'ingredient.create',
      resourceType: 'ingredient',
      resourceId: created.id,
      details: { slug: created.slug },
    });
    res.status(201).json({ ingredient: created });
  } catch (error) {
    console.error('POST /admin/ingredients failed:', error);
    res.status(500).json({ error: 'Failed to create ingredient (slug may already exist)' });
  }
});

adminRouter.patch('/ingredients/:id', requirePermission('ingredients.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    nameEn: z.string().trim().min(1).max(100).optional(),
    nameAr: z.string().trim().min(1).max(100).optional(),
    extraPriceMinor: z.number().int().min(0).optional(),
    calories: z.number().int().min(0).optional(),
    maxQty: z.number().int().min(1).max(10).optional(),
    colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    layerType: z.string().trim().min(1).max(40).optional(),
    finishType: z.string().trim().max(40).nullable().optional(),
    descriptionEn: z.string().trim().max(400).nullable().optional(),
    descriptionAr: z.string().trim().max(400).nullable().optional(),
    imageUrl: z.string().trim().max(400).nullable().optional(),
    modelAssetId: z.number().int().positive().nullable().optional(),
    isAvailable: z.boolean().optional(),
    isDefault: z.boolean().optional(),
    lowStockThreshold: z.number().int().min(0).optional(),
    allergenIds: z.array(z.number().int().positive()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid ingredient update' });
  try {
    const { allergenIds, ...updates } = parsed.data;
    const [updated] = await db
      .update(ingredients)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(ingredients.id, id))
      .returning();
    if (allergenIds !== undefined) {
      await db.delete(ingredientAllergens).where(eq(ingredientAllergens.ingredientId, id));
      if (allergenIds.length) {
        await db.insert(ingredientAllergens).values(
          allergenIds.map((allergenId) => ({ ingredientId: id, allergenId })),
        );
      }
    }
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'ingredient.update',
      resourceType: 'ingredient',
      resourceId: id,
      details: parsed.data,
    });
    res.json({ ingredient: updated });
  } catch (error) {
    console.error('PATCH /admin/ingredients failed:', error);
    res.status(500).json({ error: 'Failed to update ingredient' });
  }
});

adminRouter.delete('/ingredients/:id', requirePermission('ingredients.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid ingredient ID' });
  try {
    await db.update(ingredients).set({ isAvailable: false, updatedAt: new Date() }).where(eq(ingredients.id, id));
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'ingredient.deactivate',
      resourceType: 'ingredient',
      resourceId: id,
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /admin/ingredients failed:', error);
    res.status(500).json({ error: 'Failed to deactivate ingredient' });
  }
});

// 3D MODEL ASSETS & SECURE MEDIA UPLOADS
adminRouter.get('/model-assets', requirePermission('ingredients.manage'), async (_req, res) => {
  try {
    const rows = await db.select().from(foodModelAssets).orderBy(desc(foodModelAssets.updatedAt));
    res.json({ assets: rows });
  } catch (error) {
    console.error('GET /admin/model-assets failed:', error);
    res.status(500).json({ error: 'Failed to load 3D model assets' });
  }
});

const modelAssetSchema = z.object({
  slug: z.string().trim().max(100).optional().default(''),
  name: z.string().trim().min(2).max(120),
  studioType: z.enum(['burger', 'pizza', 'both']),
  category: z.string().trim().min(2).max(60),
  glbUrl: z.string().trim().max(400).nullable().optional(),
  thumbnailUrl: z.string().trim().max(400).nullable().optional(),
  fileFormat: z.enum(['glb', 'gltf', 'procedural-pbr']).default('glb'),
  polyCount: z.number().int().min(0).default(0),
  scaleFactor: z.number().int().min(10).max(500).default(100),
  sourceLicense: z.string().trim().max(160).default('Custom Studio GLB'),
  isActive: z.boolean().default(true),
});

adminRouter.post('/model-assets', requirePermission('ingredients.manage'), async (req: AuthRequest, res) => {
  const parsed = modelAssetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid 3D asset payload' });
  try {
    const existingRows = await db.select({ slug: foodModelAssets.slug }).from(foodModelAssets);
    const uniqueSlug = generateUniqueAssetSlug(
      parsed.data.slug || '',
      parsed.data.name,
      existingRows.map((r) => r.slug),
    );
    const [created] = await db
      .insert(foodModelAssets)
      .values({ ...parsed.data, slug: uniqueSlug })
      .returning();
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'model_asset.create',
      resourceType: 'food_model_asset',
      resourceId: created.id,
      details: { slug: created.slug, fileFormat: created.fileFormat },
    });
    res.status(201).json({ asset: created });
  } catch (error) {
    console.error('POST /admin/model-assets failed:', error);
    res.status(500).json({ error: 'Failed to create 3D model asset' });
  }
});

adminRouter.patch('/model-assets/:id', requirePermission('ingredients.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = modelAssetSchema.partial().safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid asset update' });
  try {
    const updates = { ...parsed.data };
    if (updates.slug === '') delete updates.slug;
    const [updated] = await db
      .update(foodModelAssets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(foodModelAssets.id, id))
      .returning();
    res.json({ asset: updated });
  } catch (error) {
    console.error('PATCH /admin/model-assets failed:', error);
    res.status(500).json({ error: 'Failed to update 3D asset' });
  }
});

adminRouter.delete('/model-assets/:id', requirePermission('ingredients.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid asset ID' });
  try {
    await db
      .update(ingredients)
      .set({ modelAssetId: null, updatedAt: new Date() })
      .where(eq(ingredients.modelAssetId, id));
    await db.delete(foodModelAssets).where(eq(foodModelAssets.id, id));
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'model_asset.delete',
      resourceType: 'food_model_asset',
      resourceId: id,
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /admin/model-assets failed:', error);
    res.status(500).json({ error: 'Failed to delete 3D asset' });
  }
});

const uploadSchema = z
  .object({
    filename: z.string().trim().min(3).max(120),
    contentBase64: z.string().min(4).max(36_000_000).optional(),
    base64: z.string().min(4).max(36_000_000).optional(),
    folder: z.enum(['models', 'thumbnails']).default('models'),
  })
  .refine((d) => Boolean(d.contentBase64 || d.base64), {
    message: 'Missing base64 file content',
  });

adminRouter.post('/upload', requirePermission('ingredients.manage'), async (req: AuthRequest, res) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid upload request or file exceeds 25 MB limit' });
  }

  const ext = path.extname(parsed.data.filename).toLowerCase();
  const allowedExts =
    parsed.data.folder === 'models' ? ['.glb', '.gltf'] : ['.png', '.jpg', '.jpeg', '.webp'];
  if (!allowedExts.includes(ext)) {
    return res.status(400).json({ error: `Unsupported file extension ${ext}. Allowed: ${allowedExts.join(', ')}` });
  }

  try {
    const payloadStr = parsed.data.contentBase64 || parsed.data.base64 || '';
    const rawB64 = stripBase64DataUrlPrefix(payloadStr);
    const buffer = Buffer.from(rawB64, 'base64');
    const maxBytes = parsed.data.folder === 'models' ? MAX_MODEL_UPLOAD_BYTES : MAX_THUMBNAIL_UPLOAD_BYTES;
    if (buffer.length === 0 || buffer.length > maxBytes) {
      return res.status(400).json({
        error: `Decoded file must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB`,
      });
    }

    if (parsed.data.folder === 'models') {
      const contentCheck = validateModelBinaryContent(ext, buffer);
      if (!contentCheck.valid) {
        return res.status(400).json({ error: contentCheck.error });
      }
    }

    const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
    const targetDir = path.resolve(uploadsRoot, parsed.data.folder);
    await fs.mkdir(targetDir, { recursive: true });

    const safeStem = path
      .basename(parsed.data.filename, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 48);
    const uniqueName = `${safeStem || 'asset'}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const resolvedTarget = path.resolve(targetDir, uniqueName);
    if (!resolvedTarget.startsWith(targetDir + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload path' });
    }

    await fs.writeFile(resolvedTarget, buffer);
    const publicUrl = `/uploads/${parsed.data.folder}/${uniqueName}`;

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'asset.upload',
      resourceType: 'upload',
      resourceId: publicUrl,
      details: { bytes: buffer.length },
    });

    res.status(201).json({ url: publicUrl, bytes: buffer.length });
  } catch (error) {
    console.error('POST /admin/upload failed:', error);
    res.status(500).json({ error: 'Failed to store uploaded file' });
  }
});

adminRouter.get('/ai-logs', requirePermission('dashboard.view'), async (_req, res) => {
  try {
    const convs = await db.select().from(aiConversations).orderBy(desc(aiConversations.updatedAt)).limit(25);
    const msgs = await db.select().from(aiMessages).orderBy(desc(aiMessages.createdAt)).limit(60);
    res.json({ conversations: convs, messages: msgs });
  } catch (error) {
    console.error('GET /admin/ai-logs failed:', error);
    res.status(500).json({ error: 'Failed to load AI Chef logs' });
  }
});

adminRouter.post('/inventory/adjust', requirePermission('inventory.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    ingredientId: z.number().int().positive(),
    deltaQty: z.number().int().refine((n) => n !== 0),
    reason: z.string().trim().min(2).max(200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid stock adjustment' });

  try {
    const result = await db.transaction(async (tx) => {
      const [ing] = await tx.select().from(ingredients).where(eq(ingredients.id, parsed.data.ingredientId));
      if (!ing) throw new Error('Ingredient not found');
      const newQty = Math.max(0, ing.stockQty + parsed.data.deltaQty);
      const [updated] = await tx
        .update(ingredients)
        .set({ stockQty: newQty, isAvailable: newQty > 0 ? ing.isAvailable : false, updatedAt: new Date() })
        .where(eq(ingredients.id, ing.id))
        .returning();
      await tx.insert(inventoryMovements).values({
        ingredientId: ing.id,
        deltaQty: parsed.data.deltaQty,
        previousQty: ing.stockQty,
        newQty,
        reason: parsed.data.reason,
        performedByUserId: req.authUser!.id,
      });
      return updated;
    });
    res.json({ ingredient: result });
  } catch (error) {
    console.error('Inventory adjust failed:', error);
    res.status(500).json({ error: 'Failed to adjust inventory' });
  }
});

adminRouter.get('/inventory/movements', requirePermission('inventory.manage'), async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: inventoryMovements.id,
        ingredientId: inventoryMovements.ingredientId,
        ingredientName: ingredients.nameEn,
        deltaQty: inventoryMovements.deltaQty,
        previousQty: inventoryMovements.previousQty,
        newQty: inventoryMovements.newQty,
        reason: inventoryMovements.reason,
        createdAt: inventoryMovements.createdAt,
      })
      .from(inventoryMovements)
      .innerJoin(ingredients, eq(inventoryMovements.ingredientId, ingredients.id))
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(50);
    res.json({ movements: rows });
  } catch (error) {
    console.error('GET /admin/inventory/movements failed:', error);
    res.status(500).json({ error: 'Failed to load stock movements' });
  }
});

// ==========================================
// D. ORDER MANAGEMENT
// ==========================================

adminRouter.get('/orders', requirePermission('orders.view'), async (req, res) => {
  try {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
    const orderRows =
      statusFilter !== 'all'
        ? await db.select().from(orders).where(eq(orders.status, statusFilter)).orderBy(desc(orders.createdAt))
        : await db.select().from(orders).orderBy(desc(orders.createdAt));

    const allItems = await db.select().from(orderItems);
    const itemsMap = new Map<number, typeof allItems>();
    for (const it of allItems) {
      const list = itemsMap.get(it.orderId) || [];
      list.push(it);
      itemsMap.set(it.orderId, list);
    }

    res.json({
      orders: orderRows.map((o) => ({
        ...o,
        items: itemsMap.get(o.id) || [],
      })),
    });
  } catch (error) {
    console.error('GET /admin/orders failed:', error);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

adminRouter.patch('/orders/:id/status', requirePermission('orders.update_status'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'refunded']),
    note: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid status update' });

  // Financial/refund protection: only roles with orders.refund may refund
  if (parsed.data.status === 'refunded' && !hasPermission(req.authUser!.permissions, 'orders.refund')) {
    return res.status(403).json({ error: 'Only authorized financial admins can issue refunds' });
  }

  try {
    const [existing] = await db.select().from(orders).where(eq(orders.id, id));
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    if (!isValidOrderTransition(existing.status, parsed.data.status)) {
      return res.status(400).json({ error: `Cannot transition order from ${existing.status} to ${parsed.data.status}` });
    }

    const [updated] = await db
      .update(orders)
      .set({
        status: parsed.data.status,
        paymentStatus: parsed.data.status === 'refunded' ? 'refunded' : parsed.data.status === 'delivered' ? 'paid' : existing.paymentStatus,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    await db.insert(orderStatusHistory).values({
      orderId: id,
      fromStatus: existing.status,
      toStatus: parsed.data.status,
      changedByUserId: req.authUser!.id,
      note: parsed.data.note || null,
    });

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'order.status_change',
      resourceType: 'order',
      resourceId: existing.orderNumber,
      details: { from: existing.status, to: parsed.data.status },
    });

    if (existing.userId) {
      await createNotification({
        userId: existing.userId,
        type: 'order_status',
        titleEn: `Order ${existing.orderNumber} is ${parsed.data.status.replace(/_/g, ' ')}`,
        titleAr: `تحديث حالة الطلب ${existing.orderNumber}`,
        bodyEn: `Your BiteCraft order status changed to ${parsed.data.status.replace(/_/g, ' ')}.`,
        bodyAr: `تم تحديث حالة طلبك إلى ${parsed.data.status}.`,
        linkUrl: '/account',
      });
    }

    res.json({ order: updated });
  } catch (error) {
    console.error('PATCH /admin/orders/:id/status failed:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

adminRouter.patch('/orders/:id/notes', requirePermission('orders.view'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ internalNotes: z.string().trim().max(500) }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid notes payload' });
  try {
    const [updated] = await db
      .update(orders)
      .set({ internalNotes: parsed.data.internalNotes, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    res.json({ order: updated });
  } catch (error) {
    console.error('Update internal notes failed:', error);
    res.status(500).json({ error: 'Failed to save internal notes' });
  }
});

// ==========================================
// E. CUSTOMERS, COUPONS, COMMUNITY & REVIEWS
// ==========================================

adminRouter.get('/customers', requirePermission('customers.view'), async (_req, res) => {
  try {
    const customerRows = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        phone: users.phone,
        isActive: users.isActive,
        supportNotes: users.supportNotes,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));

    const orderStats = await db
      .select({
        userId: orders.userId,
        orderCount: sql<number>`COUNT(*)::int`,
        spentMinor: sql<number>`COALESCE(SUM(${orders.totalMinor}), 0)::int`,
      })
      .from(orders)
      .groupBy(orders.userId);
    const statsMap = new Map(orderStats.map((s) => [s.userId, s]));

    res.json({
      customers: customerRows.map((c) => ({
        ...c,
        orderCount: statsMap.get(c.id)?.orderCount ?? 0,
        spentMinor: statsMap.get(c.id)?.spentMinor ?? 0,
      })),
    });
  } catch (error) {
    console.error('GET /admin/customers failed:', error);
    res.status(500).json({ error: 'Failed to load customers' });
  }
});

adminRouter.patch('/customers/:id', requirePermission('customers.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ isActive: z.boolean().optional(), supportNotes: z.string().max(500).optional() }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid customer update' });
  try {
    const [updated] = await db
      .update(users)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'customer.update',
      resourceType: 'user',
      resourceId: id,
      details: parsed.data,
    });
    res.json({ customer: updated });
  } catch (error) {
    console.error('PATCH /admin/customers failed:', error);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

adminRouter.get('/coupons', requirePermission('promotions.manage'), async (_req, res) => {
  try {
    const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
    res.json({ coupons: rows });
  } catch (error) {
    console.error('GET /admin/coupons failed:', error);
    res.status(500).json({ error: 'Failed to load coupons' });
  }
});

adminRouter.post('/coupons', requirePermission('promotions.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    code: z.string().trim().min(2).max(40),
    discountType: z.enum(['percentage', 'fixed']),
    discountValue: z.number().int().positive(),
    minOrderMinor: z.number().int().min(0).default(0),
    maxUses: z.number().int().positive().nullable().optional(),
    expiresAt: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid coupon fields' });
  try {
    const [created] = await db
      .insert(coupons)
      .values({
        code: parsed.data.code.toUpperCase(),
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        minOrderMinor: parsed.data.minOrderMinor,
        maxUses: parsed.data.maxUses ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        isActive: parsed.data.isActive,
      })
      .returning();
    await recordAuditLog({ actorUserId: req.authUser!.id, actorEmail: req.authUser!.email, action: 'coupon.create', resourceType: 'coupon', resourceId: created.code });
    res.status(201).json({ coupon: created });
  } catch (error) {
    console.error('POST /admin/coupons failed:', error);
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

adminRouter.patch('/coupons/:id', requirePermission('promotions.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid coupon update' });
  try {
    const [updated] = await db.update(coupons).set({ isActive: parsed.data.isActive }).where(eq(coupons.id, id)).returning();
    res.json({ coupon: updated });
  } catch (error) {
    console.error('PATCH /admin/coupons failed:', error);
    res.status(500).json({ error: 'Failed to update coupon' });
  }
});

adminRouter.get('/community', requirePermission('community.moderate'), async (_req, res) => {
  try {
    const posts = await db
      .select({
        id: communityPosts.id,
        title: communityPosts.title,
        studioType: communityPosts.studioType,
        isFeatured: communityPosts.isFeatured,
        status: communityPosts.status,
        likesCount: communityPosts.likesCount,
        authorName: users.name,
        createdAt: communityPosts.createdAt,
      })
      .from(communityPosts)
      .innerJoin(users, eq(communityPosts.userId, users.id))
      .orderBy(desc(communityPosts.createdAt));
    const reports = await db.select().from(contentReports).orderBy(desc(contentReports.createdAt));
    res.json({ posts, reports });
  } catch (error) {
    console.error('GET /admin/community failed:', error);
    res.status(500).json({ error: 'Failed to load community moderation data' });
  }
});

adminRouter.patch('/community/:id', requirePermission('community.moderate'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ isFeatured: z.boolean().optional(), status: z.enum(['published', 'hidden', 'removed']).optional() }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid moderation update' });
  try {
    const [updated] = await db.update(communityPosts).set(parsed.data).where(eq(communityPosts.id, id)).returning();
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'community.moderate',
      resourceType: 'community_post',
      resourceId: id,
      details: parsed.data,
    });
    res.json({ post: updated });
  } catch (error) {
    console.error('PATCH /admin/community failed:', error);
    res.status(500).json({ error: 'Failed to moderate post' });
  }
});

adminRouter.patch('/reports/:id', requirePermission('community.moderate'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ status: z.enum(['reviewed', 'dismissed', 'actioned']), resolutionNotes: z.string().max(300).optional() }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid report update' });
  try {
    const [updated] = await db
      .update(contentReports)
      .set({ ...parsed.data, reviewedBy: req.authUser!.id })
      .where(eq(contentReports.id, id))
      .returning();
    res.json({ report: updated });
  } catch (error) {
    console.error('PATCH /admin/reports failed:', error);
    res.status(500).json({ error: 'Failed to update report' });
  }
});

adminRouter.get('/reviews', requirePermission('reviews.moderate'), async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        productName: products.nameEn,
        authorName: reviews.authorName,
        rating: reviews.rating,
        comment: reviews.comment,
        adminReply: reviews.adminReply,
        isHidden: reviews.isHidden,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .orderBy(desc(reviews.createdAt));
    res.json({ reviews: rows });
  } catch (error) {
    console.error('GET /admin/reviews failed:', error);
    res.status(500).json({ error: 'Failed to load reviews' });
  }
});

adminRouter.patch('/reviews/:id', requirePermission('reviews.moderate'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ adminReply: z.string().max(500).nullable().optional(), isHidden: z.boolean().optional() }).safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid review update' });
  try {
    const [updated] = await db.update(reviews).set(parsed.data).where(eq(reviews.id, id)).returning();
    await recordAuditLog({ actorUserId: req.authUser!.id, actorEmail: req.authUser!.email, action: 'review.moderate', resourceType: 'review', resourceId: id });
    res.json({ review: updated });
  } catch (error) {
    console.error('PATCH /admin/reviews failed:', error);
    res.status(500).json({ error: 'Failed to update review' });
  }
});

// ==========================================
// F. CMS, DELIVERY ZONES, STAFF & RBAC, AUDIT, REPORTS, SETTINGS
// ==========================================

adminRouter.get('/cms', requirePermission('cms.manage'), async (_req, res) => {
  try {
    const rows = await db.select().from(cmsSections);
    res.json({ sections: rows });
  } catch (error) {
    console.error('GET /admin/cms failed:', error);
    res.status(500).json({ error: 'Failed to load CMS sections' });
  }
});

adminRouter.put('/cms/:sectionKey', requirePermission('cms.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    titleEn: z.string().trim().min(1).max(200),
    titleAr: z.string().trim().min(1).max(200),
    subtitleEn: z.string().max(300).nullable().optional(),
    subtitleAr: z.string().max(300).nullable().optional(),
    bodyEn: z.string().max(2000).nullable().optional(),
    bodyAr: z.string().max(2000).nullable().optional(),
    ctaLabelEn: z.string().max(60).nullable().optional(),
    ctaLabelAr: z.string().max(60).nullable().optional(),
    isActive: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid CMS section fields' });
  try {
    const [updated] = await db
      .update(cmsSections)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(cmsSections.sectionKey, req.params.sectionKey))
      .returning();
    await recordAuditLog({ actorUserId: req.authUser!.id, actorEmail: req.authUser!.email, action: 'cms.update', resourceType: 'cms_section', resourceId: req.params.sectionKey });
    res.json({ section: updated });
  } catch (error) {
    console.error('PUT /admin/cms failed:', error);
    res.status(500).json({ error: 'Failed to update CMS section' });
  }
});

adminRouter.get('/delivery-zones', requirePermission('delivery.manage'), async (_req, res) => {
  try {
    const rows = await db.select().from(deliveryZones).orderBy(deliveryZones.id);
    res.json({ zones: rows });
  } catch (error) {
    console.error('GET /admin/delivery-zones failed:', error);
    res.status(500).json({ error: 'Failed to load delivery zones' });
  }
});

adminRouter.post('/delivery-zones', requirePermission('delivery.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    nameEn: z.string().trim().min(2).max(100),
    nameAr: z.string().trim().min(2).max(100),
    feeMinor: z.number().int().min(0),
    minOrderMinor: z.number().int().min(0),
    estimatedMinutes: z.number().int().min(5).max(180),
    isActive: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid delivery zone' });
  try {
    const [created] = await db.insert(deliveryZones).values(parsed.data).returning();
    res.status(201).json({ zone: created });
  } catch (error) {
    console.error('POST /admin/delivery-zones failed:', error);
    res.status(500).json({ error: 'Failed to create delivery zone' });
  }
});

adminRouter.patch('/delivery-zones/:id', requirePermission('delivery.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = z
    .object({
      feeMinor: z.number().int().min(0).optional(),
      minOrderMinor: z.number().int().min(0).optional(),
      estimatedMinutes: z.number().int().min(5).optional(),
      isActive: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid delivery zone update' });
  try {
    const [updated] = await db.update(deliveryZones).set(parsed.data).where(eq(deliveryZones.id, id)).returning();
    res.json({ zone: updated });
  } catch (error) {
    console.error('PATCH /admin/delivery-zones failed:', error);
    res.status(500).json({ error: 'Failed to update delivery zone' });
  }
});

adminRouter.get('/staff', requirePermission('staff.manage'), async (_req, res) => {
  try {
    const allUsers = await db.select({ id: users.id, email: users.email, name: users.name, isActive: users.isActive, createdAt: users.createdAt }).from(users);
    const allRoles = await db.select().from(roles);
    const allPerms = await db.select().from(permissions);
    const urRows = await db.select().from(userRoles);
    const rpRows = await db.select().from(rolePermissions);

    res.json({
      staff: allUsers.map((u) => {
        const assignedRoleIds = urRows.filter((ur) => ur.userId === u.id).map((ur) => ur.roleId);
        return {
          ...u,
          roles: allRoles.filter((r) => assignedRoleIds.includes(r.id)),
        };
      }),
      roles: allRoles.map((r) => ({
        ...r,
        permissionKeys: rpRows
          .filter((rp) => rp.roleId === r.id)
          .map((rp) => allPerms.find((p) => p.id === rp.permissionId)?.key)
          .filter(Boolean),
      })),
      permissions: allPerms,
    });
  } catch (error) {
    console.error('GET /admin/staff failed:', error);
    res.status(500).json({ error: 'Failed to load staff & roles' });
  }
});

adminRouter.post('/staff/invite', requirePermission('staff.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    password: z.string().min(8).max(128),
    roleId: z.number().int().positive(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid staff invite payload' });
  try {
    const [existing] = await db.select().from(users).where(eq(users.email, parsed.data.email.toLowerCase()));
    if (existing) return res.status(409).json({ error: 'A user with this email already exists' });

    const [created] = await db
      .insert(users)
      .values({
        uid: `staff-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name,
        passwordHash: hashPassword(parsed.data.password),
        emailVerified: true,
      })
      .returning();

    await db.insert(userRoles).values({
      userId: created.id,
      roleId: parsed.data.roleId,
      assignedBy: req.authUser!.id,
    });

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'staff.invite',
      resourceType: 'user',
      resourceId: created.id,
      details: { roleId: parsed.data.roleId, email: created.email },
    });

    res.status(201).json({ ok: true, staffId: created.id });
  } catch (error) {
    console.error('POST /admin/staff/invite failed:', error);
    res.status(500).json({ error: 'Failed to create staff account' });
  }
});

adminRouter.patch('/staff/:id/role', requirePermission('staff.manage'), async (req: AuthRequest, res) => {
  const userId = Number(req.params.id);
  const parsed = z.object({ roleId: z.number().int().positive(), isActive: z.boolean().optional() }).safeParse(req.body);
  if (!Number.isInteger(userId) || !parsed.success) return res.status(400).json({ error: 'Invalid role assignment' });
  try {
    await db.delete(userRoles).where(eq(userRoles.userId, userId));
    await db.insert(userRoles).values({ userId, roleId: parsed.data.roleId, assignedBy: req.authUser!.id });
    if (parsed.data.isActive !== undefined) {
      await db.update(users).set({ isActive: parsed.data.isActive }).where(eq(users.id, userId));
    }
    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'staff.role_change',
      resourceType: 'user',
      resourceId: userId,
      details: parsed.data,
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('PATCH /admin/staff/:id/role failed:', error);
    res.status(500).json({ error: 'Failed to update staff role' });
  }
});

adminRouter.get('/audit-logs', requirePermission('audit.view'), async (_req, res) => {
  try {
    const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    res.json({ logs: rows });
  } catch (error) {
    console.error('GET /admin/audit-logs failed:', error);
    res.status(500).json({ error: 'Failed to load audit logs' });
  }
});

function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

adminRouter.get('/reports/export', requirePermission('reports.export'), async (req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const header = ['OrderNumber', 'CreatedAt', 'CustomerName', 'Fulfillment', 'Status', 'PaymentStatus', 'SubtotalEGP', 'DiscountEGP', 'TaxEGP', 'DeliveryEGP', 'TotalEGP'];
    const lines = [
      header.join(','),
      ...rows.map((o) =>
        [
          sanitizeCsvCell(o.orderNumber),
          sanitizeCsvCell(new Date(o.createdAt).toISOString()),
          sanitizeCsvCell(o.customerName),
          sanitizeCsvCell(o.fulfillmentType),
          sanitizeCsvCell(o.status),
          sanitizeCsvCell(o.paymentStatus),
          (o.subtotalMinor / 100).toFixed(2),
          (o.discountMinor / 100).toFixed(2),
          (o.taxMinor / 100).toFixed(2),
          (o.deliveryFeeMinor / 100).toFixed(2),
          (o.totalMinor / 100).toFixed(2),
        ].join(','),
      ),
    ];

    await recordAuditLog({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'reports.export_csv',
      resourceType: 'orders',
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bitecraft-orders-report.csv"');
    res.send(lines.join('\n'));
  } catch (error) {
    console.error('GET /admin/reports/export failed:', error);
    res.status(500).json({ error: 'Failed to export CSV report' });
  }
});

adminRouter.get('/settings', requirePermission('settings.manage'), async (_req, res) => {
  try {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, 'general'));
    res.json({
      general: row?.valueJson || {},
      integrations: {
        paymobConfigured: Boolean(process.env.PAYMOB_API_KEY && process.env.PAYMOB_HMAC_SECRET),
        smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      },
    });
  } catch (error) {
    console.error('GET /admin/settings failed:', error);
    res.status(500).json({ error: 'Failed to load settings' });
  }
});

adminRouter.put('/settings', requirePermission('settings.manage'), async (req: AuthRequest, res) => {
  const parsed = z.record(z.string(), z.unknown()).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid settings payload' });
  try {
    await db
      .insert(siteSettings)
      .values({ key: 'general', valueJson: parsed.data })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { valueJson: parsed.data, updatedAt: new Date() },
      });
    await recordAuditLog({ actorUserId: req.authUser!.id, actorEmail: req.authUser!.email, action: 'settings.update', resourceType: 'site_settings' });
    res.json({ ok: true });
  } catch (error) {
    console.error('PUT /admin/settings failed:', error);
    res.status(500).json({ error: 'Failed to save settings' });
  }
});
