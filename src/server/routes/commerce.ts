import crypto from 'node:crypto';
import { Router } from 'express';
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  allergens,
  cartItems,
  carts,
  communityPosts,
  contentReports,
  coupons,
  customCreations,
  customizationItems,
  deliveryZones,
  foodCustomizations,
  ingredientAllergens,
  ingredientGroups,
  ingredients,
  orderItems,
  orders,
  orderStatusHistory,
  payments,
  postComments,
  postLikes,
  postSaves,
  products,
  userFollows,
  users,
} from '../../db/schema.ts';
import {
  calculateBurgerPriceMinor,
  calculateOrderTotalsMinor,
  calculatePizzaPriceMinor,
  evaluateCoupon,
  normalizeBurgerConfig,
  normalizePizzaConfig,
  type StudioIngredientOption,
  validateBurgerConfig,
  validatePizzaConfig,
} from '../../lib/pricing.ts';
import { type AuthRequest, rateLimit, requireAuth } from '../../middleware/auth.ts';
import { createNotification } from '../audit.ts';

export const commerceRouter = Router();

async function buildIngredientMap(): Promise<{
  map: Map<string, StudioIngredientOption>;
  idBySlug: Map<string, number>;
  priceBySlug: Map<string, number>;
}> {
  const groups = await db.select().from(ingredientGroups);
  const groupSlugById = new Map(groups.map((g) => [g.id, g.slug]));
  const ings = await db.select().from(ingredients);
  const allergenRows = await db.select().from(allergens);
  const ingAllergens = await db.select().from(ingredientAllergens);
  const allergenNameById = new Map(allergenRows.map((a) => [a.id, a.nameEn]));
  const allergensByIngId = new Map<number, string[]>();
  for (const row of ingAllergens) {
    const nm = allergenNameById.get(row.allergenId);
    if (!nm) continue;
    const list = allergensByIngId.get(row.ingredientId) || [];
    list.push(nm);
    allergensByIngId.set(row.ingredientId, list);
  }

  const map = new Map<string, StudioIngredientOption>();
  const idBySlug = new Map<string, number>();
  const priceBySlug = new Map<string, number>();
  for (const ing of ings) {
    map.set(ing.slug, {
      slug: ing.slug,
      groupSlug: groupSlugById.get(ing.groupId) || 'toppings',
      extraPriceMinor: ing.extraPriceMinor,
      isAvailable: ing.isAvailable && ing.stockQty > 0,
      calories: ing.calories,
      allergens: allergensByIngId.get(ing.id) || [],
    });
    idBySlug.set(ing.slug, ing.id);
    priceBySlug.set(ing.slug, ing.extraPriceMinor);
  }
  return { map, idBySlug, priceBySlug };
}

async function getOrCreateCart(req: AuthRequest) {
  if (req.authUser) {
    const existing = await db.select().from(carts).where(eq(carts.userId, req.authUser.id));
    if (existing[0]) return existing[0];
    const [created] = await db.insert(carts).values({ userId: req.authUser.id }).returning();
    return created;
  }
  const guestToken = req.guestToken;
  if (!guestToken) return null;
  const existing = await db.select().from(carts).where(eq(carts.guestToken, guestToken));
  if (existing[0]) return existing[0];
  const [created] = await db.insert(carts).values({ guestToken }).returning();
  return created;
}

async function computeCartSnapshot(cartId: number, couponCode: string | null, deliveryFeeMinor = 0) {
  const items = await db.select().from(cartItems).where(eq(cartItems.cartId, cartId));
  const subtotalMinor = items.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);

  let discountMinor = 0;
  let validCouponCode: string | null = null;
  if (couponCode) {
    const [coupon] = await db.select().from(coupons).where(eq(coupons.code, couponCode.toUpperCase()));
    const evalRes = evaluateCoupon(subtotalMinor, coupon);
    if (evalRes.valid) {
      discountMinor = evalRes.discountMinor;
      validCouponCode = coupon.code;
    }
  }

  const totals = calculateOrderTotalsMinor({
    subtotalMinor,
    discountMinor,
    deliveryFeeMinor,
    taxRatePercent: 14,
  });

  return { items, couponCode: validCouponCode, ...totals };
}

// ==========================================
// CART ROUTES
// ==========================================

commerceRouter.get('/cart', async (req: AuthRequest, res) => {
  try {
    const cart = await getOrCreateCart(req);
    if (!cart) {
      return res.json({
        items: [],
        couponCode: null,
        subtotalMinor: 0,
        discountMinor: 0,
        taxMinor: 0,
        deliveryFeeMinor: 0,
        totalMinor: 0,
      });
    }
    const zoneId = req.query.zoneId ? Number(req.query.zoneId) : null;
    const fulfillment = req.query.fulfillment === 'pickup' ? 'pickup' : 'delivery';
    let deliveryFeeMinor = 0;
    if (fulfillment === 'delivery') {
      if (zoneId) {
        const [zRow] = await db.select().from(deliveryZones).where(eq(deliveryZones.id, zoneId));
        deliveryFeeMinor = zRow?.feeMinor ?? 3000;
      } else {
        deliveryFeeMinor = 3000;
      }
    }
    const snapshot = await computeCartSnapshot(cart.id, cart.couponCode, deliveryFeeMinor);
    res.json(snapshot);
  } catch (error) {
    console.error('GET /cart failed:', error);
    res.status(500).json({ error: 'Failed to load cart' });
  }
});

const addCartItemSchema = z.discriminatedUnion('itemType', [
  z.object({
    itemType: z.literal('product'),
    productId: z.number().int().positive(),
    selectedSize: z.string().optional(),
    quantity: z.number().int().min(1).max(25).default(1),
  }),
  z.object({
    itemType: z.literal('custom_burger'),
    name: z.string().trim().min(1).max(80),
    config: z.any(),
    quantity: z.number().int().min(1).max(25).default(1),
    creationId: z.number().int().positive().optional(),
  }),
  z.object({
    itemType: z.literal('custom_pizza'),
    name: z.string().trim().min(1).max(80),
    config: z.any(),
    quantity: z.number().int().min(1).max(25).default(1),
    creationId: z.number().int().positive().optional(),
  }),
]);

commerceRouter.post('/cart/items', async (req: AuthRequest, res) => {
  const parsed = addCartItemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid cart item payload' });
  }

  try {
    const cart = await getOrCreateCart(req);
    if (!cart) return res.status(400).json({ error: 'Missing guest token or session' });

    const data = parsed.data;
    if (data.itemType === 'product') {
      const [product] = await db.select().from(products).where(eq(products.id, data.productId));
      if (!product || !product.isAvailable) {
        return res.status(400).json({ error: 'Product is unavailable' });
      }
      const basePrice = product.salePriceMinor ?? product.priceMinor;
      const sizeMatch = product.sizes.find((s) => s.id === data.selectedSize);
      const unitPriceMinor = Math.max(100, basePrice + (sizeMatch?.deltaMinor ?? 0));

      const existing = await db
        .select()
        .from(cartItems)
        .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, product.id)));
      const matchingLine = existing.find((l) => (l.selectedSize || null) === (sizeMatch?.id || null));

      if (matchingLine) {
        await db
          .update(cartItems)
          .set({ quantity: Math.min(25, matchingLine.quantity + data.quantity), unitPriceMinor })
          .where(eq(cartItems.id, matchingLine.id));
      } else {
        await db.insert(cartItems).values({
          cartId: cart.id,
          itemType: 'product',
          productId: product.id,
          titleSnapshotEn: product.nameEn,
          titleSnapshotAr: product.nameAr,
          unitPriceMinor,
          quantity: data.quantity,
          selectedSize: sizeMatch?.id ?? null,
          imageUrl: product.imageUrl,
        });
      }
    } else if (data.itemType === 'custom_burger') {
      const cfg = normalizeBurgerConfig(data.config);
      const validation = validateBurgerConfig(cfg);
      if (!validation.valid) return res.status(400).json({ error: validation.error });
      const { map: ingMap } = await buildIngredientMap();
      const priced = calculateBurgerPriceMinor(cfg, ingMap);
      if (priced.unavailableSlugs.length > 0) {
        return res.status(400).json({ error: `Unavailable ingredients: ${priced.unavailableSlugs.join(', ')}` });
      }
      await db.insert(cartItems).values({
        cartId: cart.id,
        itemType: 'custom_burger',
        creationId: data.creationId ?? null,
        titleSnapshotEn: `Custom Burger: ${data.name}`,
        titleSnapshotAr: `برجر مخصص: ${data.name}`,
        unitPriceMinor: priced.totalMinor,
        quantity: data.quantity,
        customConfig: cfg as unknown as Record<string, unknown>,
        imageUrl: '/src/assets/images/product_wagyu_truffle_burger_1796764855804.jpg',
      });
    } else {
      const cfg = normalizePizzaConfig(data.config);
      const validation = validatePizzaConfig(cfg);
      if (!validation.valid) return res.status(400).json({ error: validation.error });
      const { map: ingMap } = await buildIngredientMap();
      const priced = calculatePizzaPriceMinor(cfg, ingMap);
      if (priced.unavailableSlugs.length > 0) {
        return res.status(400).json({ error: `Unavailable ingredients: ${priced.unavailableSlugs.join(', ')}` });
      }
      await db.insert(cartItems).values({
        cartId: cart.id,
        itemType: 'custom_pizza',
        creationId: data.creationId ?? null,
        titleSnapshotEn: `Custom Pizza: ${data.name}`,
        titleSnapshotAr: `بيتزا مخصصة: ${data.name}`,
        unitPriceMinor: priced.totalMinor,
        quantity: data.quantity,
        customConfig: cfg as unknown as Record<string, unknown>,
        imageUrl: '/src/assets/images/product_artisan_pizza_1796732724126.jpg',
      });
    }

    const snapshot = await computeCartSnapshot(cart.id, cart.couponCode, 3000);
    res.status(201).json(snapshot);
  } catch (error) {
    console.error('POST /cart/items failed:', error);
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

commerceRouter.patch('/cart/items/:id', async (req: AuthRequest, res) => {
  const itemId = Number(req.params.id);
  const qty = Number(req.body?.quantity);
  if (!Number.isInteger(itemId) || !Number.isInteger(qty) || qty < 0 || qty > 25) {
    return res.status(400).json({ error: 'Invalid item or quantity' });
  }
  try {
    const cart = await getOrCreateCart(req);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });

    if (qty === 0) {
      await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
    } else {
      await db
        .update(cartItems)
        .set({ quantity: qty })
        .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
    }
    const snapshot = await computeCartSnapshot(cart.id, cart.couponCode, 3000);
    res.json(snapshot);
  } catch (error) {
    console.error('PATCH /cart/items failed:', error);
    res.status(500).json({ error: 'Failed to update cart item' });
  }
});

commerceRouter.delete('/cart/items/:id', async (req: AuthRequest, res) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId)) return res.status(400).json({ error: 'Invalid item ID' });
  try {
    const cart = await getOrCreateCart(req);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
    await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
    const snapshot = await computeCartSnapshot(cart.id, cart.couponCode, 3000);
    res.json(snapshot);
  } catch (error) {
    console.error('DELETE /cart/items failed:', error);
    res.status(500).json({ error: 'Failed to remove cart item' });
  }
});

commerceRouter.post('/cart/coupon', async (req: AuthRequest, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : null;
  try {
    const cart = await getOrCreateCart(req);
    if (!cart) return res.status(400).json({ error: 'Cart unavailable' });

    if (!code) {
      await db.update(carts).set({ couponCode: null, updatedAt: new Date() }).where(eq(carts.id, cart.id));
      const snapshot = await computeCartSnapshot(cart.id, null, 3000);
      return res.json(snapshot);
    }

    const items = await db.select().from(cartItems).where(eq(cartItems.cartId, cart.id));
    const subtotalMinor = items.reduce((s, i) => s + i.unitPriceMinor * i.quantity, 0);
    const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code));
    const evalRes = evaluateCoupon(subtotalMinor, coupon);
    if (!evalRes.valid) {
      return res.status(400).json({ error: evalRes.reason });
    }

    await db.update(carts).set({ couponCode: coupon.code, updatedAt: new Date() }).where(eq(carts.id, cart.id));
    const snapshot = await computeCartSnapshot(cart.id, coupon.code, 3000);
    res.json(snapshot);
  } catch (error) {
    console.error('POST /cart/coupon failed:', error);
    res.status(500).json({ error: 'Failed to apply coupon' });
  }
});

// Merge guest cart safely upon sign-in
commerceRouter.post('/cart/merge', requireAuth, async (req: AuthRequest, res) => {
  const guestToken = req.guestToken;
  if (!guestToken) return res.json({ merged: false });

  try {
    const [guestCart] = await db.select().from(carts).where(eq(carts.guestToken, guestToken));
    if (!guestCart) return res.json({ merged: false });

    const userCart = await getOrCreateCart(req);
    if (!userCart || userCart.id === guestCart.id) return res.json({ merged: false });

    const guestLines = await db.select().from(cartItems).where(eq(cartItems.cartId, guestCart.id));
    for (const line of guestLines) {
      await db.insert(cartItems).values({
        cartId: userCart.id,
        itemType: line.itemType,
        productId: line.productId,
        creationId: line.creationId,
        titleSnapshotEn: line.titleSnapshotEn,
        titleSnapshotAr: line.titleSnapshotAr,
        unitPriceMinor: line.unitPriceMinor,
        quantity: line.quantity,
        selectedSize: line.selectedSize,
        customConfig: line.customConfig,
        imageUrl: line.imageUrl,
      });
    }
    await db.delete(carts).where(eq(carts.id, guestCart.id));
    const snapshot = await computeCartSnapshot(userCart.id, userCart.couponCode, 3000);
    res.json({ merged: true, ...snapshot });
  } catch (error) {
    console.error('POST /cart/merge failed:', error);
    res.status(500).json({ error: 'Failed to merge guest cart' });
  }
});

// ==========================================
// CUSTOM CREATIONS
// ==========================================

commerceRouter.get('/custom-creations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(customCreations)
      .where(eq(customCreations.userId, req.authUser!.id))
      .orderBy(desc(customCreations.createdAt));
    res.json({ creations: rows });
  } catch (error) {
    console.error('GET /custom-creations failed:', error);
    res.status(500).json({ error: 'Failed to load custom creations' });
  }
});

commerceRouter.post('/custom-creations', async (req: AuthRequest, res) => {
  const schema = z.object({
    studioType: z.enum(['burger', 'pizza']),
    name: z.string().trim().min(2).max(80),
    config: z.any(),
    previewColor: z.string().max(20).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please provide a valid creation name and recipe' });

  try {
    const { map: ingMap, idBySlug, priceBySlug } = await buildIngredientMap();
    let computedPriceMinor = 0;
    let totalCalories = 0;
    let allergenList: string[] = [];
    let normalizedConfig: Record<string, unknown> = {};
    let sizeSlug = 'regular';
    const itemEntries: Array<{ slug: string; zone: string; qty: number }> = [];

    if (parsed.data.studioType === 'burger') {
      const cfg = normalizeBurgerConfig(parsed.data.config);
      const v = validateBurgerConfig(cfg);
      if (!v.valid) return res.status(400).json({ error: v.error });
      const resPrice = calculateBurgerPriceMinor(cfg, ingMap);
      computedPriceMinor = resPrice.totalMinor;
      totalCalories = resPrice.calories;
      allergenList = resPrice.allergens;
      normalizedConfig = cfg as unknown as Record<string, unknown>;
      sizeSlug = cfg.size;
      itemEntries.push({ slug: cfg.bunSlug, zone: 'whole', qty: 1 });
      cfg.patties.forEach((p) => itemEntries.push({ slug: p.slug, zone: 'whole', qty: 1 }));
      cfg.cheeses.forEach((c) => itemEntries.push({ slug: c, zone: 'whole', qty: 1 }));
      cfg.toppings.forEach((t) => itemEntries.push({ slug: t.slug, zone: 'whole', qty: t.qty }));
      (cfg.extras ?? []).forEach((e) => itemEntries.push({ slug: e.slug, zone: 'whole', qty: e.qty }));
      cfg.sauces.forEach((s) => itemEntries.push({ slug: s, zone: 'whole', qty: 1 }));
    } else {
      const cfg = normalizePizzaConfig(parsed.data.config);
      const v = validatePizzaConfig(cfg);
      if (!v.valid) return res.status(400).json({ error: v.error });
      const resPrice = calculatePizzaPriceMinor(cfg, ingMap);
      computedPriceMinor = resPrice.totalMinor;
      totalCalories = resPrice.calories;
      allergenList = resPrice.allergens;
      normalizedConfig = cfg as unknown as Record<string, unknown>;
      sizeSlug = cfg.size;
      itemEntries.push({ slug: cfg.crustSlug, zone: 'whole', qty: 1 });
      if (cfg.crustFinishSlug) itemEntries.push({ slug: cfg.crustFinishSlug, zone: 'whole', qty: 1 });
      itemEntries.push({ slug: cfg.sauceSlug, zone: 'whole', qty: 1 });
      itemEntries.push({ slug: cfg.cheeseSlug, zone: 'whole', qty: 1 });
      if (cfg.distributionMode === 'quarter' && cfg.quarters) {
        (['q1', 'q2', 'q3', 'q4'] as const).forEach((qk) => {
          cfg.quarters?.[qk]?.forEach((t) => itemEntries.push({ slug: t.slug, zone: qk, qty: t.intensity === 'extra' ? 2 : 1 }));
        });
      } else if (cfg.halfAndHalf) {
        cfg.leftToppings.forEach((t) => itemEntries.push({ slug: t.slug, zone: 'left', qty: t.intensity === 'extra' ? 2 : 1 }));
        cfg.rightToppings.forEach((t) => itemEntries.push({ slug: t.slug, zone: 'right', qty: t.intensity === 'extra' ? 2 : 1 }));
      } else {
        cfg.leftToppings.forEach((t) => itemEntries.push({ slug: t.slug, zone: 'whole', qty: t.intensity === 'extra' ? 2 : 1 }));
      }
      (cfg.seasonings ?? []).forEach((s) => itemEntries.push({ slug: s, zone: 'whole', qty: 1 }));
    }

    const [created] = await db
      .insert(customCreations)
      .values({
        userId: req.authUser?.id ?? null,
        studioType: parsed.data.studioType,
        name: parsed.data.name,
        configJson: normalizedConfig,
        computedPriceMinor,
        previewColor: parsed.data.previewColor || '#F15A3B',
        isSaved: true,
      })
      .returning();

    const [fc] = await db
      .insert(foodCustomizations)
      .values({
        userId: req.authUser?.id ?? null,
        studioType: parsed.data.studioType,
        title: parsed.data.name,
        sizeSlug,
        baseConfigJson: normalizedConfig,
        totalPriceMinor: computedPriceMinor,
        totalCalories,
        allergensJson: allergenList,
      })
      .returning();

    if (fc && itemEntries.length) {
      const validItemRows = itemEntries
        .map((e) => {
          const ingId = idBySlug.get(e.slug);
          if (!ingId) return null;
          return {
            customizationId: fc.id,
            ingredientId: ingId,
            zone: e.zone,
            quantity: e.qty,
            unitPriceMinor: priceBySlug.get(e.slug) ?? 0,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      if (validItemRows.length) {
        await db.insert(customizationItems).values(validItemRows);
      }
    }

    res.status(201).json({ creation: created, allergens: allergenList, calories: totalCalories });
  } catch (error) {
    console.error('POST /custom-creations failed:', error);
    res.status(500).json({ error: 'Failed to save creation' });
  }
});

// ==========================================
// COMMUNITY PLATFORM
// ==========================================

commerceRouter.get('/community', async (req: AuthRequest, res) => {
  try {
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'trending';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const studioType = typeof req.query.studioType === 'string' ? req.query.studioType : 'all';

    const conditions = [eq(communityPosts.status, 'published')];
    if (filter === 'featured') conditions.push(eq(communityPosts.isFeatured, true));
    if (studioType === 'burger' || studioType === 'pizza') {
      conditions.push(eq(communityPosts.studioType, studioType));
    }
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(or(ilike(communityPosts.title, pattern), ilike(communityPosts.description, pattern))!);
    }

    const orderBy =
      filter === 'newest'
        ? desc(communityPosts.createdAt)
        : filter === 'featured'
          ? desc(communityPosts.isFeatured)
          : desc(communityPosts.likesCount);

    const posts = await db
      .select({
        id: communityPosts.id,
        creationId: communityPosts.creationId,
        userId: communityPosts.userId,
        title: communityPosts.title,
        description: communityPosts.description,
        studioType: communityPosts.studioType,
        configSnapshot: communityPosts.configSnapshot,
        priceMinorSnapshot: communityPosts.priceMinorSnapshot,
        isFeatured: communityPosts.isFeatured,
        likesCount: communityPosts.likesCount,
        commentsCount: communityPosts.commentsCount,
        remixesCount: communityPosts.remixesCount,
        createdAt: communityPosts.createdAt,
        authorName: users.name,
        authorAvatar: users.avatarUrl,
      })
      .from(communityPosts)
      .innerJoin(users, eq(communityPosts.userId, users.id))
      .where(and(...conditions))
      .orderBy(orderBy, desc(communityPosts.createdAt));

    const postIds = posts.map((p) => p.id);
    const commentsByPost = new Map<number, Array<{ id: number; body: string; authorName: string; createdAt: Date }>>();
    const likedSet = new Set<number>();
    const savedSet = new Set<number>();
    const followedSet = new Set<number>();

    if (postIds.length > 0) {
      const commentRows = await db
        .select({
          id: postComments.id,
          postId: postComments.postId,
          body: postComments.body,
          createdAt: postComments.createdAt,
          authorName: users.name,
        })
        .from(postComments)
        .innerJoin(users, eq(postComments.userId, users.id))
        .where(and(inArray(postComments.postId, postIds), eq(postComments.status, 'visible')))
        .orderBy(desc(postComments.createdAt));

      for (const c of commentRows) {
        const list = commentsByPost.get(c.postId) || [];
        list.push({ id: c.id, body: c.body, authorName: c.authorName, createdAt: c.createdAt });
        commentsByPost.set(c.postId, list);
      }

      if (req.authUser) {
        const likes = await db
          .select()
          .from(postLikes)
          .where(and(eq(postLikes.userId, req.authUser.id), inArray(postLikes.postId, postIds)));
        likes.forEach((l) => likedSet.add(l.postId));

        const saves = await db
          .select()
          .from(postSaves)
          .where(and(eq(postSaves.userId, req.authUser.id), inArray(postSaves.postId, postIds)));
        saves.forEach((s) => savedSet.add(s.postId));

        const follows = await db
          .select()
          .from(userFollows)
          .where(eq(userFollows.followerId, req.authUser.id));
        follows.forEach((f) => followedSet.add(f.followingId));
      }
    }

    res.json({
      posts: posts.map((p) => ({
        ...p,
        comments: commentsByPost.get(p.id) || [],
        likedByMe: likedSet.has(p.id),
        savedByMe: savedSet.has(p.id),
        followingAuthor: followedSet.has(p.userId),
      })),
    });
  } catch (error) {
    console.error('GET /community failed:', error);
    res.status(500).json({ error: 'Failed to load community feed' });
  }
});

commerceRouter.post('/community', requireAuth, rateLimit('community-post', 10, 60_000), async (req: AuthRequest, res) => {
  const schema = z.object({
    studioType: z.enum(['burger', 'pizza']),
    title: z.string().trim().min(2).max(80),
    description: z.string().trim().max(300).optional(),
    config: z.any(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid creation post payload' });

  try {
    const { map: ingMap } = await buildIngredientMap();
    let priceMinorSnapshot = 0;
    if (parsed.data.studioType === 'burger') {
      const cfg = normalizeBurgerConfig(parsed.data.config);
      const v = validateBurgerConfig(cfg);
      if (!v.valid) return res.status(400).json({ error: v.error });
      priceMinorSnapshot = calculateBurgerPriceMinor(cfg, ingMap).totalMinor;
    } else {
      const cfg = normalizePizzaConfig(parsed.data.config);
      const v = validatePizzaConfig(cfg);
      if (!v.valid) return res.status(400).json({ error: v.error });
      priceMinorSnapshot = calculatePizzaPriceMinor(cfg, ingMap).totalMinor;
    }

    const [creation] = await db
      .insert(customCreations)
      .values({
        userId: req.authUser!.id,
        studioType: parsed.data.studioType,
        name: parsed.data.title,
        configJson: parsed.data.config,
        computedPriceMinor: priceMinorSnapshot,
        isSaved: true,
      })
      .returning();

    const [post] = await db
      .insert(communityPosts)
      .values({
        creationId: creation.id,
        userId: req.authUser!.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        studioType: parsed.data.studioType,
        configSnapshot: parsed.data.config,
        priceMinorSnapshot,
        status: 'published',
      })
      .returning();

    res.status(201).json({ post, creation });
  } catch (error) {
    console.error('POST /community failed:', error);
    res.status(500).json({ error: 'Failed to publish to community' });
  }
});

commerceRouter.post('/community/:id/like', requireAuth, async (req: AuthRequest, res) => {
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId)) return res.status(400).json({ error: 'Invalid post ID' });
  try {
    const existing = await db
      .select()
      .from(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, req.authUser!.id)));
    if (existing[0]) {
      await db.delete(postLikes).where(eq(postLikes.id, existing[0].id));
      await db.update(communityPosts).set({ likesCount: sql`GREATEST(0, ${communityPosts.likesCount} - 1)` }).where(eq(communityPosts.id, postId));
      return res.json({ liked: false });
    }
    await db.insert(postLikes).values({ postId, userId: req.authUser!.id });
    await db.update(communityPosts).set({ likesCount: sql`${communityPosts.likesCount} + 1` }).where(eq(communityPosts.id, postId));
    res.json({ liked: true });
  } catch (error) {
    console.error('Like post failed:', error);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

commerceRouter.post('/community/:id/save', requireAuth, async (req: AuthRequest, res) => {
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId)) return res.status(400).json({ error: 'Invalid post ID' });
  try {
    const existing = await db
      .select()
      .from(postSaves)
      .where(and(eq(postSaves.postId, postId), eq(postSaves.userId, req.authUser!.id)));
    if (existing[0]) {
      await db.delete(postSaves).where(eq(postSaves.id, existing[0].id));
      return res.json({ saved: false });
    }
    await db.insert(postSaves).values({ postId, userId: req.authUser!.id });
    res.json({ saved: true });
  } catch (error) {
    console.error('Save post failed:', error);
    res.status(500).json({ error: 'Failed to save creation' });
  }
});

commerceRouter.post('/community/:id/remix', async (req, res) => {
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId)) return res.status(400).json({ error: 'Invalid post ID' });
  try {
    await db
      .update(communityPosts)
      .set({ remixesCount: sql`${communityPosts.remixesCount} + 1` })
      .where(eq(communityPosts.id, postId));
    res.json({ ok: true });
  } catch (error) {
    console.error('Remix increment failed:', error);
    res.status(500).json({ error: 'Failed to track remix' });
  }
});

commerceRouter.post('/community/:id/comments', requireAuth, rateLimit('comments', 20, 60_000), async (req: AuthRequest, res) => {
  const postId = Number(req.params.id);
  const parsed = z.object({ body: z.string().trim().min(1).max(400) }).safeParse(req.body);
  if (!Number.isInteger(postId) || !parsed.success) {
    return res.status(400).json({ error: 'Invalid comment' });
  }
  try {
    const [comment] = await db
      .insert(postComments)
      .values({ postId, userId: req.authUser!.id, body: parsed.data.body })
      .returning();
    await db
      .update(communityPosts)
      .set({ commentsCount: sql`${communityPosts.commentsCount} + 1` })
      .where(eq(communityPosts.id, postId));
    res.status(201).json({
      comment: { id: comment.id, body: comment.body, authorName: req.authUser!.name, createdAt: comment.createdAt },
    });
  } catch (error) {
    console.error('Post comment failed:', error);
    res.status(500).json({ error: 'Failed to post comment' });
  }
});

commerceRouter.post('/community/:id/report', async (req: AuthRequest, res) => {
  const postId = Number(req.params.id);
  const parsed = z.object({ reason: z.string().trim().min(3).max(300) }).safeParse(req.body);
  if (!Number.isInteger(postId) || !parsed.success) return res.status(400).json({ error: 'Invalid report' });
  try {
    await db.insert(contentReports).values({
      reporterId: req.authUser?.id ?? null,
      targetType: 'post',
      targetId: postId,
      reason: parsed.data.reason,
    });
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Report post failed:', error);
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

commerceRouter.post('/community/follow/:userId', requireAuth, async (req: AuthRequest, res) => {
  const targetUserId = Number(req.params.userId);
  if (!Number.isInteger(targetUserId) || targetUserId === req.authUser!.id) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }
  try {
    const existing = await db
      .select()
      .from(userFollows)
      .where(and(eq(userFollows.followerId, req.authUser!.id), eq(userFollows.followingId, targetUserId)));
    if (existing[0]) {
      await db.delete(userFollows).where(eq(userFollows.id, existing[0].id));
      return res.json({ following: false });
    }
    await db.insert(userFollows).values({ followerId: req.authUser!.id, followingId: targetUserId });
    res.json({ following: true });
  } catch (error) {
    console.error('Toggle follow failed:', error);
    res.status(500).json({ error: 'Failed to update follow' });
  }
});

// ==========================================
// CHECKOUT, ORDERS & PAYMOB WEBHOOK
// ==========================================

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(6).max(30),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  fulfillmentType: z.enum(['delivery', 'pickup']),
  deliveryZoneId: z.number().int().positive().optional(),
  addressText: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(['cod', 'paymob']),
  idempotencyKey: z.string().trim().min(8).max(80).optional(),
});

commerceRouter.post('/orders', rateLimit('checkout', 10, 60_000), async (req: AuthRequest, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please complete all required checkout fields', details: parsed.error.flatten() });
  }

  const data = parsed.data;
  if (data.fulfillmentType === 'delivery' && (!data.addressText || data.addressText.length < 5)) {
    return res.status(400).json({ error: 'Delivery address is required for delivery orders' });
  }

  // Never simulate online payment success when merchant credentials are absent
  if (data.paymentMethod === 'paymob' && (!process.env.PAYMOB_API_KEY || !process.env.PAYMOB_INTEGRATION_ID)) {
    return res.status(400).json({
      error: 'Paymob online payment gateway is not configured with merchant credentials. Please choose Cash on Delivery.',
    });
  }

  try {
    // Prevent duplicate submissions via idempotencyKey
    if (data.idempotencyKey) {
      const existingOrder = await db
        .select()
        .from(orders)
        .where(eq(orders.idempotencyKey, data.idempotencyKey));
      if (existingOrder[0]) {
        const items = await db.select().from(orderItems).where(eq(orderItems.orderId, existingOrder[0].id));
        return res.status(200).json({ order: existingOrder[0], items, deduplicated: true });
      }
    }

    const cart = await getOrCreateCart(req);
    if (!cart) return res.status(400).json({ error: 'Cart is empty' });

    const lines = await db.select().from(cartItems).where(eq(cartItems.cartId, cart.id));
    if (lines.length === 0) return res.status(400).json({ error: 'Your cart is empty' });

    // Recalculate every unit price on the server from DB (never trust client totals)
    const { map: ingMap } = await buildIngredientMap();
    const verifiedLines: Array<{
      itemType: string;
      productId: number | null;
      titleSnapshotEn: string;
      titleSnapshotAr: string;
      unitPriceMinor: number;
      quantity: number;
      lineTotalMinor: number;
      selectedSize: string | null;
      customConfig: Record<string, unknown> | null;
    }> = [];

    for (const line of lines) {
      let unitPriceMinor = line.unitPriceMinor;
      let titleEn = line.titleSnapshotEn;
      let titleAr = line.titleSnapshotAr;
      if (line.itemType === 'product' && line.productId) {
        const [prod] = await db.select().from(products).where(eq(products.id, line.productId));
        if (!prod || !prod.isAvailable) {
          return res.status(400).json({ error: `Product ${line.titleSnapshotEn} is no longer available` });
        }
        const base = prod.salePriceMinor ?? prod.priceMinor;
        const sizeDelta = prod.sizes.find((s) => s.id === line.selectedSize)?.deltaMinor ?? 0;
        unitPriceMinor = Math.max(100, base + sizeDelta);
        titleEn = prod.nameEn;
        titleAr = prod.nameAr;
      } else if (line.itemType === 'custom_burger' && line.customConfig) {
        const cfg = normalizeBurgerConfig(line.customConfig);
        const priced = calculateBurgerPriceMinor(cfg, ingMap);
        unitPriceMinor = priced.totalMinor;
      } else if (line.itemType === 'custom_pizza' && line.customConfig) {
        const cfg = normalizePizzaConfig(line.customConfig);
        const priced = calculatePizzaPriceMinor(cfg, ingMap);
        unitPriceMinor = priced.totalMinor;
      }

      verifiedLines.push({
        itemType: line.itemType,
        productId: line.productId,
        titleSnapshotEn: titleEn,
        titleSnapshotAr: titleAr,
        unitPriceMinor,
        quantity: line.quantity,
        lineTotalMinor: unitPriceMinor * line.quantity,
        selectedSize: line.selectedSize,
        customConfig: line.customConfig,
      });
    }

    const subtotalMinor = verifiedLines.reduce((sum, l) => sum + l.lineTotalMinor, 0);

    let deliveryFeeMinor = 0;
    if (data.fulfillmentType === 'delivery') {
      if (data.deliveryZoneId) {
        const [zone] = await db.select().from(deliveryZones).where(eq(deliveryZones.id, data.deliveryZoneId));
        if (!zone || !zone.isActive) return res.status(400).json({ error: 'Selected delivery zone is inactive' });
        if (subtotalMinor < zone.minOrderMinor) {
          return res.status(400).json({
            error: `Minimum order for ${zone.nameEn} is ${(zone.minOrderMinor / 100).toFixed(2)} EGP`,
          });
        }
        deliveryFeeMinor = zone.feeMinor;
      } else {
        deliveryFeeMinor = 3000;
      }
    }

    let discountMinor = 0;
    let appliedCouponId: number | null = null;
    let appliedCouponCode: string | null = null;
    if (cart.couponCode) {
      const [coupon] = await db.select().from(coupons).where(eq(coupons.code, cart.couponCode));
      const evalRes = evaluateCoupon(subtotalMinor, coupon);
      if (evalRes.valid) {
        discountMinor = evalRes.discountMinor;
        appliedCouponId = coupon.id;
        appliedCouponCode = coupon.code;
      }
    }

    const totals = calculateOrderTotalsMinor({
      subtotalMinor,
      discountMinor,
      deliveryFeeMinor,
      taxRatePercent: 14,
    });

    const orderNumber = `BC-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;

    const createdResult = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: req.authUser?.id ?? null,
          guestToken: req.guestToken ?? null,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail || req.authUser?.email || null,
          fulfillmentType: data.fulfillmentType,
          deliveryZoneId: data.deliveryZoneId ?? null,
          addressText: data.addressText ?? null,
          notes: data.notes ?? null,
          paymentMethod: data.paymentMethod,
          paymentStatus: 'pending',
          status: 'pending',
          subtotalMinor: totals.subtotalMinor,
          discountMinor: totals.discountMinor,
          taxMinor: totals.taxMinor,
          deliveryFeeMinor: totals.deliveryFeeMinor,
          totalMinor: totals.totalMinor,
          couponCode: appliedCouponCode,
          idempotencyKey: data.idempotencyKey ?? null,
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(verifiedLines.map((l) => ({ ...l, orderId: order.id })))
        .returning();

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: null,
        toStatus: 'pending',
        changedByUserId: req.authUser?.id ?? null,
        note: 'Order placed by customer',
      });

      await tx.insert(payments).values({
        orderId: order.id,
        provider: data.paymentMethod,
        amountMinor: totals.totalMinor,
        currency: 'EGP',
        status: 'pending',
      });

      if (appliedCouponId) {
        await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(eq(coupons.id, appliedCouponId));
      }

      // Clear cart
      await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
      await tx.update(carts).set({ couponCode: null, updatedAt: new Date() }).where(eq(carts.id, cart.id));

      return { order, items: insertedItems };
    });

    if (req.authUser) {
      await createNotification({
        userId: req.authUser.id,
        type: 'order_placed',
        titleEn: `Order ${orderNumber} Confirmed`,
        titleAr: `تم استلام طلبك ${orderNumber}`,
        bodyEn: `We received your order totaling ${(totals.totalMinor / 100).toFixed(2)} EGP.`,
        bodyAr: `تم استلام طلبك بإجمالي ${(totals.totalMinor / 100).toFixed(2)} ج.م.`,
        linkUrl: '/account',
      });
    }

    res.status(201).json(createdResult);
  } catch (error) {
    console.error('POST /orders failed:', error);
    res.status(500).json({ error: 'Failed to place order' });
  }
});

commerceRouter.get('/orders', async (req: AuthRequest, res) => {
  try {
    let orderRows: (typeof orders.$inferSelect)[] = [];
    if (req.authUser) {
      orderRows = await db
        .select()
        .from(orders)
        .where(eq(orders.userId, req.authUser.id))
        .orderBy(desc(orders.createdAt));
    } else if (req.guestToken) {
      orderRows = await db
        .select()
        .from(orders)
        .where(eq(orders.guestToken, req.guestToken))
        .orderBy(desc(orders.createdAt));
    } else {
      return res.json({ orders: [] });
    }

    const orderIds = orderRows.map((o) => o.id);
    const itemsByOrder = new Map<number, (typeof orderItems.$inferSelect)[]>();
    const historyByOrder = new Map<number, (typeof orderStatusHistory.$inferSelect)[]>();

    if (orderIds.length > 0) {
      const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds));
      for (const it of items) {
        const list = itemsByOrder.get(it.orderId) || [];
        list.push(it);
        itemsByOrder.set(it.orderId, list);
      }
      const hist = await db.select().from(orderStatusHistory).where(inArray(orderStatusHistory.orderId, orderIds));
      for (const h of hist) {
        const list = historyByOrder.get(h.orderId) || [];
        list.push(h);
        historyByOrder.set(h.orderId, list);
      }
    }

    res.json({
      orders: orderRows.map((o) => ({
        ...o,
        items: itemsByOrder.get(o.id) || [],
        history: historyByOrder.get(o.id) || [],
      })),
    });
  } catch (error) {
    console.error('GET /orders failed:', error);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

commerceRouter.post('/orders/:id/reorder', requireAuth, async (req: AuthRequest, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId)) return res.status(400).json({ error: 'Invalid order ID' });

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, req.authUser!.id)));
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const cart = await getOrCreateCart(req);
    if (!cart) return res.status(400).json({ error: 'Cart unavailable' });

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    for (const item of items) {
      await db.insert(cartItems).values({
        cartId: cart.id,
        itemType: item.itemType,
        productId: item.productId,
        titleSnapshotEn: item.titleSnapshotEn,
        titleSnapshotAr: item.titleSnapshotAr,
        unitPriceMinor: item.unitPriceMinor,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        customConfig: item.customConfig,
      });
    }
    const snapshot = await computeCartSnapshot(cart.id, cart.couponCode, 3000);
    res.json(snapshot);
  } catch (error) {
    console.error('Reorder failed:', error);
    res.status(500).json({ error: 'Failed to reorder items' });
  }
});

// Paymob webhook verification (verifies HMAC-SHA512 on server; never trusts unsigned requests)
commerceRouter.post('/payments/paymob/webhook', async (req, res) => {
  const hmacSecret = process.env.PAYMOB_HMAC_SECRET;
  if (!hmacSecret) {
    return res.status(503).json({ error: 'Paymob webhook secret not configured' });
  }

  const receivedHmac = String(req.query.hmac || req.headers['x-paymob-hmac'] || '');
  const obj = req.body?.obj;
  if (!obj || !receivedHmac) {
    return res.status(400).json({ error: 'Missing webhook payload or HMAC' });
  }

  const concatKeys = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    obj.order?.id,
    obj.owner,
    obj.pending,
    obj.source_data?.pan,
    obj.source_data?.sub_type,
    obj.source_data?.type,
    obj.success,
  ]
    .map((v) => String(v ?? ''))
    .join('');

  const computedHmac = crypto.createHmac('sha512', hmacSecret).update(concatKeys).digest('hex');
  const a = Buffer.from(receivedHmac);
  const b = Buffer.from(computedHmac);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Invalid Paymob HMAC signature' });
  }

  try {
    const merchantOrderId = String(obj.order?.merchant_order_id || '');
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, merchantOrderId));
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const paid = Boolean(obj.success) && !obj.error_occured;
    await db
      .update(orders)
      .set({
        paymentStatus: paid ? 'paid' : 'failed',
        status: paid && order.status === 'pending' ? 'confirmed' : order.status,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await db.insert(payments).values({
      orderId: order.id,
      provider: 'paymob',
      providerOrderId: String(obj.order?.id || ''),
      providerTransactionId: String(obj.id || ''),
      amountMinor: Number(obj.amount_cents || order.totalMinor),
      currency: String(obj.currency || 'EGP'),
      status: paid ? 'paid' : 'failed',
      rawPayload: { verified: true, transactionId: obj.id },
    });

    res.json({ ok: true });
  } catch (error) {
    console.error('Paymob webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});
