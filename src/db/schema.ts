import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ==========================================
// 1. USERS, ROLES & GRANULAR RBAC PERMISSIONS
// ==========================================

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    name: text('name').notNull().default('Guest Chef'),
    phone: text('phone'),
    avatarUrl: text('avatar_url'),
    passwordHash: text('password_hash'),
    isActive: boolean('is_active').notNull().default(true),
    emailVerified: boolean('email_verified').notNull().default(false),
    preferredLang: text('preferred_lang').notNull().default('en'),
    supportNotes: text('support_notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('users_email_idx').on(t.email)],
);

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  descriptionEn: text('description_en'),
  descriptionAr: text('description_ar'),
  isSystem: boolean('is_system').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const permissions = pgTable('permissions', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  module: text('module').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionAr: text('description_ar').notNull(),
});

export const rolePermissions = pgTable(
  'role_permissions',
  {
    id: serial('id').primaryKey(),
    roleId: integer('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    permissionId: integer('permission_id')
      .notNull()
      .references(() => permissions.id, { onDelete: 'cascade' }),
  },
  (t) => [uniqueIndex('role_perm_unique_idx').on(t.roleId, t.permissionId)],
);

export const userRoles = pgTable(
  'user_roles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleId: integer('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    assignedBy: integer('assigned_by'),
    assignedAt: timestamp('assigned_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('user_role_unique_idx').on(t.userId, t.roleId)],
);

// ==========================================
// 2. DELIVERY ZONES & SAVED ADDRESSES
// ==========================================

export const deliveryZones = pgTable('delivery_zones', {
  id: serial('id').primaryKey(),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  feeMinor: integer('fee_minor').notNull().default(3000),
  minOrderMinor: integer('min_order_minor').notNull().default(10000),
  estimatedMinutes: integer('estimated_minutes').notNull().default(35),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const addresses = pgTable(
  'addresses',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull().default('Home'),
    street: text('street').notNull(),
    building: text('building'),
    floor: text('floor'),
    apartment: text('apartment'),
    city: text('city').notNull().default('Cairo'),
    zoneId: integer('zone_id').references(() => deliveryZones.id),
    phone: text('phone').notNull(),
    notes: text('notes'),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('addresses_user_idx').on(t.userId)],
);

// ==========================================
// 3. CATALOG: CATEGORIES, PRODUCTS & INGREDIENTS
// ==========================================

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  descriptionEn: text('description_en'),
  descriptionAr: text('description_ar'),
  imageUrl: text('image_url'),
  displayOrder: integer('display_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  archivedAt: timestamp('archived_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id),
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    descriptionEn: text('description_en').notNull(),
    descriptionAr: text('description_ar').notNull(),
    priceMinor: integer('price_minor').notNull(),
    salePriceMinor: integer('sale_price_minor'),
    imageUrl: text('image_url').notNull(),
    galleryUrls: jsonb('gallery_urls').$type<string[]>().notNull().default([]),
    sizes: jsonb('sizes')
      .$type<Array<{ id: string; nameEn: string; nameAr: string; deltaMinor: number }>>()
      .notNull()
      .default([]),
    allergens: jsonb('allergens').$type<string[]>().notNull().default([]),
    badgeEn: text('badge_en'),
    badgeAr: text('badge_ar'),
    prepTimeMinutes: integer('prep_time_minutes').notNull().default(18),
    calories: integer('calories').notNull().default(620),
    customizationDefaultsJson: jsonb('customization_defaults_json').$type<Record<string, unknown>>(),
    isAvailable: boolean('is_available').notNull().default(true),
    isBestSeller: boolean('is_best_seller').notNull().default(false),
    isNewArrival: boolean('is_new_arrival').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    archivedAt: timestamp('archived_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('products_category_idx').on(t.categoryId),
    index('products_bestseller_idx').on(t.isBestSeller),
  ],
);

export const ingredientGroups = pgTable('ingredient_groups', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  studioType: text('studio_type').notNull(), // 'burger' | 'pizza' | 'both'
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  minSelect: integer('min_select').notNull().default(0),
  maxSelect: integer('max_select').notNull().default(3),
  displayOrder: integer('display_order').notNull().default(0),
});

export const ingredients = pgTable(
  'ingredients',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    groupId: integer('group_id')
      .notNull()
      .references(() => ingredientGroups.id),
    studioType: text('studio_type').notNull(), // 'burger' | 'pizza' | 'both'
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    extraPriceMinor: integer('extra_price_minor').notNull().default(0),
    calories: integer('calories').notNull().default(50),
    colorHex: text('color_hex').notNull().default('#F15A3B'),
    layerType: text('layer_type').notNull().default('topping'),
    isDefault: boolean('is_default').notNull().default(false),
    isAvailable: boolean('is_available').notNull().default(true),
    stockQty: integer('stock_qty').notNull().default(100),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(15),
    unit: text('unit').notNull().default('portion'),
    imageUrl: text('image_url'),
    maxQty: integer('max_qty').notNull().default(3),
    defaultQty: integer('default_qty').notNull().default(0),
    finishType: text('finish_type'),
    descriptionEn: text('description_en'),
    descriptionAr: text('description_ar'),
    nutritionJson: jsonb('nutrition_json').$type<Record<string, unknown>>(),
    modelAssetId: integer('model_asset_id'),
    displayOrder: integer('display_order').notNull().default(0),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('ingredients_group_idx').on(t.groupId)],
);

export const productIngredients = pgTable(
  'product_ingredients',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    ingredientId: integer('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'cascade' }),
    isDefault: boolean('is_default').notNull().default(true),
    isRequired: boolean('is_required').notNull().default(false),
  },
  (t) => [uniqueIndex('product_ing_unique_idx').on(t.productId, t.ingredientId)],
);

// ==========================================
// 4. CUSTOM CREATIONS & COMMUNITY
// ==========================================

export const customCreations = pgTable(
  'custom_creations',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    studioType: text('studio_type').notNull(), // 'burger' | 'pizza'
    name: text('name').notNull(),
    configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull(),
    computedPriceMinor: integer('computed_price_minor').notNull(),
    previewColor: text('preview_color').notNull().default('#F15A3B'),
    isSaved: boolean('is_saved').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('creations_user_idx').on(t.userId)],
);

export const communityPosts = pgTable(
  'community_posts',
  {
    id: serial('id').primaryKey(),
    creationId: integer('creation_id').references(() => customCreations.id, {
      onDelete: 'set null',
    }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    studioType: text('studio_type').notNull(), // 'burger' | 'pizza'
    configSnapshot: jsonb('config_snapshot').$type<Record<string, unknown>>().notNull(),
    priceMinorSnapshot: integer('price_minor_snapshot').notNull(),
    isFeatured: boolean('is_featured').notNull().default(false),
    status: text('status').notNull().default('published'), // 'published' | 'hidden' | 'removed'
    likesCount: integer('likes_count').notNull().default(0),
    commentsCount: integer('comments_count').notNull().default(0),
    remixesCount: integer('remixes_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('community_status_idx').on(t.status),
    index('community_featured_idx').on(t.isFeatured),
  ],
);

export const postLikes = pgTable(
  'post_likes',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .notNull()
      .references(() => communityPosts.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('post_like_unique_idx').on(t.postId, t.userId)],
);

export const postSaves = pgTable(
  'post_saves',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .notNull()
      .references(() => communityPosts.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('post_save_unique_idx').on(t.postId, t.userId)],
);

export const postComments = pgTable(
  'post_comments',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .notNull()
      .references(() => communityPosts.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    status: text('status').notNull().default('visible'), // 'visible' | 'hidden'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('post_comments_post_idx').on(t.postId)],
);

export const userFollows = pgTable(
  'user_follows',
  {
    id: serial('id').primaryKey(),
    followerId: integer('follower_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    followingId: integer('following_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('user_follow_unique_idx').on(t.followerId, t.followingId)],
);

export const contentReports = pgTable('content_reports', {
  id: serial('id').primaryKey(),
  reporterId: integer('reporter_id').references(() => users.id, { onDelete: 'set null' }),
  targetType: text('target_type').notNull(), // 'post' | 'comment' | 'review'
  targetId: integer('target_id').notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'reviewed' | 'dismissed' | 'actioned'
  reviewedBy: integer('reviewed_by'),
  resolutionNotes: text('resolution_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==========================================
// 5. REVIEWS & FAVORITES
// ==========================================

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    authorName: text('author_name').notNull(),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull(),
    adminReply: text('admin_reply'),
    isHidden: boolean('is_hidden').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('reviews_product_idx').on(t.productId)],
);

export const favorites = pgTable(
  'favorites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('favorites_unique_idx').on(t.userId, t.productId)],
);

// ==========================================
// 6. CARTS, COUPONS, ORDERS & PAYMENTS
// ==========================================

export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  discountType: text('discount_type').notNull(), // 'percentage' | 'fixed'
  discountValue: integer('discount_value').notNull(), // percentage (e.g. 15) or piastres
  minOrderMinor: integer('min_order_minor').notNull().default(0),
  maxUses: integer('max_uses'),
  usedCount: integer('used_count').notNull().default(0),
  startsAt: timestamp('starts_at'),
  expiresAt: timestamp('expires_at'),
  applicableCategoryIds: jsonb('applicable_category_ids').$type<number[]>().notNull().default([]),
  applicableProductIds: jsonb('applicable_product_ids').$type<number[]>().notNull().default([]),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const carts = pgTable(
  'carts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    guestToken: text('guest_token'),
    couponCode: text('coupon_code'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('carts_user_idx').on(t.userId),
    index('carts_guest_idx').on(t.guestToken),
  ],
);

export const cartItems = pgTable(
  'cart_items',
  {
    id: serial('id').primaryKey(),
    cartId: integer('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    itemType: text('item_type').notNull(), // 'product' | 'custom_burger' | 'custom_pizza'
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    creationId: integer('creation_id').references(() => customCreations.id, {
      onDelete: 'set null',
    }),
    titleSnapshotEn: text('title_snapshot_en').notNull(),
    titleSnapshotAr: text('title_snapshot_ar').notNull(),
    unitPriceMinor: integer('unit_price_minor').notNull(),
    quantity: integer('quantity').notNull().default(1),
    selectedSize: text('selected_size'),
    customConfig: jsonb('custom_config').$type<Record<string, unknown>>(),
    imageUrl: text('image_url'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('cart_items_cart_idx').on(t.cartId)],
);

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    guestToken: text('guest_token'),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    customerEmail: text('customer_email'),
    fulfillmentType: text('fulfillment_type').notNull().default('delivery'), // 'delivery' | 'pickup'
    deliveryZoneId: integer('delivery_zone_id').references(() => deliveryZones.id),
    addressText: text('address_text'),
    notes: text('notes'),
    paymentMethod: text('payment_method').notNull().default('cod'), // 'cod' | 'paymob'
    paymentStatus: text('payment_status').notNull().default('pending'), // 'pending' | 'paid' | 'failed' | 'refunded'
    status: text('status').notNull().default('pending'), // pending | confirmed | preparing | ready | out_for_delivery | delivered | cancelled | refunded
    subtotalMinor: integer('subtotal_minor').notNull(),
    discountMinor: integer('discount_minor').notNull().default(0),
    taxMinor: integer('tax_minor').notNull().default(0),
    deliveryFeeMinor: integer('delivery_fee_minor').notNull().default(0),
    totalMinor: integer('total_minor').notNull(),
    couponCode: text('coupon_code'),
    assignedStaffId: integer('assigned_staff_id').references(() => users.id),
    internalNotes: text('internal_notes'),
    idempotencyKey: text('idempotency_key').unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('orders_user_idx').on(t.userId),
    index('orders_status_idx').on(t.status),
    index('orders_created_idx').on(t.createdAt),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    itemType: text('item_type').notNull(),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    titleSnapshotEn: text('title_snapshot_en').notNull(),
    titleSnapshotAr: text('title_snapshot_ar').notNull(),
    unitPriceMinor: integer('unit_price_minor').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalMinor: integer('line_total_minor').notNull(),
    selectedSize: text('selected_size'),
    customConfig: jsonb('custom_config').$type<Record<string, unknown>>(),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)],
);

export const orderStatusHistory = pgTable(
  'order_status_history',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    changedByUserId: integer('changed_by_user_id').references(() => users.id),
    note: text('note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('order_history_order_idx').on(t.orderId)],
);

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(), // 'cod' | 'paymob'
  providerOrderId: text('provider_order_id'),
  providerTransactionId: text('provider_transaction_id'),
  amountMinor: integer('amount_minor').notNull(),
  currency: text('currency').notNull().default('EGP'),
  status: text('status').notNull().default('pending'),
  rawPayload: jsonb('raw_payload').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==========================================
// 7. INVENTORY, NOTIFICATIONS, AUDIT, CMS & SETTINGS
// ==========================================

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: serial('id').primaryKey(),
    ingredientId: integer('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'cascade' }),
    deltaQty: integer('delta_qty').notNull(),
    previousQty: integer('previous_qty').notNull(),
    newQty: integer('new_qty').notNull(),
    reason: text('reason').notNull(),
    performedByUserId: integer('performed_by_user_id').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('inv_movements_ing_idx').on(t.ingredientId)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    titleEn: text('title_en').notNull(),
    titleAr: text('title_ar').notNull(),
    bodyEn: text('body_en').notNull(),
    bodyAr: text('body_ar').notNull(),
    linkUrl: text('link_url'),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('notifications_user_idx').on(t.userId)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id').references(() => users.id),
    actorEmail: text('actor_email'),
    action: text('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: text('resource_id'),
    details: jsonb('details').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('audit_created_idx').on(t.createdAt)],
);

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  valueJson: jsonb('value_json').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsSections = pgTable('cms_sections', {
  id: serial('id').primaryKey(),
  sectionKey: text('section_key').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleAr: text('title_ar').notNull(),
  subtitleEn: text('subtitle_en'),
  subtitleAr: text('subtitle_ar'),
  bodyEn: text('body_en'),
  bodyAr: text('body_ar'),
  ctaLabelEn: text('cta_label_en'),
  ctaLabelAr: text('cta_label_ar'),
  imageUrl: text('image_url'),
  extraJson: jsonb('extra_json').$type<Record<string, unknown>>().notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==========================================
// 8. ALLERGENS, 3D MODEL ASSETS, CUSTOMIZATION SNAPSHOTS, AI CHEF & AR
// ==========================================

export const allergens = pgTable('allergens', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  iconKey: text('icon_key').notNull().default('alert'),
});

export const ingredientAllergens = pgTable(
  'ingredient_allergens',
  {
    id: serial('id').primaryKey(),
    ingredientId: integer('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'cascade' }),
    allergenId: integer('allergen_id')
      .notNull()
      .references(() => allergens.id, { onDelete: 'cascade' }),
  },
  (t) => [uniqueIndex('ing_allergen_unique_idx').on(t.ingredientId, t.allergenId)],
);

export const foodModelAssets = pgTable('food_model_assets', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  studioType: text('studio_type').notNull(), // 'burger' | 'pizza' | 'both'
  category: text('category').notNull(), // bun | patty | cheese | vegetable | sauce | extra | crust | pizza-topping
  glbUrl: text('glb_url'),
  thumbnailUrl: text('thumbnail_url'),
  fileFormat: text('file_format').notNull().default('procedural-pbr'), // 'glb' | 'gltf' | 'procedural-pbr'
  polyCount: integer('poly_count').notNull().default(0),
  scaleFactor: integer('scale_factor').notNull().default(100), // stored * 100 (e.g. 100 = 1.0x)
  isActive: boolean('is_active').notNull().default(true),
  sourceLicense: text('source_license').notNull().default('BiteCraft In-House PBR Asset'),
  metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const foodCustomizations = pgTable(
  'food_customizations',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    studioType: text('studio_type').notNull(),
    title: text('title').notNull(),
    sizeSlug: text('size_slug').notNull(),
    baseConfigJson: jsonb('base_config_json').$type<Record<string, unknown>>().notNull(),
    totalPriceMinor: integer('total_price_minor').notNull(),
    totalCalories: integer('total_calories').notNull().default(0),
    allergensJson: jsonb('allergens_json').$type<string[]>().notNull().default([]),
    arModelId: integer('ar_model_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('food_custom_user_idx').on(t.userId)],
);

export const customizationItems = pgTable(
  'customization_items',
  {
    id: serial('id').primaryKey(),
    customizationId: integer('customization_id')
      .notNull()
      .references(() => foodCustomizations.id, { onDelete: 'cascade' }),
    ingredientId: integer('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'cascade' }),
    zone: text('zone').notNull().default('whole'), // 'whole' | 'left' | 'right' | 'q1' | 'q2' | 'q3' | 'q4'
    quantity: integer('quantity').notNull().default(1),
    unitPriceMinor: integer('unit_price_minor').notNull().default(0),
  },
  (t) => [index('cust_items_cust_idx').on(t.customizationId)],
);

export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    guestToken: text('guest_token'),
    studioType: text('studio_type').notNull().default('all'), // 'burger' | 'pizza' | 'all'
    title: text('title').notNull().default('BiteCraft AI Chef Session'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('ai_conv_user_idx').on(t.userId)],
);

export const aiMessages = pgTable(
  'ai_messages',
  {
    id: serial('id').primaryKey(),
    conversationId: integer('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'user' | 'assistant'
    content: text('content').notNull(),
    structuredSuggestionJson: jsonb('structured_suggestion_json').$type<Record<string, unknown> | null>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('ai_msg_conv_idx').on(t.conversationId)],
);

export const arModels = pgTable(
  'ar_models',
  {
    id: serial('id').primaryKey(),
    shareToken: text('share_token').notNull().unique(),
    studioType: text('studio_type').notNull(), // 'burger' | 'pizza'
    title: text('title').notNull(),
    configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull(),
    arSceneUrl: text('ar_scene_url'),
    previewImageUrl: text('preview_image_url'),
    allergensJson: jsonb('allergens_json').$type<string[]>().notNull().default([]),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('ar_models_token_idx').on(t.shareToken)],
);

