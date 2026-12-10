import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  allergens,
  categories,
  cmsSections,
  communityPosts,
  coupons,
  customCreations,
  deliveryZones,
  foodModelAssets,
  ingredientAllergens,
  ingredientGroups,
  ingredients,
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
} from './schema.ts';
import {
  ALLERGEN_DEFS,
  CATEGORY_DEFS,
  IMG,
  INGREDIENT_DEFS,
  INGREDIENT_GROUP_DEFS,
  PRODUCT_DEFS,
} from './seedCatalogData.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    console.error('Database seed failed:', err);
    throw err;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Permissions (idempotent upsert)
  const permDefs = [
    { key: '*', module: 'system', descriptionEn: 'Full Super Admin Access', descriptionAr: 'صلاحيات المدير الخارق الكاملة' },
    { key: 'dashboard.view', module: 'dashboard', descriptionEn: 'View Dashboard Overview', descriptionAr: 'عرض لوحة المعلومات' },
    { key: 'products.manage', module: 'catalog', descriptionEn: 'Create & Edit Products', descriptionAr: 'إدارة المنتجات' },
    { key: 'categories.manage', module: 'catalog', descriptionEn: 'Manage Categories', descriptionAr: 'إدارة الأقسام' },
    { key: 'ingredients.manage', module: 'studios', descriptionEn: 'Manage Studio Ingredients', descriptionAr: 'إدارة مكونات الاستوديو' },
    { key: 'orders.view', module: 'orders', descriptionEn: 'View Orders', descriptionAr: 'عرض الطلبات' },
    { key: 'orders.update_status', module: 'orders', descriptionEn: 'Update Order Preparation Status', descriptionAr: 'تحديث حالة الطلب' },
    { key: 'orders.refund', module: 'orders', descriptionEn: 'Issue Refunds & Financial Edits', descriptionAr: 'إدارة المبالغ المستردة' },
    { key: 'customers.view', module: 'customers', descriptionEn: 'View Customer Profiles', descriptionAr: 'عرض بيانات العملاء' },
    { key: 'customers.manage', module: 'customers', descriptionEn: 'Manage Customer Accounts', descriptionAr: 'إدارة حسابات العملاء' },
    { key: 'promotions.manage', module: 'marketing', descriptionEn: 'Manage Coupons & Offers', descriptionAr: 'إدارة الكوبونات والعروض' },
    { key: 'inventory.manage', module: 'inventory', descriptionEn: 'Adjust Stock & Inventory', descriptionAr: 'إدارة المخزون' },
    { key: 'community.moderate', module: 'community', descriptionEn: 'Moderate Community Posts', descriptionAr: 'إدارة منشورات المجتمع' },
    { key: 'reviews.moderate', module: 'reviews', descriptionEn: 'Respond & Moderate Reviews', descriptionAr: 'إدارة التقييمات' },
    { key: 'cms.manage', module: 'cms', descriptionEn: 'Edit Website Content', descriptionAr: 'إدارة محتوى الموقع' },
    { key: 'delivery.manage', module: 'delivery', descriptionEn: 'Configure Delivery Zones', descriptionAr: 'إدارة مناطق التوصيل' },
    { key: 'staff.manage', module: 'staff', descriptionEn: 'Manage Staff & Roles', descriptionAr: 'إدارة الموظفين والصلاحيات' },
    { key: 'audit.view', module: 'audit', descriptionEn: 'View Audit Logs', descriptionAr: 'عرض سجل التدقيق' },
    { key: 'reports.export', module: 'reports', descriptionEn: 'Export Financial & Sales Reports', descriptionAr: 'تصدير التقارير' },
    { key: 'settings.manage', module: 'settings', descriptionEn: 'Manage System Settings', descriptionAr: 'إدارة إعدادات النظام' },
  ];

  for (const p of permDefs) {
    await db
      .insert(permissions)
      .values(p)
      .onConflictDoNothing({ target: permissions.key });
  }
  const allPerms = await db.select().from(permissions);
  const permIdByKey = new Map(allPerms.map((p) => [p.key, p.id]));

  // 2. Roles (idempotent)
  const roleDefs = [
    { slug: 'super_admin', nameEn: 'Super Admin', nameAr: 'المدير العام الخارق', descriptionEn: 'Unrestricted access to all BiteCraft modules', perms: ['*'] },
    { slug: 'admin', nameEn: 'Admin', nameAr: 'مدير النظام', descriptionEn: 'Operations and catalog administrator', perms: ['dashboard.view', 'products.manage', 'categories.manage', 'ingredients.manage', 'orders.view', 'orders.update_status', 'customers.view', 'promotions.manage', 'inventory.manage', 'community.moderate', 'reviews.moderate', 'cms.manage', 'delivery.manage', 'reports.export'] },
    { slug: 'manager', nameEn: 'Manager', nameAr: 'مدير الفرع', descriptionEn: 'Daily operations manager', perms: ['dashboard.view', 'products.manage', 'orders.view', 'orders.update_status', 'customers.view', 'inventory.manage', 'reviews.moderate', 'reports.export'] },
    { slug: 'order_manager', nameEn: 'Order Manager', nameAr: 'مدير الطلبات', descriptionEn: 'Handles order dispatch and fulfillment', perms: ['dashboard.view', 'orders.view', 'orders.update_status', 'delivery.manage'] },
    { slug: 'kitchen_staff', nameEn: 'Kitchen Staff', nameAr: 'فريق المطبخ', descriptionEn: 'Views kitchen queue and updates prep status', perms: ['orders.view', 'orders.update_status'] },
    { slug: 'inventory_manager', nameEn: 'Inventory Manager', nameAr: 'مدير المخزون', descriptionEn: 'Controls stock levels and ingredient availability', perms: ['dashboard.view', 'ingredients.manage', 'inventory.manage'] },
    { slug: 'marketing_manager', nameEn: 'Marketing Manager', nameAr: 'مدير التسويق', descriptionEn: 'Manages coupons, CMS campaigns, and featured posts', perms: ['dashboard.view', 'promotions.manage', 'cms.manage', 'community.moderate'] },
    { slug: 'customer_support', nameEn: 'Customer Support', nameAr: 'خدمة العملاء', descriptionEn: 'Handles guest inquiries, reviews, and order lookup', perms: ['orders.view', 'customers.view', 'reviews.moderate', 'community.moderate'] },
    { slug: 'customer', nameEn: 'Customer', nameAr: 'عميل', descriptionEn: 'Standard BiteCraft customer account', perms: [] },
  ];

  for (const r of roleDefs) {
    await db
      .insert(roles)
      .values({
        slug: r.slug,
        nameEn: r.nameEn,
        nameAr: r.nameAr,
        descriptionEn: r.descriptionEn,
        descriptionAr: r.nameAr,
        isSystem: true,
      })
      .onConflictDoNothing({ target: roles.slug });
  }
  const allRoles = await db.select().from(roles);
  const roleIdBySlug = new Map(allRoles.map((r) => [r.slug, r.id]));

  for (const r of roleDefs) {
    const rId = roleIdBySlug.get(r.slug);
    if (!rId || !r.perms.length) continue;
    for (const pk of r.perms) {
      const pId = permIdByKey.get(pk);
      if (pId) {
        await db.insert(rolePermissions).values({ roleId: rId, permissionId: pId }).onConflictDoNothing();
      }
    }
  }

  // 3. Demo Chef Community Authors (idempotent on uid)
  const demoChefs = [
    { uid: 'demo-chef-nadia', email: 'nadia.chef@bitecraft.demo', name: 'Nadia El-Masry', preferredLang: 'en' },
    { uid: 'demo-chef-karim', email: 'karim.grill@bitecraft.demo', name: 'Karim Mansour', preferredLang: 'ar' },
    { uid: 'demo-chef-salma', email: 'salma.crust@bitecraft.demo', name: 'Salma Hassan', preferredLang: 'en' },
  ];
  for (const dc of demoChefs) {
    await db
      .insert(users)
      .values({ ...dc, emailVerified: true })
      .onConflictDoNothing({ target: users.uid });
  }
  const [chefNadia] = await db.select().from(users).where(eq(users.uid, 'demo-chef-nadia'));
  const [chefKarim] = await db.select().from(users).where(eq(users.uid, 'demo-chef-karim'));
  const [chefSalma] = await db.select().from(users).where(eq(users.uid, 'demo-chef-salma'));
  const custRoleId = roleIdBySlug.get('customer')!;
  for (const chef of [chefNadia, chefKarim, chefSalma]) {
    if (chef) {
      await db.insert(userRoles).values({ userId: chef.id, roleId: custRoleId }).onConflictDoNothing();
    }
  }

  // 4. Allergens
  for (const al of ALLERGEN_DEFS) {
    await db
      .insert(allergens)
      .values({ slug: al.slug, nameEn: al.nameEn, nameAr: al.nameAr, iconKey: al.iconKey })
      .onConflictDoUpdate({
        target: allergens.slug,
        set: { nameEn: al.nameEn, nameAr: al.nameAr, iconKey: al.iconKey },
      });
  }
  const allAllergens = await db.select().from(allergens);
  const allergenIdBySlug = new Map(allAllergens.map((a) => [a.slug, a.id]));

  // 5. Categories
  for (const c of CATEGORY_DEFS) {
    await db
      .insert(categories)
      .values(c)
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          nameEn: c.nameEn,
          nameAr: c.nameAr,
          descriptionEn: c.descriptionEn,
          descriptionAr: c.descriptionAr,
          imageUrl: c.imageUrl,
          displayOrder: c.displayOrder,
        },
      });
  }
  const allCats = await db.select().from(categories);
  const catIdBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

  // 6. Expanded Products (51 total)
  for (const p of PRODUCT_DEFS) {
    const categoryId = catIdBySlug.get(p.categorySlug);
    if (!categoryId) continue;
    await db
      .insert(products)
      .values({
        slug: p.slug,
        categoryId,
        nameEn: p.nameEn,
        nameAr: p.nameAr,
        descriptionEn: p.descriptionEn,
        descriptionAr: p.descriptionAr,
        priceMinor: p.priceMinor,
        salePriceMinor: p.salePriceMinor,
        imageUrl: p.imageUrl,
        galleryUrls: p.galleryUrls,
        sizes: p.sizes,
        allergens: p.allergens,
        badgeEn: p.badgeEn,
        badgeAr: p.badgeAr,
        prepTimeMinutes: p.prepTimeMinutes,
        calories: p.calories,
        isAvailable: true,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        displayOrder: p.displayOrder,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          categoryId,
          nameEn: p.nameEn,
          nameAr: p.nameAr,
          descriptionEn: p.descriptionEn,
          descriptionAr: p.descriptionAr,
          imageUrl: p.imageUrl,
          galleryUrls: p.galleryUrls,
          sizes: p.sizes,
          allergens: p.allergens,
          badgeEn: p.badgeEn,
          badgeAr: p.badgeAr,
          prepTimeMinutes: p.prepTimeMinutes,
          calories: p.calories,
          isBestSeller: p.isBestSeller,
          isNewArrival: p.isNewArrival,
          displayOrder: p.displayOrder,
        },
      });
  }

  // 7. Ingredient Groups
  for (const g of INGREDIENT_GROUP_DEFS) {
    await db
      .insert(ingredientGroups)
      .values(g)
      .onConflictDoUpdate({
        target: ingredientGroups.slug,
        set: {
          studioType: g.studioType,
          nameEn: g.nameEn,
          nameAr: g.nameAr,
          minSelect: g.minSelect,
          maxSelect: g.maxSelect,
          displayOrder: g.displayOrder,
        },
      });
  }
  const allGroups = await db.select().from(ingredientGroups);
  const groupIdBySlug = new Map(allGroups.map((g) => [g.slug, g.id]));

  // 8. Food Model Assets (procedural-pbr registry entries) & Ingredients + Ingredient Allergens
  for (const ing of INGREDIENT_DEFS) {
    const groupId = groupIdBySlug.get(ing.groupSlug);
    if (!groupId) continue;

    const assetSlug = `${ing.studioType}-${ing.slug}`;
    await db
      .insert(foodModelAssets)
      .values({
        slug: assetSlug,
        name: `${ing.nameEn} PBR`,
        studioType: ing.studioType,
        category: ing.groupSlug,
        glbUrl: null,
        thumbnailUrl: null,
        fileFormat: 'procedural-pbr',
        polyCount: ing.layerType === 'bun' || ing.layerType === 'crust' ? 2400 : 1200,
        scaleFactor: 100,
        isActive: true,
        sourceLicense: 'BiteCraft In-House PBR Asset',
        metadataJson: { layerType: ing.layerType, finishType: ing.finishType ?? null, colorHex: ing.colorHex },
      })
      .onConflictDoNothing({ target: foodModelAssets.slug });

    const [assetRow] = await db.select().from(foodModelAssets).where(eq(foodModelAssets.slug, assetSlug));

    await db
      .insert(ingredients)
      .values({
        slug: ing.slug,
        groupId,
        studioType: ing.studioType,
        nameEn: ing.nameEn,
        nameAr: ing.nameAr,
        extraPriceMinor: ing.extraPriceMinor,
        calories: ing.calories,
        colorHex: ing.colorHex,
        layerType: ing.layerType,
        finishType: ing.finishType ?? null,
        descriptionEn: ing.descriptionEn,
        descriptionAr: ing.descriptionAr,
        maxQty: ing.maxQty ?? 3,
        defaultQty: ing.defaultQty ?? 0,
        isDefault: Boolean(ing.isDefault),
        isAvailable: true,
        stockQty: ing.stockQty ?? 150,
        lowStockThreshold: 15,
        unit: 'portion',
        modelAssetId: assetRow?.id ?? null,
        displayOrder: ing.displayOrder,
      })
      .onConflictDoUpdate({
        target: ingredients.slug,
        set: {
          groupId,
          studioType: ing.studioType,
          nameEn: ing.nameEn,
          nameAr: ing.nameAr,
          colorHex: ing.colorHex,
          layerType: ing.layerType,
          finishType: ing.finishType ?? null,
          descriptionEn: ing.descriptionEn,
          descriptionAr: ing.descriptionAr,
          maxQty: ing.maxQty ?? 3,
          defaultQty: ing.defaultQty ?? 0,
          isDefault: Boolean(ing.isDefault),
          displayOrder: ing.displayOrder,
        },
      });

    const [ingRow] = await db.select().from(ingredients).where(eq(ingredients.slug, ing.slug));
    if (ingRow && assetRow && !ingRow.modelAssetId) {
      await db.update(ingredients).set({ modelAssetId: assetRow.id }).where(eq(ingredients.id, ingRow.id));
    }
    if (ingRow && ing.allergens?.length) {
      for (const alSlug of ing.allergens) {
        const alId = allergenIdBySlug.get(alSlug);
        if (alId) {
          await db
            .insert(ingredientAllergens)
            .values({ ingredientId: ingRow.id, allergenId: alId })
            .onConflictDoNothing();
        }
      }
    }
  }

  // 9. Delivery Zones (seed once if empty)
  const existingZones = await db.select({ value: count() }).from(deliveryZones);
  if ((existingZones[0]?.value ?? 0) === 0) {
    await db.insert(deliveryZones).values([
      { nameEn: 'Maadi & Degla', nameAr: 'المعادي ودجلة', feeMinor: 3000, minOrderMinor: 10000, estimatedMinutes: 30, isActive: true },
      { nameEn: 'Zamalek & Garden City', nameAr: 'الزمالك وجاردن سيتي', feeMinor: 3500, minOrderMinor: 12000, estimatedMinutes: 35, isActive: true },
      { nameEn: 'New Cairo & 5th Settlement', nameAr: 'القاهرة الجديدة والتجمع الخامس', feeMinor: 4500, minOrderMinor: 15000, estimatedMinutes: 45, isActive: true },
      { nameEn: 'Nasr City & Heliopolis', nameAr: 'مدينة نصر ومصر الجديدة', feeMinor: 3500, minOrderMinor: 12000, estimatedMinutes: 40, isActive: true },
      { nameEn: 'Dokki & Mohandessin', nameAr: 'الدقي والمهندسين', feeMinor: 3000, minOrderMinor: 10000, estimatedMinutes: 30, isActive: true },
    ]);
  }

  // 10. Coupons (idempotent)
  for (const cp of [
    { code: 'CRAFT15', discountType: 'percentage', discountValue: 15, minOrderMinor: 15000, maxUses: 500, usedCount: 12, isActive: true },
    { code: 'WELCOME50', discountType: 'fixed', discountValue: 5000, minOrderMinor: 25000, maxUses: 200, usedCount: 4, isActive: true },
    { code: 'PIZZASTUDIO', discountType: 'percentage', discountValue: 10, minOrderMinor: 12000, maxUses: 300, usedCount: 7, isActive: true },
  ]) {
    await db.insert(coupons).values(cp).onConflictDoNothing({ target: coupons.code });
  }

  // 11. Community Posts & Sample Orders (only when empty)
  const existingPosts = await db.select({ value: count() }).from(communityPosts);
  if ((existingPosts[0]?.value ?? 0) === 0 && chefNadia && chefKarim && chefSalma) {
    const burgerConfig1 = {
      size: 'double',
      bunSlug: 'brioche-bun',
      patties: [{ slug: 'wagyu-patty' }, { slug: 'beef-patty' }],
      cheeses: ['cheddar', 'swiss-cheese'],
      toppings: [
        { slug: 'lettuce', qty: 1 },
        { slug: 'tomato', qty: 1 },
        { slug: 'pickles', qty: 1 },
        { slug: 'caramelized-mushrooms', qty: 1 },
      ],
      sauces: ['craft-sauce', 'truffle-aioli'],
      extras: [{ slug: 'beef-bacon', qty: 1 }],
    };
    const burgerConfig2 = {
      size: 'regular',
      bunSlug: 'charcoal-bun',
      patties: [{ slug: 'crispy-chicken-patty' }],
      cheeses: ['smoked-gouda'],
      toppings: [
        { slug: 'lettuce', qty: 1 },
        { slug: 'jalapenos', qty: 2 },
      ],
      sauces: ['smoky-bbq'],
      extras: [],
    };
    const pizzaConfig1 = {
      size: 'medium',
      crustSlug: 'stuffed-crust',
      crustFinishSlug: 'finish-garlic-butter',
      sauceSlug: 'san-marzano-tomato',
      sauceLevel: 'regular',
      cheeseSlug: 'mozzarella',
      cheeseLevel: 'extra',
      extraCheese: true,
      halfAndHalf: false,
      distributionMode: 'whole',
      leftToppings: [
        { slug: 'pepperoni', intensity: 'extra' },
        { slug: 'mushroom', intensity: 'regular' },
        { slug: 'basil-leaves', intensity: 'regular' },
      ],
      rightToppings: [],
      seasonings: ['seasoning-oregano'],
    };
    const pizzaConfig2 = {
      size: 'large',
      crustSlug: 'classic-hand-tossed',
      crustFinishSlug: 'finish-parmesan',
      sauceSlug: 'bbq-sauce',
      sauceLevel: 'regular',
      cheeseSlug: 'four-cheese',
      cheeseLevel: 'regular',
      extraCheese: false,
      halfAndHalf: true,
      distributionMode: 'half',
      leftToppings: [
        { slug: 'pepperoni', intensity: 'regular' },
        { slug: 'olives', intensity: 'regular' },
      ],
      rightToppings: [
        { slug: 'mushroom', intensity: 'extra' },
        { slug: 'bell-pepper', intensity: 'regular' },
      ],
      seasonings: ['seasoning-garlic-herb'],
    };

    const [c1, c2, c3, c4] = await db
      .insert(customCreations)
      .values([
        { userId: chefNadia.id, studioType: 'burger', name: 'Nile Gold Double Truffle', configJson: burgerConfig1, computedPriceMinor: 33500, previewColor: '#F15A3B', isSaved: true },
        { userId: chefKarim.id, studioType: 'burger', name: 'Midnight Jalapeno Crunch', configJson: burgerConfig2, computedPriceMinor: 14800, previewColor: '#292522', isSaved: true },
        { userId: chefSalma.id, studioType: 'pizza', name: 'Zamalek Stuffed Pepperoni', configJson: pizzaConfig1, computedPriceMinor: 26850, previewColor: '#FFC64A', isSaved: true },
        { userId: chefNadia.id, studioType: 'pizza', name: 'Split-City BBQ & Harvest', configJson: pizzaConfig2, computedPriceMinor: 23250, previewColor: '#64856A', isSaved: true },
      ])
      .returning();

    await db.insert(communityPosts).values([
      {
        creationId: c1.id,
        userId: chefNadia.id,
        title: 'Nile Gold Double Truffle',
        description: 'Wagyu + dry-aged smash layered with double cheese, beef bacon, sauteed mushrooms, and truffle aioli.',
        studioType: 'burger',
        configSnapshot: burgerConfig1,
        priceMinorSnapshot: 33500,
        isFeatured: true,
        status: 'published',
        likesCount: 48,
        commentsCount: 4,
        remixesCount: 16,
      },
      {
        creationId: c2.id,
        userId: chefKarim.id,
        title: 'Midnight Jalapeno Crunch',
        description: 'Charcoal brioche bun holding crispy herb chicken, smoked gouda, and double jalapenos.',
        studioType: 'burger',
        configSnapshot: burgerConfig2,
        priceMinorSnapshot: 14800,
        isFeatured: true,
        status: 'published',
        likesCount: 34,
        commentsCount: 2,
        remixesCount: 9,
      },
      {
        creationId: c3.id,
        userId: chefSalma.id,
        title: 'Zamalek Stuffed Pepperoni',
        description: 'Garlic-butter stuffed mozzarella crust, extra pepperoni, cremini mushrooms, and fresh sweet basil.',
        studioType: 'pizza',
        configSnapshot: pizzaConfig1,
        priceMinorSnapshot: 26850,
        isFeatured: true,
        status: 'published',
        likesCount: 61,
        commentsCount: 6,
        remixesCount: 22,
      },
      {
        creationId: c4.id,
        userId: chefNadia.id,
        title: 'Split-City BBQ & Harvest',
        description: 'Half smoky pepperoni & olives, half extra mushrooms & sweet peppers on four-cheese blend.',
        studioType: 'pizza',
        configSnapshot: pizzaConfig2,
        priceMinorSnapshot: 23250,
        isFeatured: false,
        status: 'published',
        likesCount: 23,
        commentsCount: 1,
        remixesCount: 7,
      },
    ]);
  }

  const existingReviews = await db.select({ value: count() }).from(reviews);
  if ((existingReviews[0]?.value ?? 0) === 0 && chefNadia && chefKarim && chefSalma) {
    const [pBurger] = await db.select().from(products).where(eq(products.slug, 'classic-craft-smash'));
    const [pPizza] = await db.select().from(products).where(eq(products.slug, 'wood-fired-pepperoni'));
    const [pMozz] = await db.select().from(products).where(eq(products.slug, 'crispy-herb-mozzarella-sticks'));
    if (pBurger && pPizza && pMozz) {
      await db.insert(reviews).values([
        { productId: pBurger.id, userId: chefNadia.id, authorName: 'Nadia El-Masry', rating: 5, comment: 'Crispy lacy crust on the double smash patty and the brioche stays light to the last bite.' },
        { productId: pPizza.id, userId: chefSalma.id, authorName: 'Salma Hassan', rating: 5, comment: 'Blistered crust just like a Neapolitan oven. Ordered twice this week already.' },
        { productId: pMozz.id, userId: chefKarim.id, authorName: 'Karim Mansour', rating: 5, comment: 'Best mozzarella stretch in Cairo and the warm marinara dip tastes homemade.' },
      ]);
    }
  }

  const existingOrders = await db.select({ value: count() }).from(orders);
  if ((existingOrders[0]?.value ?? 0) === 0 && chefNadia && chefKarim && chefSalma) {
    const zones = await db.select().from(deliveryZones);
    const [pBurger] = await db.select().from(products).where(eq(products.slug, 'classic-craft-smash'));
    const [pPizza] = await db.select().from(products).where(eq(products.slug, 'wood-fired-pepperoni'));
    const [pFries] = await db.select().from(products).where(eq(products.slug, 'cheddar-jalapeno-loaded-fries'));

    const [ord1, ord2, ord3] = await db
      .insert(orders)
      .values([
        {
          orderNumber: 'BC-2026-1001',
          userId: chefNadia.id,
          customerName: 'Nadia El-Masry',
          customerPhone: '+201001234567',
          customerEmail: 'nadia.chef@bitecraft.demo',
          fulfillmentType: 'delivery',
          deliveryZoneId: zones[0]?.id ?? null,
          addressText: '18 Road 9, Maadi, Cairo',
          paymentMethod: 'cod',
          paymentStatus: 'paid',
          status: 'delivered',
          subtotalMinor: 40500,
          discountMinor: 0,
          taxMinor: 5670,
          deliveryFeeMinor: 3000,
          totalMinor: 49170,
        },
        {
          orderNumber: 'BC-2026-1002',
          userId: chefKarim.id,
          customerName: 'Karim Mansour',
          customerPhone: '+201009876543',
          customerEmail: 'karim.grill@bitecraft.demo',
          fulfillmentType: 'delivery',
          deliveryZoneId: zones[1]?.id ?? null,
          addressText: '26th of July Corridor, Zamalek, Cairo',
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          status: 'preparing',
          subtotalMinor: 28000,
          discountMinor: 4200,
          taxMinor: 3332,
          deliveryFeeMinor: 3500,
          totalMinor: 30632,
          couponCode: 'CRAFT15',
        },
        {
          orderNumber: 'BC-2026-1003',
          userId: chefSalma.id,
          customerName: 'Salma Hassan',
          customerPhone: '+201112223344',
          customerEmail: 'salma.crust@bitecraft.demo',
          fulfillmentType: 'pickup',
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          status: 'pending',
          subtotalMinor: 22000,
          discountMinor: 0,
          taxMinor: 3080,
          deliveryFeeMinor: 0,
          totalMinor: 25080,
        },
      ])
      .returning();

    if (pBurger && pPizza && pFries) {
      await db.insert(orderItems).values([
        { orderId: ord1.id, itemType: 'product', productId: pBurger.id, titleSnapshotEn: pBurger.nameEn, titleSnapshotAr: pBurger.nameAr, unitPriceMinor: 18500, quantity: 1, lineTotalMinor: 18500, selectedSize: 'double' },
        { orderId: ord1.id, itemType: 'product', productId: pPizza.id, titleSnapshotEn: pPizza.nameEn, titleSnapshotAr: pPizza.nameAr, unitPriceMinor: 22000, quantity: 1, lineTotalMinor: 22000, selectedSize: 'medium' },
        { orderId: ord2.id, itemType: 'product', productId: pBurger.id, titleSnapshotEn: pBurger.nameEn, titleSnapshotAr: pBurger.nameAr, unitPriceMinor: 18500, quantity: 1, lineTotalMinor: 18500, selectedSize: 'double' },
        { orderId: ord2.id, itemType: 'product', productId: pFries.id, titleSnapshotEn: pFries.nameEn, titleSnapshotAr: pFries.nameAr, unitPriceMinor: 9500, quantity: 1, lineTotalMinor: 9500, selectedSize: 'regular' },
        { orderId: ord3.id, itemType: 'product', productId: pPizza.id, titleSnapshotEn: pPizza.nameEn, titleSnapshotAr: pPizza.nameAr, unitPriceMinor: 22000, quantity: 1, lineTotalMinor: 22000, selectedSize: 'medium' },
      ]);
    }

    await db.insert(orderStatusHistory).values([
      { orderId: ord1.id, fromStatus: null, toStatus: 'pending', note: 'Order placed' },
      { orderId: ord1.id, fromStatus: 'pending', toStatus: 'delivered', note: 'Delivered to guest' },
      { orderId: ord2.id, fromStatus: null, toStatus: 'pending', note: 'Order placed' },
      { orderId: ord2.id, fromStatus: 'pending', toStatus: 'preparing', note: 'In kitchen queue' },
      { orderId: ord3.id, fromStatus: null, toStatus: 'pending', note: 'Order placed' },
    ]);
  }

  // 12. CMS Sections & Site Settings (idempotent)
  for (const sec of [
    {
      sectionKey: 'hero',
      titleEn: 'Your Food. Your Rules. Your Creation.',
      titleAr: 'طعامك. قواعدك. إبداعك.',
      subtitleEn: "Don't Just Eat. Create Your Own Bite.",
      subtitleAr: 'لا تأكل فقط. اصنع لقمتك بنفسك.',
      bodyEn: 'Order chef-crafted burgers and wood-fired pizzas, or step into our photorealistic 3D & AR studios with your personal AI Food Chef.',
      bodyAr: 'اطلب البرجر والبيتزا المحضرة على يد أمهر الطهاة، أو صمّم طبقك في الاستوديو ثلاثي الأبعاد والواقع المعزز مع الشيف الذكي.',
      ctaLabelEn: 'Explore Menu',
      ctaLabelAr: 'تصفح القائمة',
      imageUrl: IMG.heroFeast,
    },
    {
      sectionKey: 'announcement',
      titleEn: 'Use code CRAFT15 for 15% off orders over 150 EGP',
      titleAr: 'استخدم كود CRAFT15 لخصم 15% على الطلبات فوق 150 ج.م',
      isActive: true,
    },
    {
      sectionKey: 'about',
      titleEn: 'Crafted in Cairo, Built by You',
      titleAr: 'صُنع في القاهرة، بإبداعك أنت',
      bodyEn: 'BiteCraft pairs dry-aged smashed beef and 48-hour sourdough pizza with photorealistic 3D & AR culinary studios so every guest becomes the chef.',
      bodyAr: 'تجمع بايت كرافت بين اللحم المعتق والعجينة المخمرة 48 ساعة مع استوديوهات تصميم ثلاثية الأبعاد والواقع المعزز لتصبح أنت الشيف.',
    },
  ]) {
    await db.insert(cmsSections).values(sec).onConflictDoNothing({ target: cmsSections.sectionKey });
  }

  await db
    .insert(siteSettings)
    .values([
      {
        key: 'general',
        valueJson: {
          restaurantNameEn: 'BiteCraft',
          restaurantNameAr: 'بايت كرافت',
          phone: '+20 2 2555 0199',
          email: 'hello@bitecraft.eg',
          addressEn: '14 Road 9, Maadi, Cairo, Egypt',
          addressAr: '14 شارع 9، المعادي، القاهرة، مصر',
          hoursEn: 'Daily 11:00 AM – 2:00 AM',
          hoursAr: 'يومياً 11:00 صباحاً – 2:00 بعد منتصف الليل',
          currency: 'EGP',
          taxRatePercent: 14,
          pickupEnabled: true,
        },
      },
      {
        key: 'integrations',
        valueJson: {
          paymobConfigured: Boolean(process.env.PAYMOB_API_KEY && process.env.PAYMOB_HMAC_SECRET),
          smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
        },
      },
    ])
    .onConflictDoNothing({ target: siteSettings.key });

  // 13. Ensure any verified Google user sharing an email with a staff/admin user inherits staff roles
  const allDbUsers = await db.select({ id: users.id, email: users.email, emailVerified: users.emailVerified }).from(users);
  const allDbUserRoles = await db.select().from(userRoles);
  const byLowerEmail = new Map<string, typeof allDbUsers>();
  for (const u of allDbUsers) {
    const key = u.email.trim().toLowerCase();
    const arr = byLowerEmail.get(key) || [];
    arr.push(u);
    byLowerEmail.set(key, arr);
  }
  for (const group of byLowerEmail.values()) {
    if (group.length < 2) continue;
    const roleIds = new Set<number>();
    for (const u of group) {
      for (const ur of allDbUserRoles) {
        if (ur.userId === u.id) roleIds.add(ur.roleId);
      }
    }
    if (roleIds.size === 0) continue;
    for (const u of group) {
      if (!u.emailVerified) continue;
      for (const rId of roleIds) {
        await db.insert(userRoles).values({ userId: u.id, roleId: rId }).onConflictDoNothing();
      }
    }
  }
}
