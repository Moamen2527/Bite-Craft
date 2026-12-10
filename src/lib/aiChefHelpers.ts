import type { BurgerConfig, PizzaConfig } from './pricing';

export type ChefLang = 'en' | 'ar';

/**
 * Detects whether the user message is primarily Arabic or English,
 * falling back to the active UI language for neutral inputs.
 */
export function detectPromptLanguage(message: string, fallbackLang: ChefLang = 'en'): ChefLang {
  const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(message);
  if (hasArabic) return 'ar';
  const hasLatin = /[A-Za-z]/.test(message);
  if (hasLatin) return 'en';
  return fallbackLang;
}

/**
 * Parses Gemini structured JSON even if wrapped in markdown fences or leading prose.
 */
export function parseAiChefJson(rawText: string | undefined | null): Record<string, unknown> {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('Empty response from AI Chef model');
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    }
  }

  throw new Error('AI Chef returned malformed JSON');
}

const EXCLUSION_RULES: Array<{ patterns: RegExp[]; slugs: string[] }> = [
  {
    patterns: [
      /(?:من\s*غير|بدون|بلا|شيل|ازالة|إزالة|لا\s*تضع|no|without|hold\s+the|skip)\s+(?:ال)?بصل/i,
      /\b(?:no|without|hold\s+the|remove|skip)\s+onions?\b/i,
    ],
    slugs: ['red-onion', 'white-onion', 'caramelized-onion', 'crispy-onion', 'onion-rings-topping', 'pizza-red-onions', 'pizza-white-onions', 'pizza-caramelized-onions'],
  },
  {
    patterns: [
      /(?:من\s*غير|بدون|بلا|شيل|لا\s*تضع)\s+(?:ال)?طماطم/i,
      /\b(?:no|without|remove|skip)\s+tomato(?:es)?\b/i,
    ],
    slugs: ['tomato', 'cherry-tomatoes', 'sun-dried-tomatoes'],
  },
  {
    patterns: [
      /(?:من\s*غير|بدون|بلا|شيل|لا\s*تضع)\s+(?:ال)?(?:مخلل|خيار)/i,
      /\b(?:no|without|remove|skip)\s+pickles?\b/i,
    ],
    slugs: ['pickles'],
  },
  {
    patterns: [
      /(?:من\s*غير|بدون|بلا|شيل|لا\s*تضع)\s+(?:ال)?خس/i,
      /\b(?:no|without|remove|skip)\s+(?:lettuce|romaine)\b/i,
    ],
    slugs: ['lettuce', 'romaine'],
  },
  {
    patterns: [
      /(?:من\s*غير|بدون|بلا|شيل|لا\s*تضع)\s+(?:ال)?(?:مشروم|فطر)/i,
      /\b(?:no|without|remove|skip)\s+mushrooms?\b/i,
    ],
    slugs: ['fresh-mushrooms', 'caramelized-mushrooms', 'mushroom', 'portobello'],
  },
  {
    patterns: [
      /(?:من\s*غير|بدون|بلا|شيل|لا\s*تضع)\s+(?:ال)?(?:هالبينو|فلفل\s*حار|سبايسي|شطة)/i,
      /\b(?:no|without|remove|skip)\s+(?:jalapenos?|jalapeños?|spicy)\b/i,
    ],
    slugs: ['jalapenos', 'pizza-jalapenos', 'hot-sauce', 'spicy-mayo', 'sriracha'],
  },
  {
    patterns: [
      /(?:من\s*غير|بدون|بلا|شيل|لا\s*تضع)\s+(?:ال)?(?:جبن|جبنة)/i,
      /\b(?:no|without|remove|skip|dairy-free)\s+cheese\b/i,
    ],
    slugs: [
      'american-cheddar',
      'cheddar',
      'swiss-cheese',
      'burger-mozzarella',
      'gouda',
      'smoked-gouda',
      'blue-cheese',
      'monterey-jack',
      'pepper-jack',
      'burger-four-cheese',
      'extra-cheese-slice',
    ],
  },
];

export function extractExcludedSlugs(message: string): Set<string> {
  const excluded = new Set<string>();
  for (const rule of EXCLUSION_RULES) {
    if (rule.patterns.some((rx) => rx.test(message))) {
      for (const slug of rule.slugs) excluded.add(slug);
    }
  }
  return excluded;
}

export function applyExclusionsToBurgerConfig(config: BurgerConfig, excludedSlugs: Set<string>): BurgerConfig {
  if (excludedSlugs.size === 0) return config;
  return {
    ...config,
    cheeses: config.cheeses.filter((s) => !excludedSlugs.has(s)),
    toppings: config.toppings.filter((t) => !excludedSlugs.has(t.slug)),
    sauces: config.sauces.filter((s) => !excludedSlugs.has(s)),
    extras: (config.extras ?? []).filter((e) => !excludedSlugs.has(e.slug)),
  };
}

export function applyExclusionsToPizzaConfig(config: PizzaConfig, excludedSlugs: Set<string>): PizzaConfig {
  if (excludedSlugs.size === 0) return config;
  return {
    ...config,
    leftToppings: config.leftToppings.filter((t) => !excludedSlugs.has(t.slug)),
    rightToppings: config.rightToppings.filter((t) => !excludedSlugs.has(t.slug)),
    quarters: config.quarters
      ? {
          q1: (config.quarters.q1 ?? []).filter((t) => !excludedSlugs.has(t.slug)),
          q2: (config.quarters.q2 ?? []).filter((t) => !excludedSlugs.has(t.slug)),
          q3: (config.quarters.q3 ?? []).filter((t) => !excludedSlugs.has(t.slug)),
          q4: (config.quarters.q4 ?? []).filter((t) => !excludedSlugs.has(t.slug)),
        }
      : config.quarters,
  };
}

export function formatAiChefErrorMessage(err: unknown, lang: ChefLang): string {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const anyErr = err as { isTimeout?: boolean; isNetworkError?: boolean; message?: string } | null;
  const raw = err instanceof Error ? err.message : String(anyErr?.message || '');

  if (isOffline || anyErr?.isNetworkError || /failed to fetch|networkerror|network request failed|err_internet_disconnected/i.test(raw)) {
    return lang === 'ar'
      ? 'لا يوجد اتصال بالإنترنت حالياً. تحقق من الشبكة واضغط "حاول مرة أخرى".'
      : 'No network connection detected. Check your internet and tap "Try again".';
  }

  if (anyErr?.isTimeout || /timeout|timed out|abort/i.test(raw)) {
    return lang === 'ar'
      ? 'استغرق الشيف وقتاً طويلاً للرد (أكثر من 20 ثانية). اضغط "حاول مرة أخرى".'
      : 'The AI Chef took too long to respond (20s timeout). Tap "Try again".';
  }

  if (/UNAVAILABLE|high demand|overloaded|503/i.test(raw)) {
    return lang === 'ar'
      ? 'الشيف الذكي مشغول حالياً بسبب ضغط الطلبات. اضغط "حاول مرة أخرى".'
      : 'AI Chef is experiencing temporary high demand. Tap "Try again".';
  }

  if (raw && !raw.includes('{') && !raw.includes('}')) {
    return raw;
  }

  return lang === 'ar'
    ? 'تعذر الحصول على رد من الشيف الآن. اضغط "حاول مرة أخرى".'
    : 'AI Chef could not complete that request right now. Tap "Try again".';
}
