import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyExclusionsToBurgerConfig,
  applyExclusionsToPizzaConfig,
  detectPromptLanguage,
  extractExcludedSlugs,
  formatAiChefErrorMessage,
  parseAiChefJson,
} from './aiChefHelpers';
import type { BurgerConfig, PizzaConfig } from './pricing';

test('detectPromptLanguage detects Arabic script regardless of UI fallback', () => {
  assert.equal(detectPromptLanguage('عايز برجر سبايسي بفراخ تحت 150 جنيه', 'en'), 'ar');
  assert.equal(detectPromptLanguage('من غير بصل', 'en'), 'ar');
  assert.equal(detectPromptLanguage('Spicy chicken burger under 150 EGP', 'ar'), 'en');
  assert.equal(detectPromptLanguage('150', 'ar'), 'ar');
});

test('parseAiChefJson strips markdown code fences and parses object', () => {
  const fenced = '```json\n{"replyText":"أهلاً","hasRecommendation":true,"studioType":"burger","title":"Test"}\n```';
  const parsed = parseAiChefJson(fenced);
  assert.equal(parsed.replyText, 'أهلاً');
  assert.equal(parsed.studioType, 'burger');

  assert.throws(() => parseAiChefJson('not json at all'), /malformed/i);
  assert.throws(() => parseAiChefJson(''), /Empty/);
});

test('extractExcludedSlugs handles "من غير بصل" and removes onions from burger & pizza configs', () => {
  const excluded = extractExcludedSlugs('من غير بصل لو سمحت');
  assert.equal(excluded.has('red-onion'), true);
  assert.equal(excluded.has('white-onion'), true);
  assert.equal(excluded.has('pizza-red-onions'), true);

  const burger: BurgerConfig = {
    size: 'regular',
    bunSlug: 'brioche-bun',
    patties: [{ slug: 'spicy-chicken-patty' }],
    cheeses: ['pepper-jack'],
    toppings: [
      { slug: 'red-onion', qty: 1 },
      { slug: 'jalapenos', qty: 1 },
    ],
    sauces: ['spicy-mayo'],
    extras: [{ slug: 'onion-rings-topping', qty: 1 }],
  };
  const updatedBurger = applyExclusionsToBurgerConfig(burger, excluded);
  assert.deepEqual(updatedBurger.toppings, [{ slug: 'jalapenos', qty: 1 }]);
  assert.deepEqual(updatedBurger.extras, []);

  const pizza: PizzaConfig = {
    size: 'medium',
    crustSlug: 'neapolitan-crust',
    sauceSlug: 'san-marzano-tomato',
    cheeseSlug: 'mozzarella',
    extraCheese: false,
    halfAndHalf: false,
    leftToppings: [
      { slug: 'pepperoni', intensity: 'regular' },
      { slug: 'pizza-red-onions', intensity: 'regular' },
    ],
    rightToppings: [],
  };
  const updatedPizza = applyExclusionsToPizzaConfig(pizza, excluded);
  assert.deepEqual(updatedPizza.leftToppings, [{ slug: 'pepperoni', intensity: 'regular' }]);
});

test('formatAiChefErrorMessage formats timeout, network, and 503 errors cleanly', () => {
  const timeoutMsgEn = formatAiChefErrorMessage({ isTimeout: true, message: 'Request timed out' }, 'en');
  assert.match(timeoutMsgEn, /20s timeout/i);

  const netMsgAr = formatAiChefErrorMessage(new TypeError('Failed to fetch'), 'ar');
  assert.match(netMsgAr, /اتصال بالإنترنت/);

  const raw503 = formatAiChefErrorMessage(new Error('AI Chef error: {"error":{"code":503,"status":"UNAVAILABLE"}}'), 'ar');
  assert.equal(raw503.includes('{'), false);
  assert.match(raw503, /حاول مرة أخرى/);
});
