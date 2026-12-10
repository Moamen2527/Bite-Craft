import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBurgerPriceMinor,
  calculateOrderTotalsMinor,
  calculatePizzaPriceMinor,
  evaluateCoupon,
  formatEgp,
  hasPermission,
  isValidOrderTransition,
  normalizeBurgerConfig,
  normalizePizzaConfig,
  validateBurgerConfig,
  validatePizzaConfig,
  type StudioIngredientOption,
} from './pricing';

const mockIngredientMap = new Map<string, StudioIngredientOption>([
  ['brioche-bun', { slug: 'brioche-bun', groupSlug: 'buns', extraPriceMinor: 500, isAvailable: true, calories: 160, allergens: ['Gluten', 'Dairy'] }],
  ['beef-patty', { slug: 'beef-patty', groupSlug: 'patties', extraPriceMinor: 6000, isAvailable: true, calories: 290, allergens: [] }],
  ['cheddar', { slug: 'cheddar', groupSlug: 'cheeses', extraPriceMinor: 1500, isAvailable: true, calories: 110, allergens: ['Dairy'] }],
  ['lettuce', { slug: 'lettuce', groupSlug: 'toppings', extraPriceMinor: 500, isAvailable: true, calories: 10, allergens: [] }],
  ['tomato', { slug: 'tomato', groupSlug: 'toppings', extraPriceMinor: 500, isAvailable: true, calories: 15, allergens: [] }],
  ['craft-sauce', { slug: 'craft-sauce', groupSlug: 'sauces', extraPriceMinor: 500, isAvailable: true, calories: 70, allergens: ['Egg'] }],
  ['beef-bacon', { slug: 'beef-bacon', groupSlug: 'extras', extraPriceMinor: 2500, isAvailable: true, calories: 140, allergens: [] }],
  ['stuffed-crust', { slug: 'stuffed-crust', groupSlug: 'crusts', extraPriceMinor: 3500, isAvailable: true, calories: 200, allergens: ['Gluten', 'Dairy'] }],
  ['finish-garlic-butter', { slug: 'finish-garlic-butter', groupSlug: 'crust-finishes', extraPriceMinor: 800, isAvailable: true, calories: 55, allergens: ['Dairy'] }],
  ['bbq-sauce', { slug: 'bbq-sauce', groupSlug: 'pizza-sauces', extraPriceMinor: 500, isAvailable: true, calories: 40, allergens: [] }],
  ['mozzarella', { slug: 'mozzarella', groupSlug: 'pizza-cheeses', extraPriceMinor: 0, isAvailable: true, calories: 180, allergens: ['Dairy'] }],
  ['pepperoni', { slug: 'pepperoni', groupSlug: 'pizza-meats', extraPriceMinor: 2500, isAvailable: true, calories: 130, allergens: [] }],
  ['olives', { slug: 'olives', groupSlug: 'pizza-veggies', extraPriceMinor: 1000, isAvailable: true, calories: 35, allergens: [] }],
]);

test('burger price calculation sums base, bun, large patty bonus, cheese, toppings, extras, sauce and allergens', () => {
  const cfg = {
    size: 'large' as const,
    bunSlug: 'brioche-bun',
    patties: [{ slug: 'beef-patty' }],
    cheeses: ['cheddar'],
    toppings: [
      { slug: 'lettuce', qty: 1 },
      { slug: 'tomato', qty: 1 },
    ],
    sauces: ['craft-sauce'],
    extras: [{ slug: 'beef-bacon', qty: 1 }],
  };
  assert.equal(validateBurgerConfig(cfg).valid, true);
  const res = calculateBurgerPriceMinor(cfg, mockIngredientMap);
  // 5000 base + 500 bun + 6000 patty + 1500 large patty + 1500 cheddar + 500 lettuce + 500 tomato + 2500 bacon + 500 sauce = 18500
  assert.equal(res.totalMinor, 18500);
  assert.equal(res.unavailableSlugs.length, 0);
  assert.equal(res.allergens.includes('Dairy'), true);
  assert.equal(res.allergens.includes('Egg'), true);
});

test('burger validation enforces patty and sauce limits', () => {
  const invalid = {
    size: 'regular' as const,
    bunSlug: 'brioche-bun',
    patties: [{ slug: 'beef-patty' }, { slug: 'beef-patty' }, { slug: 'beef-patty' }, { slug: 'beef-patty' }],
    cheeses: [],
    toppings: [],
    sauces: [],
  };
  assert.equal(validateBurgerConfig(invalid).valid, false);
});

test('pizza calculation supports regular, extra toppings, crust finish, and quarter mode', () => {
  const cfg = {
    size: 'medium' as const,
    crustSlug: 'stuffed-crust',
    crustFinishSlug: 'finish-garlic-butter',
    sauceSlug: 'bbq-sauce',
    sauceLevel: 'regular' as const,
    cheeseSlug: 'mozzarella',
    cheeseLevel: 'extra' as const,
    extraCheese: true,
    halfAndHalf: false,
    distributionMode: 'whole' as const,
    leftToppings: [
      { slug: 'pepperoni', intensity: 'regular' as const },
      { slug: 'olives', intensity: 'extra' as const },
    ],
    rightToppings: [],
  };
  assert.equal(validatePizzaConfig(cfg).valid, true);
  const res = calculatePizzaPriceMinor(cfg, mockIngredientMap);
  // 13000 + 3500 + 800 finish + 500 + 0 + 2500 extraCheese + 2500 pepperoni + 1500 extra olives = 24300
  assert.equal(res.totalMinor, 24300);

  const quarterCfg = normalizePizzaConfig({
    size: 'large',
    crustSlug: 'stuffed-crust',
    sauceSlug: 'bbq-sauce',
    cheeseSlug: 'mozzarella',
    distributionMode: 'quarter',
    quarters: {
      q1: [{ slug: 'pepperoni', intensity: 'regular' }], // 2500 * 0.25 = 625
      q2: [{ slug: 'olives', intensity: 'extra' }],      // 1000 * 0.375 = 375
      q3: [],
      q4: [],
    },
  });
  assert.equal(validatePizzaConfig(quarterCfg).valid, true);
  const qRes = calculatePizzaPriceMinor(quarterCfg, mockIngredientMap);
  // 16500 + 3500 + 500 + 625 + 375 = 21500
  assert.equal(qRes.totalMinor, 21500);
});

test('config normalizers safely upgrade legacy configs', () => {
  const b = normalizeBurgerConfig({ size: 'double', bunSlug: 'brioche-bun', patties: [{ slug: 'beef-patty' }] });
  assert.equal(b.size, 'double');
  assert.deepEqual(b.extras, []);

  const p = normalizePizzaConfig({ halfAndHalf: true, leftToppings: [{ slug: 'pepperoni', intensity: 'regular' }] });
  assert.equal(p.distributionMode, 'half');
  assert.equal(p.crustFinishSlug, 'finish-classic');
});

test('coupon evaluation handles percentage, fixed, min order, and expiry', () => {
  const pct = evaluateCoupon(20000, {
    code: 'CRAFT15',
    discountType: 'percentage',
    discountValue: 15,
    minOrderMinor: 10000,
    maxUses: 100,
    usedCount: 2,
    startsAt: null,
    expiresAt: new Date(Date.now() + 86400000),
    isActive: true,
  });
  assert.equal(pct.valid, true);
  assert.equal(pct.discountMinor, 3000);

  const expired = evaluateCoupon(20000, {
    code: 'OLD',
    discountType: 'fixed',
    discountValue: 5000,
    minOrderMinor: 0,
    maxUses: null,
    usedCount: 0,
    startsAt: null,
    expiresAt: new Date(Date.now() - 1000),
    isActive: true,
  });
  assert.equal(expired.valid, false);
  assert.equal(expired.discountMinor, 0);
});

test('order totals apply 14% VAT after discount and add delivery fee', () => {
  const totals = calculateOrderTotalsMinor({
    subtotalMinor: 20000,
    discountMinor: 2000,
    deliveryFeeMinor: 3000,
    taxRatePercent: 14,
  });
  assert.equal(totals.taxMinor, 2520);
  assert.equal(totals.totalMinor, 23520);
});

test('order status transitions and RBAC permission checks work accurately', () => {
  assert.equal(isValidOrderTransition('pending', 'confirmed'), true);
  assert.equal(isValidOrderTransition('delivered', 'pending'), false);
  assert.equal(hasPermission(['*'], 'orders.refund'), true);
  assert.equal(hasPermission(['orders.view', 'orders.update_status'], 'orders.refund'), false);
  assert.equal(formatEgp(16000, 'en'), '160.00 EGP');
});
