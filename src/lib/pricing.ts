export interface StudioIngredientOption {
  slug: string;
  groupSlug: string;
  extraPriceMinor: number;
  isAvailable: boolean;
  calories?: number;
  allergens?: string[];
}

export type BurgerSize = 'regular' | 'large' | 'double' | 'triple';

export interface BurgerConfig {
  size: BurgerSize;
  bunSlug: string;
  patties: Array<{ slug: string }>;
  cheeses: string[];
  toppings: Array<{ slug: string; qty: number }>;
  sauces: string[];
  extras?: Array<{ slug: string; qty: number }>;
}

export type PizzaSize = 'small' | 'medium' | 'large' | 'xlarge' | 'family';
export type PizzaDistributionMode = 'whole' | 'half' | 'quarter';
export type PizzaQuarterKey = 'q1' | 'q2' | 'q3' | 'q4';

export interface PizzaToppingSpec {
  slug: string;
  intensity: 'regular' | 'extra';
}

export interface PizzaConfig {
  size: PizzaSize;
  crustSlug: string;
  crustFinishSlug?: string;
  sauceSlug: string;
  sauceLevel?: 'light' | 'regular' | 'extra';
  cheeseSlug: string;
  cheeseLevel?: 'regular' | 'extra' | 'double';
  extraCheese: boolean;
  halfAndHalf: boolean;
  distributionMode?: PizzaDistributionMode;
  leftToppings: PizzaToppingSpec[];
  rightToppings: PizzaToppingSpec[];
  quarters?: Record<PizzaQuarterKey, PizzaToppingSpec[]>;
  seasonings?: string[];
}

export const BURGER_SIZE_BASE_MINOR: Record<BurgerSize, number> = {
  regular: 4000, // 40.00 EGP
  large: 5000,   // 50.00 EGP
  double: 7000,  // 70.00 EGP
  triple: 9500,  // 95.00 EGP
};

export const BURGER_SIZE_META: Record<BurgerSize, { labelEn: string; labelAr: string; baseCalories: number }> = {
  regular: { labelEn: 'Regular', labelAr: 'عادي', baseCalories: 180 },
  large: { labelEn: 'Large', labelAr: 'كبير', baseCalories: 220 },
  double: { labelEn: 'Double', labelAr: 'دوبل', baseCalories: 240 },
  triple: { labelEn: 'Triple', labelAr: 'تربل', baseCalories: 270 },
};

export const PIZZA_SIZE_BASE_MINOR: Record<PizzaSize, number> = {
  small: 9500,   // 10" — 95.00 EGP
  medium: 13000, // 12" — 130.00 EGP
  large: 16500,  // 14" — 165.00 EGP
  xlarge: 20500, // 16" — 205.00 EGP
  family: 24500, // 18" — 245.00 EGP
};

export const PIZZA_SIZE_META: Record<PizzaSize, { labelEn: string; labelAr: string; inches: string; baseCalories: number }> = {
  small: { labelEn: 'Small', labelAr: 'صغير', inches: '10"', baseCalories: 410 },
  medium: { labelEn: 'Medium', labelAr: 'وسط', inches: '12"', baseCalories: 560 },
  large: { labelEn: 'Large', labelAr: 'كبير', inches: '14"', baseCalories: 780 },
  xlarge: { labelEn: 'Extra Large', labelAr: 'جامبو', inches: '16"', baseCalories: 990 },
  family: { labelEn: 'Family', labelAr: 'عائلي', inches: '18"', baseCalories: 1220 },
};

export const BURGER_LIMITS = {
  minPatties: 1,
  maxPatties: 3,
  maxSauces: 3,
  maxExtras: 4,
  maxQtyPerIngredient: 3,
  maxTotalLayers: 18,
};

export const PIZZA_LIMITS = {
  maxToppings: 10,
  extraCheeseMinor: 2500,
  extraSauceMinor: 500,
};

export function normalizeBurgerConfig(raw: unknown): BurgerConfig {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<BurgerConfig>;
  const size: BurgerSize =
    obj.size === 'large' || obj.size === 'double' || obj.size === 'triple' ? obj.size : 'regular';
  return {
    size,
    bunSlug: typeof obj.bunSlug === 'string' && obj.bunSlug ? obj.bunSlug : 'brioche-bun',
    patties: Array.isArray(obj.patties)
      ? obj.patties.filter((p) => p && typeof p.slug === 'string').map((p) => ({ slug: p.slug }))
      : [{ slug: 'beef-patty' }],
    cheeses: Array.isArray(obj.cheeses) ? obj.cheeses.filter((c) => typeof c === 'string') : [],
    toppings: Array.isArray(obj.toppings)
      ? obj.toppings
          .filter((t) => t && typeof t.slug === 'string')
          .map((t) => ({ slug: t.slug, qty: Math.max(1, Math.min(3, Number(t.qty) || 1)) }))
      : [],
    sauces: Array.isArray(obj.sauces) ? obj.sauces.filter((s) => typeof s === 'string') : [],
    extras: Array.isArray(obj.extras)
      ? obj.extras
          .filter((e) => e && typeof e.slug === 'string')
          .map((e) => ({ slug: e.slug, qty: Math.max(1, Math.min(3, Number(e.qty) || 1)) }))
      : [],
  };
}

export function normalizePizzaConfig(raw: unknown): PizzaConfig {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<PizzaConfig>;
  const size: PizzaSize =
    obj.size === 'small' || obj.size === 'large' || obj.size === 'xlarge' || obj.size === 'family'
      ? obj.size
      : 'medium';
  const mode: PizzaDistributionMode =
    obj.distributionMode === 'quarter'
      ? 'quarter'
      : obj.distributionMode === 'half' || obj.halfAndHalf
        ? 'half'
        : 'whole';
  const cleanList = (arr: unknown): PizzaToppingSpec[] =>
    Array.isArray(arr)
      ? arr
          .filter((x): x is PizzaToppingSpec => Boolean(x && typeof (x as PizzaToppingSpec).slug === 'string'))
          .map((x) => ({ slug: x.slug, intensity: x.intensity === 'extra' ? 'extra' : 'regular' }))
      : [];

  const qRaw = (obj.quarters && typeof obj.quarters === 'object' ? obj.quarters : {}) as Partial<
    Record<PizzaQuarterKey, PizzaToppingSpec[]>
  >;

  return {
    size,
    crustSlug: typeof obj.crustSlug === 'string' && obj.crustSlug ? obj.crustSlug : 'classic-hand-tossed',
    crustFinishSlug: typeof obj.crustFinishSlug === 'string' ? obj.crustFinishSlug : 'finish-classic',
    sauceSlug: typeof obj.sauceSlug === 'string' && obj.sauceSlug ? obj.sauceSlug : 'san-marzano-tomato',
    sauceLevel: obj.sauceLevel === 'light' || obj.sauceLevel === 'extra' ? obj.sauceLevel : 'regular',
    cheeseSlug: typeof obj.cheeseSlug === 'string' && obj.cheeseSlug ? obj.cheeseSlug : 'mozzarella',
    cheeseLevel:
      obj.cheeseLevel === 'double'
        ? 'double'
        : obj.cheeseLevel === 'extra' || obj.extraCheese
          ? 'extra'
          : 'regular',
    extraCheese: Boolean(obj.extraCheese || obj.cheeseLevel === 'extra' || obj.cheeseLevel === 'double'),
    halfAndHalf: mode === 'half',
    distributionMode: mode,
    leftToppings: cleanList(obj.leftToppings),
    rightToppings: cleanList(obj.rightToppings),
    quarters: {
      q1: cleanList(qRaw.q1),
      q2: cleanList(qRaw.q2),
      q3: cleanList(qRaw.q3),
      q4: cleanList(qRaw.q4),
    },
    seasonings: Array.isArray(obj.seasonings) ? obj.seasonings.filter((s) => typeof s === 'string') : [],
  };
}

export function validateBurgerConfig(config: BurgerConfig): { valid: boolean; error?: string } {
  if (!config.bunSlug) return { valid: false, error: 'Bun selection is required' };
  if (!config.patties || config.patties.length < BURGER_LIMITS.minPatties) {
    return { valid: false, error: 'At least 1 patty is required' };
  }
  if (config.patties.length > BURGER_LIMITS.maxPatties) {
    return { valid: false, error: `Maximum ${BURGER_LIMITS.maxPatties} patties allowed` };
  }
  if (config.sauces.length > BURGER_LIMITS.maxSauces) {
    return { valid: false, error: `Maximum ${BURGER_LIMITS.maxSauces} sauces allowed` };
  }
  const extras = config.extras ?? [];
  if (extras.length > BURGER_LIMITS.maxExtras) {
    return { valid: false, error: `Maximum ${BURGER_LIMITS.maxExtras} extras allowed` };
  }
  for (const t of [...config.toppings, ...extras]) {
    if (t.qty < 1 || t.qty > BURGER_LIMITS.maxQtyPerIngredient) {
      return { valid: false, error: `Ingredient quantity must be 1–${BURGER_LIMITS.maxQtyPerIngredient}` };
    }
  }
  const totalLayers =
    2 + // top + bottom bun
    config.patties.length +
    config.cheeses.length +
    config.toppings.reduce((acc, t) => acc + t.qty, 0) +
    extras.reduce((acc, e) => acc + e.qty, 0) +
    config.sauces.length;
  if (totalLayers > BURGER_LIMITS.maxTotalLayers) {
    return { valid: false, error: `Maximum ${BURGER_LIMITS.maxTotalLayers} total layers allowed` };
  }
  return { valid: true };
}

export function calculateBurgerPriceMinor(
  config: BurgerConfig,
  ingredientMap: Map<string, StudioIngredientOption>,
): { totalMinor: number; calories: number; unavailableSlugs: string[]; allergens: string[] } {
  const unavailableSlugs: string[] = [];
  const allergenSet = new Set<string>();
  const sizeMeta = BURGER_SIZE_META[config.size] ?? BURGER_SIZE_META.regular;
  let totalMinor = BURGER_SIZE_BASE_MINOR[config.size] ?? BURGER_SIZE_BASE_MINOR.regular;
  let calories = sizeMeta.baseCalories;

  const addSlug = (slug: string, multiplier = 1) => {
    const ing = ingredientMap.get(slug);
    if (!ing) return;
    if (!ing.isAvailable) unavailableSlugs.push(slug);
    totalMinor += ing.extraPriceMinor * multiplier;
    calories += (ing.calories ?? 40) * multiplier;
    ing.allergens?.forEach((a) => allergenSet.add(a));
  };

  addSlug(config.bunSlug, 1);
  for (const p of config.patties) {
    addSlug(p.slug, 1);
    if (config.size === 'large') totalMinor += 1500;
  }
  for (const c of config.cheeses) addSlug(c, 1);
  for (const t of config.toppings) addSlug(t.slug, t.qty);
  for (const e of config.extras ?? []) addSlug(e.slug, e.qty);
  for (const s of config.sauces) addSlug(s, 1);

  return {
    totalMinor,
    calories,
    unavailableSlugs,
    allergens: Array.from(allergenSet),
  };
}

export function validatePizzaConfig(config: PizzaConfig): { valid: boolean; error?: string } {
  if (!config.crustSlug) return { valid: false, error: 'Crust selection is required' };
  if (!config.sauceSlug) return { valid: false, error: 'Sauce selection is required' };
  if (!config.cheeseSlug) return { valid: false, error: 'Cheese selection is required' };
  const mode = config.distributionMode ?? (config.halfAndHalf ? 'half' : 'whole');
  let combinedCount = config.leftToppings.length;
  if (mode === 'half') {
    combinedCount = Math.max(config.leftToppings.length, config.rightToppings.length);
  } else if (mode === 'quarter' && config.quarters) {
    combinedCount = Math.max(
      config.quarters.q1?.length ?? 0,
      config.quarters.q2?.length ?? 0,
      config.quarters.q3?.length ?? 0,
      config.quarters.q4?.length ?? 0,
    );
  }
  if (combinedCount > PIZZA_LIMITS.maxToppings) {
    return { valid: false, error: `Maximum ${PIZZA_LIMITS.maxToppings} toppings allowed` };
  }
  return { valid: true };
}

export function calculatePizzaPriceMinor(
  config: PizzaConfig,
  ingredientMap: Map<string, StudioIngredientOption>,
): { totalMinor: number; calories: number; unavailableSlugs: string[]; allergens: string[] } {
  const unavailableSlugs: string[] = [];
  const allergenSet = new Set<string>();
  const sizeMeta = PIZZA_SIZE_META[config.size] ?? PIZZA_SIZE_META.medium;
  let totalMinor = PIZZA_SIZE_BASE_MINOR[config.size] ?? PIZZA_SIZE_BASE_MINOR.medium;
  let calories = sizeMeta.baseCalories;

  const addSlug = (slug: string, factor = 1) => {
    const ing = ingredientMap.get(slug);
    if (!ing) return;
    if (!ing.isAvailable) unavailableSlugs.push(slug);
    totalMinor += Math.round(ing.extraPriceMinor * factor);
    calories += Math.round((ing.calories ?? 45) * factor);
    ing.allergens?.forEach((a) => allergenSet.add(a));
  };

  addSlug(config.crustSlug, 1);
  if (config.crustFinishSlug && config.crustFinishSlug !== 'finish-classic') {
    addSlug(config.crustFinishSlug, 1);
  }

  const sauceFactor = config.sauceSlug === 'no-sauce' ? 0 : config.sauceLevel === 'light' ? 0.65 : 1;
  addSlug(config.sauceSlug, sauceFactor || 1);
  if (config.sauceLevel === 'extra' && config.sauceSlug !== 'no-sauce') {
    totalMinor += PIZZA_LIMITS.extraSauceMinor;
    calories += 25;
  }

  addSlug(config.cheeseSlug, 1);
  const cheeseLevel = config.cheeseLevel ?? (config.extraCheese ? 'extra' : 'regular');
  if (cheeseLevel === 'double') {
    totalMinor += PIZZA_LIMITS.extraCheeseMinor * 2;
    calories += 260;
  } else if (cheeseLevel === 'extra' || config.extraCheese) {
    totalMinor += PIZZA_LIMITS.extraCheeseMinor;
    calories += 140;
  }

  const mode = config.distributionMode ?? (config.halfAndHalf ? 'half' : 'whole');
  if (mode === 'quarter' && config.quarters) {
    for (const qKey of ['q1', 'q2', 'q3', 'q4'] as const) {
      for (const t of config.quarters[qKey] ?? []) {
        addSlug(t.slug, t.intensity === 'extra' ? 0.375 : 0.25);
      }
    }
  } else if (mode === 'half' || config.halfAndHalf) {
    for (const t of config.leftToppings) {
      addSlug(t.slug, t.intensity === 'extra' ? 0.75 : 0.5);
    }
    for (const t of config.rightToppings) {
      addSlug(t.slug, t.intensity === 'extra' ? 0.75 : 0.5);
    }
  } else {
    for (const t of config.leftToppings) {
      addSlug(t.slug, t.intensity === 'extra' ? 1.5 : 1);
    }
  }

  for (const s of config.seasonings ?? []) {
    addSlug(s, 1);
  }

  return {
    totalMinor,
    calories,
    unavailableSlugs,
    allergens: Array.from(allergenSet),
  };
}

export interface CouponRule {
  code: string;
  discountType: 'percentage' | 'fixed' | string;
  discountValue: number;
  minOrderMinor: number;
  maxUses: number | null;
  usedCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
}

export function evaluateCoupon(
  subtotalMinor: number,
  coupon: CouponRule | null | undefined,
  now = new Date(),
): { valid: boolean; discountMinor: number; reason?: string } {
  if (!coupon || !coupon.isActive) {
    return { valid: false, discountMinor: 0, reason: 'Coupon is invalid or inactive' };
  }
  if (coupon.startsAt && now < new Date(coupon.startsAt)) {
    return { valid: false, discountMinor: 0, reason: 'Coupon is not active yet' };
  }
  if (coupon.expiresAt && now > new Date(coupon.expiresAt)) {
    return { valid: false, discountMinor: 0, reason: 'Coupon has expired' };
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, discountMinor: 0, reason: 'Coupon usage limit reached' };
  }
  if (subtotalMinor < coupon.minOrderMinor) {
    return {
      valid: false,
      discountMinor: 0,
      reason: `Minimum order of ${(coupon.minOrderMinor / 100).toFixed(2)} EGP required`,
    };
  }

  let discountMinor = 0;
  if (coupon.discountType === 'percentage') {
    discountMinor = Math.round((subtotalMinor * coupon.discountValue) / 100);
  } else {
    discountMinor = coupon.discountValue;
  }
  discountMinor = Math.min(discountMinor, subtotalMinor);
  return { valid: true, discountMinor };
}

export function calculateOrderTotalsMinor(params: {
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  taxRatePercent?: number;
}) {
  const taxRate = params.taxRatePercent ?? 14;
  const taxableMinor = Math.max(0, params.subtotalMinor - params.discountMinor);
  const taxMinor = Math.round((taxableMinor * taxRate) / 100);
  const totalMinor = taxableMinor + taxMinor + params.deliveryFeeMinor;
  return {
    subtotalMinor: params.subtotalMinor,
    discountMinor: params.discountMinor,
    taxMinor,
    deliveryFeeMinor: params.deliveryFeeMinor,
    totalMinor,
  };
}

export const ORDER_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'ready', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: [],
};

export function isValidOrderTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return true;
  const allowed = ORDER_STATUS_TRANSITIONS[fromStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}

export function hasPermission(userPermissions: string[], required: string): boolean {
  if (userPermissions.includes('*')) return true;
  return userPermissions.includes(required);
}

export function formatEgp(minor: number, lang: 'en' | 'ar' = 'en'): string {
  const val = (minor / 100).toFixed(2);
  return lang === 'ar' ? `${val} ج.م` : `${val} EGP`;
}
