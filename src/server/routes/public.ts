import { Router } from 'express';
import { and, asc, desc, eq, ilike, isNull, lte, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  allergens,
  categories,
  cmsSections,
  coupons,
  deliveryZones,
  foodModelAssets,
  ingredientAllergens,
  ingredientGroups,
  ingredients,
  newsletterSubscribers,
  products,
  reviews,
  siteSettings,
} from '../../db/schema.ts';
import { evaluateCoupon } from '../../lib/pricing.ts';
import { type AuthRequest, rateLimit, requireAuth } from '../../middleware/auth.ts';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'bitecraft-api', timestamp: new Date().toISOString() });
});

publicRouter.get('/cms', async (_req, res) => {
  try {
    const sections = await db.select().from(cmsSections);
    const settingsRows = await db.select().from(siteSettings);
    const settingsMap: Record<string, unknown> = {};
    for (const s of settingsRows) {
      if (s.key !== 'super_admin_claim') {
        settingsMap[s.key] = s.valueJson;
      }
    }
    res.json({
      sections: Object.fromEntries(sections.map((s) => [s.sectionKey, s])),
      settings: settingsMap,
      integrations: {
        paymobConfigured: Boolean(process.env.PAYMOB_API_KEY && process.env.PAYMOB_HMAC_SECRET),
        smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      },
    });
  } catch (error) {
    console.error('GET /cms failed:', error);
    res.status(500).json({ error: 'Failed to load site content' });
  }
});

publicRouter.get('/categories', async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(categories)
      .where(and(eq(categories.isActive, true), isNull(categories.archivedAt)))
      .orderBy(asc(categories.displayOrder), asc(categories.id));
    res.json({ categories: rows });
  } catch (error) {
    console.error('GET /categories failed:', error);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

publicRouter.get('/products', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
    const maxPriceMinor = req.query.maxPriceMinor ? Number(req.query.maxPriceMinor) : null;
    const bestSellersOnly = req.query.bestSeller === 'true';

    const conditions = [isNull(products.archivedAt)];

    if (categorySlug && categorySlug !== 'all') {
      const [cat] = await db.select().from(categories).where(eq(categories.slug, categorySlug));
      if (cat) {
        conditions.push(eq(products.categoryId, cat.id));
      } else {
        return res.json({ products: [] });
      }
    }

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(products.nameEn, pattern),
          ilike(products.nameAr, pattern),
          ilike(products.descriptionEn, pattern),
          ilike(products.descriptionAr, pattern),
        )!,
      );
    }

    if (maxPriceMinor && Number.isFinite(maxPriceMinor) && maxPriceMinor > 0) {
      conditions.push(lte(products.priceMinor, maxPriceMinor));
    }

    if (bestSellersOnly) {
      conditions.push(eq(products.isBestSeller, true));
    }

    const orderBy =
      sort === 'price_asc'
        ? asc(products.priceMinor)
        : sort === 'price_desc'
          ? desc(products.priceMinor)
          : sort === 'bestseller'
            ? desc(products.isBestSeller)
            : asc(products.displayOrder);

    const rows = await db
      .select()
      .from(products)
      .where(and(...conditions))
      .orderBy(orderBy, asc(products.id));

    const catRows = await db.select().from(categories);
    const catMap = new Map(catRows.map((c) => [c.id, c]));

    res.json({
      products: rows.map((p) => ({
        ...p,
        category: catMap.get(p.categoryId) || null,
      })),
    });
  } catch (error) {
    console.error('GET /products failed:', error);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

publicRouter.get('/products/:slug', async (req, res) => {
  try {
    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, req.params.slug), isNull(products.archivedAt)));
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const [cat] = await db.select().from(categories).where(eq(categories.id, product.categoryId));
    const productReviews = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.productId, product.id), eq(reviews.isHidden, false)))
      .orderBy(desc(reviews.createdAt));

    const related = await db
      .select()
      .from(products)
      .where(and(isNull(products.archivedAt), eq(products.isAvailable, true)))
      .orderBy(desc(products.isBestSeller))
      .limit(5);

    res.json({
      product: { ...product, category: cat || null },
      reviews: productReviews,
      related: related.filter((r) => r.id !== product.id).slice(0, 4),
    });
  } catch (error) {
    console.error('GET /products/:slug failed:', error);
    res.status(500).json({ error: 'Failed to load product details' });
  }
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(800),
});

publicRouter.post('/products/:slug/reviews', requireAuth, rateLimit('reviews', 10, 60_000), async (req: AuthRequest, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid review payload', details: parsed.error.flatten() });
  }
  try {
    const [product] = await db.select().from(products).where(eq(products.slug, req.params.slug));
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const [created] = await db
      .insert(reviews)
      .values({
        productId: product.id,
        userId: req.authUser!.id,
        authorName: req.authUser!.name,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .returning();

    res.status(201).json({ review: created });
  } catch (error) {
    console.error('POST review failed:', error);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

publicRouter.get('/allergens', async (_req, res) => {
  try {
    const rows = await db.select().from(allergens).orderBy(asc(allergens.id));
    res.json({ allergens: rows });
  } catch (error) {
    console.error('GET /allergens failed:', error);
    res.status(500).json({ error: 'Failed to load allergens' });
  }
});

publicRouter.get('/ingredients', async (req, res) => {
  try {
    const studioType = typeof req.query.studioType === 'string' ? req.query.studioType : null;
    const groups = await db
      .select()
      .from(ingredientGroups)
      .orderBy(asc(ingredientGroups.displayOrder));
    const ings = await db
      .select()
      .from(ingredients)
      .orderBy(asc(ingredients.displayOrder), asc(ingredients.id));
    const allergenRows = await db.select().from(allergens);
    const ingAllergens = await db.select().from(ingredientAllergens);
    const modelAssets = await db.select().from(foodModelAssets);

    const allergenById = new Map(allergenRows.map((a) => [a.id, a]));
    const assetById = new Map(modelAssets.map((m) => [m.id, m]));
    const allergensByIngId = new Map<number, Array<{ slug: string; nameEn: string; nameAr: string }>>();
    for (const row of ingAllergens) {
      const a = allergenById.get(row.allergenId);
      if (!a) continue;
      const list = allergensByIngId.get(row.ingredientId) || [];
      list.push({ slug: a.slug, nameEn: a.nameEn, nameAr: a.nameAr });
      allergensByIngId.set(row.ingredientId, list);
    }

    const filteredGroups = studioType ? groups.filter((g) => g.studioType === studioType || g.studioType === 'both') : groups;
    const filteredIngs = (studioType ? ings.filter((i) => i.studioType === studioType || i.studioType === 'both') : ings).map((ing) => ({
      ...ing,
      allergens: allergensByIngId.get(ing.id) || [],
      modelAsset: ing.modelAssetId ? assetById.get(ing.modelAssetId) || null : null,
    }));

    res.json({ groups: filteredGroups, ingredients: filteredIngs, allergens: allergenRows });
  } catch (error) {
    console.error('GET /ingredients failed:', error);
    res.status(500).json({ error: 'Failed to load ingredients' });
  }
});

publicRouter.get('/delivery-zones', async (_req, res) => {
  try {
    const zones = await db.select().from(deliveryZones).where(eq(deliveryZones.isActive, true)).orderBy(asc(deliveryZones.id));
    res.json({ zones });
  } catch (error) {
    console.error('GET /delivery-zones failed:', error);
    res.status(500).json({ error: 'Failed to load delivery zones' });
  }
});

publicRouter.post('/coupons/validate', rateLimit('coupons', 20, 60_000), async (req, res) => {
  const schema = z.object({
    code: z.string().trim().min(2).max(40),
    subtotalMinor: z.number().int().min(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid coupon check request' });

  try {
    const [coupon] = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, parsed.data.code.toUpperCase()));
    const result = evaluateCoupon(parsed.data.subtotalMinor, coupon);
    if (!result.valid) {
      return res.status(400).json({ valid: false, error: result.reason });
    }
    res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountMinor: result.discountMinor,
    });
  } catch (error) {
    console.error('POST /coupons/validate failed:', error);
    res.status(500).json({ error: 'Failed to validate coupon' });
  }
});

publicRouter.post('/newsletter', rateLimit('newsletter', 10, 60_000), async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please provide a valid email address' });

  try {
    await db
      .insert(newsletterSubscribers)
      .values({ email: parsed.data.email.toLowerCase() })
      .onConflictDoNothing();
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error('POST /newsletter failed:', error);
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

publicRouter.get('/docs', (_req, res) => {
  res.json({
    openapi: '3.0.3',
    info: {
      title: 'BiteCraft Restaurant Ecosystem API',
      version: '1.0.0',
      description: 'REST API for BiteCraft Storefront, 3D Burger & Pizza Studios, Community, Orders, and RBAC Admin Console.',
    },
    paths: {
      '/api/health': { get: { summary: 'Health check' } },
      '/api/cms': { get: { summary: 'Fetch CMS sections and restaurant settings' } },
      '/api/categories': { get: { summary: 'List active categories' } },
      '/api/products': { get: { summary: 'Search, filter, and sort products' } },
      '/api/products/{slug}': { get: { summary: 'Get product details, reviews, and related items' } },
      '/api/ingredients': { get: { summary: 'Get studio ingredient groups, allergens, 3D model assets, and live prices' } },
      '/api/allergens': { get: { summary: 'List supported allergens' } },
      '/api/ai-chef/chat': { post: { summary: 'Chat with BiteCraft AI Food Chef (server-side Gemini)' } },
      '/api/ar-models': { post: { summary: 'Save shareable Made with AR snapshot' } },
      '/api/custom-creations': { get: { summary: 'List user custom creations' }, post: { summary: 'Save custom creation with server-side price calculation' } },
      '/api/community': { get: { summary: 'Browse community creations' }, post: { summary: 'Publish creation to community' } },
      '/api/cart': { get: { summary: 'Fetch cart with recalculated totals' } },
      '/api/orders': { get: { summary: 'List orders' }, post: { summary: 'Create transaction-safe order with price snapshots' } },
      '/api/payments/paymob/webhook': { post: { summary: 'Verify Paymob HMAC webhook and update payment status' } },
      '/api/admin/dashboard': { get: { summary: 'Real-time database analytics for Admin Dashboard' } },
      '/api/admin/products': { post: { summary: 'Create product (RBAC: products.manage)' } },
      '/api/admin/ingredients': { post: { summary: 'Create studio ingredient (RBAC: ingredients.manage)' } },
      '/api/admin/model-assets': { get: { summary: 'Manage 3D GLB assets' }, post: { summary: 'Register 3D GLB asset' } },
      '/api/admin/upload': { post: { summary: 'Upload GLB or image asset into /public/uploads' } },
      '/api/admin/orders': { get: { summary: 'Manage orders (RBAC: orders.view)' } },
      '/api/admin/staff': { get: { summary: 'Manage staff & roles (RBAC: staff.manage)' } },
    },
  });
});
