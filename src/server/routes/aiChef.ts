import { Router } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  aiConversations,
  aiMessages,
  allergens,
  ingredientAllergens,
  ingredientGroups,
  ingredients,
} from '../../db/schema.ts';
import {
  applyExclusionsToBurgerConfig,
  applyExclusionsToPizzaConfig,
  detectPromptLanguage,
  extractExcludedSlugs,
  parseAiChefJson,
} from '../../lib/aiChefHelpers.ts';
import {
  calculateBurgerPriceMinor,
  calculatePizzaPriceMinor,
  normalizeBurgerConfig,
  normalizePizzaConfig,
  type StudioIngredientOption,
} from '../../lib/pricing.ts';
import { type AuthRequest, rateLimit } from '../../middleware/auth.ts';
import { AI_CHEF_CONFIG } from '../config/aiChef.ts';

export const aiChefRouter = Router();

const chatSchema = z.object({
  message: z.string().trim().min(1).max(800),
  conversationId: z.number().int().positive().optional(),
  studioType: z.enum(['burger', 'pizza', 'all', 'auto']).optional(),
  preferredStudio: z.enum(['burger', 'pizza', 'all', 'auto']).optional(),
  budgetEgp: z.number().min(40).max(5000).optional(),
  maxBudgetMinor: z.number().int().min(4000).max(500000).optional(),
  dietaryNotes: z.string().trim().max(240).optional(),
  dietary: z.array(z.string().trim().max(60)).optional(),
  history: z.array(z.object({ role: z.string(), text: z.string() })).optional(),
  previousSuggestion: z.record(z.string(), z.unknown()).nullable().optional(),
  lang: z.enum(['en', 'ar']).default('en'),
});

const suggestionResponseSchema = {
  type: Type.OBJECT,
  properties: {
    replyText: {
      type: Type.STRING,
      description: 'Warm, concise chef reply explaining why this build matches the craving, matching the user language (Egyptian Arabic or English).',
    },
    hasRecommendation: {
      type: Type.BOOLEAN,
      description: 'True when proposing or modifying a custom burger or pizza recipe. Ask at most 1 clarifying question only if truly ambiguous.',
    },
    studioType: {
      type: Type.STRING,
      description: 'Either "burger" or "pizza".',
    },
    title: {
      type: Type.STRING,
      description: 'Catchy menu name for the custom creation in the same language as replyText.',
    },
    flavorNotes: {
      type: Type.STRING,
      description: 'Short 1-sentence tasting note.',
    },
    burgerSize: {
      type: Type.STRING,
      description: 'One of: regular, large, double, triple (when studioType is burger).',
    },
    bunSlug: { type: Type.STRING, description: 'Exact bun slug from catalog group "buns".' },
    pattySlugs: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exact patty slug(s) from catalog group "patties".' },
    cheeseSlugs: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exact cheese slug(s) from catalog group "cheeses" — must match any cheese mentioned in replyText.' },
    toppingSlugs: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exact vegetable/topping slug(s) from catalog group "toppings".' },
    sauceSlugs: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exact sauce slug(s) from catalog group "sauces".' },
    extraSlugs: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exact extra slug(s) from catalog group "extras".' },
    pizzaSize: {
      type: Type.STRING,
      description: 'One of: small, medium, large, xlarge, family (when studioType is pizza).',
    },
    crustSlug: { type: Type.STRING, description: 'Exact crust slug from catalog group "crusts".' },
    crustFinishSlug: { type: Type.STRING, description: 'Exact crust finish slug from catalog group "crust-finishes".' },
    pizzaSauceSlug: { type: Type.STRING, description: 'Exact base sauce slug from catalog group "pizza-sauces".' },
    sauceLevel: { type: Type.STRING, description: 'One of: light, regular, extra.' },
    pizzaCheeseSlug: { type: Type.STRING, description: 'Exact cheese slug from catalog group "pizza-cheeses".' },
    cheeseLevel: { type: Type.STRING, description: 'One of: regular, extra, double.' },
    distributionMode: {
      type: Type.STRING,
      description: 'One of: whole, half, quarter.',
    },
    leftToppingSlugs: { type: Type.ARRAY, items: { type: Type.STRING } },
    rightToppingSlugs: { type: Type.ARRAY, items: { type: Type.STRING } },
    seasoningSlugs: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['replyText', 'hasRecommendation', 'studioType', 'title'],
};

async function loadLiveStudioCatalog() {
  const groups = await db.select().from(ingredientGroups);
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const ingRows = await db.select().from(ingredients);
  const allergenRows = await db.select().from(allergens);
  const ingAllergenRows = await db.select().from(ingredientAllergens);

  const allergenNameById = new Map(allergenRows.map((a) => [a.id, a.nameEn]));
  const allergensByIngId = new Map<number, string[]>();
  for (const row of ingAllergenRows) {
    const list = allergensByIngId.get(row.ingredientId) || [];
    const name = allergenNameById.get(row.allergenId);
    if (name) list.push(name);
    allergensByIngId.set(row.ingredientId, list);
  }

  const ingMap = new Map<string, StudioIngredientOption>();
  const availableRows: Array<{
    slug: string;
    groupSlug: string;
    studioType: string;
    nameEn: string;
    extraPriceEgp: number;
    calories: number;
    allergens: string[];
  }> = [];

  for (const ing of ingRows) {
    const g = groupById.get(ing.groupId);
    const al = allergensByIngId.get(ing.id) || [];
    const isAvail = ing.isAvailable && ing.stockQty > 0;
    ingMap.set(ing.slug, {
      slug: ing.slug,
      groupSlug: g?.slug || 'toppings',
      extraPriceMinor: ing.extraPriceMinor,
      isAvailable: isAvail,
      calories: ing.calories,
      allergens: al,
    });
    if (isAvail) {
      availableRows.push({
        slug: ing.slug,
        groupSlug: g?.slug || 'toppings',
        studioType: ing.studioType,
        nameEn: ing.nameEn,
        extraPriceEgp: Number((ing.extraPriceMinor / 100).toFixed(2)),
        calories: ing.calories,
        allergens: al,
      });
    }
  }

  return { ingMap, availableRows };
}

aiChefRouter.get('/ai-chef/conversations', async (req: AuthRequest, res) => {
  try {
    const rows = req.authUser
      ? await db
          .select()
          .from(aiConversations)
          .where(eq(aiConversations.userId, req.authUser.id))
          .orderBy(desc(aiConversations.updatedAt))
          .limit(10)
      : req.guestToken
        ? await db
            .select()
            .from(aiConversations)
            .where(eq(aiConversations.guestToken, req.guestToken))
            .orderBy(desc(aiConversations.updatedAt))
            .limit(10)
        : [];

    if (!rows.length) return res.json({ conversations: [] });

    const latest = rows[0];
    const msgs = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.conversationId, latest.id))
      .orderBy(aiMessages.id);

    res.json({ conversations: rows, activeMessages: msgs });
  } catch (error) {
    console.error('GET /api/ai-chef/conversations failed:', error);
    res.status(500).json({ error: 'Failed to load AI Chef history' });
  }
});

aiChefRouter.post('/ai-chef/chat', rateLimit('ai-chef', 20, 60_000), async (req: AuthRequest, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a message for BiteCraft AI Chef.' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(503).json({
      error: 'BiteCraft AI Chef is missing a valid GEMINI_API_KEY on the server.',
    });
  }

  const rawStudio = parsed.data.studioType ?? parsed.data.preferredStudio ?? 'all';
  const explicitPizza = /\b(pizza|neapolitan|pepperoni|margherita)\b|بيتزا|بيبروني|نابوليتان/i.test(parsed.data.message);
  const explicitBurger = /\b(burger|wagyu|smash|patty)\b|برجر|واجيو|سماش/i.test(parsed.data.message);
  const studioType: 'burger' | 'pizza' | 'all' = explicitPizza && !explicitBurger
    ? 'pizza'
    : explicitBurger && !explicitPizza
      ? 'burger'
      : rawStudio === 'burger' || rawStudio === 'pizza'
        ? rawStudio
        : 'all';
  const budgetEgp =
    parsed.data.budgetEgp ??
    (parsed.data.maxBudgetMinor ? Math.round(parsed.data.maxBudgetMinor / 100) : undefined);
  const dietaryNotes =
    parsed.data.dietaryNotes ||
    (parsed.data.dietary && parsed.data.dietary.length > 0 ? parsed.data.dietary.join(', ') : undefined);
  const { message, lang } = parsed.data;
  const replyLang = detectPromptLanguage(message, lang);

  try {
    const { ingMap, availableRows } = await loadLiveStudioCatalog();

    // Create or reuse conversation
    let convId = parsed.data.conversationId;
    if (convId) {
      const [existing] = await db.select().from(aiConversations).where(eq(aiConversations.id, convId));
      if (!existing) convId = undefined;
    }
    if (!convId) {
      const [conv] = await db
        .insert(aiConversations)
        .values({
          userId: req.authUser?.id ?? null,
          guestToken: req.guestToken ?? null,
          studioType,
          title: message.slice(0, 64),
        })
        .returning();
      convId = conv.id;
    }

    await db.insert(aiMessages).values({
      conversationId: convId,
      role: 'user',
      content: message,
      structuredSuggestionJson: null,
    });

    const historyRows = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.conversationId, convId))
      .orderBy(desc(aiMessages.id))
      .limit(AI_CHEF_CONFIG.maxHistoryMessages);

    const chronological = [...historyRows].reverse();
    const lastDbSuggestion =
      [...chronological].reverse().find((m) => m.structuredSuggestionJson !== null)?.structuredSuggestionJson ??
      parsed.data.previousSuggestion ??
      null;

    const groupedCatalog: Record<string, string[]> = {};
    for (const r of availableRows) {
      if (!groupedCatalog[r.groupSlug]) groupedCatalog[r.groupSlug] = [];
      groupedCatalog[r.groupSlug].push(
        `${r.slug} (${r.nameEn}, +${r.extraPriceEgp} EGP, ${r.calories}kcal${r.allergens.length ? `, allergens:${r.allergens.join('/')}` : ''})`,
      );
    }

    const systemInstruction = [
      'You are BiteCraft AI Chef ("Your Personal Food Creator"), a culinary expert designing custom burgers and artisan pizzas.',
      replyLang === 'ar'
        ? 'Respond strictly in warm natural Egyptian Arabic (عامية مصرية ذكية ولطيفة). Do not reply in English unless citing a menu title.'
        : 'Respond strictly in crisp, warm English.',
      'ONLY use exact catalog slug strings from LIVE_AVAILABLE_SLUGS below. NEVER invent or alter slug strings.',
      'If you mention a cheese, topping, sauce, or extra in replyText, you MUST include its exact slug in the matching JSON slug array (e.g. cheeseSlugs for cheeses).',
      'If the guest sends a follow-up modification (like "من غير بصل", "no onions", "add cheese", "make it spicy"), start from PREVIOUS_RECIPE_JSON and apply ONLY the requested modification while keeping the rest of the build intact.',
      'Ask at most ONE short clarifying question (hasRecommendation: false) only if the request is genuinely ambiguous; otherwise provide a complete recipe (hasRecommendation: true).',
      studioType === 'burger'
        ? 'The guest is inside Burger Studio: set studioType = "burger".'
        : studioType === 'pizza'
          ? 'The guest is inside Pizza Studio: set studioType = "pizza".'
          : 'Choose "burger" or "pizza" based on what fits the request (or keep studioType from PREVIOUS_RECIPE_JSON on follow-up edits).',
      budgetEgp ? `Respect target max budget of ${budgetEgp} EGP (base Burger starts at 40 EGP, base Pizza starts at 95 EGP).` : '',
      dietaryNotes ? `Respect dietary preferences/allergies strictly: ${dietaryNotes}. Never guarantee allergen-free shared-kitchen prep; remind guest to confirm with staff.` : '',
      'Keep replyText crisp and appetizing (2-3 sentences).',
      'LIVE_AVAILABLE_SLUGS:',
      JSON.stringify(groupedCatalog),
    ]
      .filter(Boolean)
      .join('\n');

    const dbTurns = chronological.map((m) => `${m.role === 'user' ? 'Guest' : 'Chef'}: ${m.content}`);
    const fallbackTurns = (parsed.data.history ?? [])
      .slice(-4)
      .map((h) => `${h.role === 'user' ? 'Guest' : 'Chef'}: ${h.text}`);
    const recentTurns = (dbTurns.length > 1 ? dbTurns : [...fallbackTurns, `Guest: ${message}`]).join('\n');

    const promptBody = [
      `Conversation:\n${recentTurns}`,
      lastDbSuggestion ? `PREVIOUS_RECIPE_JSON:\n${JSON.stringify(lastDbSuggestion)}` : '',
      'Return valid JSON matching the schema.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const controller = new AbortController();
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const deadlineMs = Date.now() + AI_CHEF_CONFIG.timeoutMs;

    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timerId = setTimeout(() => {
        controller.abort();
        const err = new Error(`AI Chef timed out after ${Math.round(AI_CHEF_CONFIG.timeoutMs / 1000)}s`);
        (err as Error & { isTimeout?: boolean }).isTimeout = true;
        reject(err);
      }, AI_CHEF_CONFIG.timeoutMs);
    });

    const callWithTransientRetry = async () => {
      const modelsToTry = [AI_CHEF_CONFIG.model, AI_CHEF_CONFIG.model, AI_CHEF_CONFIG.fallbackModel];
      let lastErr: unknown;
      for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
        if (controller.signal.aborted || Date.now() >= deadlineMs - 500) break;
        const modelName = modelsToTry[attempt];
        try {
          const isHydrogenFamily = modelName.startsWith('gemini-4');
          return await ai.models.generateContent({
            model: modelName,
            contents: promptBody,
            config: {
              systemInstruction,
              ...(isHydrogenFamily ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
              responseMimeType: 'application/json',
              responseSchema: suggestionResponseSchema,
              abortSignal: controller.signal,
            },
          });
        } catch (err: unknown) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const status = (err as { status?: number } | null)?.status;
          const isTransient = status === 503 || status === 500 || /UNAVAILABLE|high demand|overloaded/i.test(msg);
          if (!isTransient || attempt === modelsToTry.length - 1) throw err;
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }
      }
      throw lastErr;
    };

    let response;
    try {
      response = await Promise.race([callWithTransientRetry(), timeoutPromise]);
    } finally {
      if (timerId) clearTimeout(timerId);
    }

    const aiJson = parseAiChefJson(response.text);

    const filterValid = (slugs: unknown, expectedGroups: string[]): string[] => {
      if (!Array.isArray(slugs)) return [];
      const seen = new Set<string>();
      const valid: string[] = [];
      for (const s of slugs) {
        if (typeof s !== 'string' || seen.has(s)) continue;
        const item = ingMap.get(s);
        if (item && item.isAvailable && (expectedGroups.length === 0 || expectedGroups.includes(item.groupSlug))) {
          seen.add(s);
          valid.push(s);
        }
      }
      return valid;
    };

    const pickValid = (slug: unknown, expectedGroups: string[], fallback: string): string => {
      if (typeof slug === 'string') {
        const item = ingMap.get(slug);
        if (item && item.isAvailable && expectedGroups.includes(item.groupSlug)) return slug;
      }
      const firstAvail = availableRows.find((r) => expectedGroups.includes(r.groupSlug));
      return firstAvail?.slug || fallback;
    };

    const prevStudio =
      lastDbSuggestion && typeof lastDbSuggestion === 'object' && 'studioType' in lastDbSuggestion
        ? (lastDbSuggestion as { studioType?: string }).studioType
        : undefined;

    const targetStudio: 'burger' | 'pizza' =
      aiJson.studioType === 'pizza'
        ? 'pizza'
        : aiJson.studioType === 'burger'
          ? 'burger'
          : studioType === 'pizza' || prevStudio === 'pizza'
            ? 'pizza'
            : 'burger';

    const excludedSlugs = extractExcludedSlugs(message);
    let verifiedSuggestion: Record<string, unknown> | null = null;

    if (aiJson.hasRecommendation !== false) {
      if (targetStudio === 'burger') {
        const validPatties = filterValid(aiJson.pattySlugs, ['patties']).slice(0, 3);
        const rawCfg = normalizeBurgerConfig({
          size: ['regular', 'large', 'double', 'triple'].includes(String(aiJson.burgerSize))
            ? aiJson.burgerSize
            : validPatties.length >= 3
              ? 'triple'
              : validPatties.length === 2
                ? 'double'
                : 'regular',
          bunSlug: pickValid(aiJson.bunSlug, ['buns'], 'brioche-bun'),
          patties: (validPatties.length > 0 ? validPatties : [pickValid(null, ['patties'], 'beef-patty')]).map((slug) => ({
            slug,
          })),
          cheeses: filterValid(aiJson.cheeseSlugs, ['cheeses']).slice(0, 3),
          toppings: filterValid(aiJson.toppingSlugs, ['toppings'])
            .slice(0, 6)
            .map((slug) => ({ slug, qty: 1 })),
          sauces: filterValid(aiJson.sauceSlugs, ['sauces']).slice(0, 3),
          extras: filterValid(aiJson.extraSlugs, ['extras'])
            .slice(0, 3)
            .map((slug) => ({ slug, qty: 1 })),
        });
        const cfg = applyExclusionsToBurgerConfig(rawCfg, excludedSlugs);
        const priced = calculateBurgerPriceMinor(cfg, ingMap);
        verifiedSuggestion = {
          studioType: 'burger',
          title: String(aiJson.title || 'Chef Signature Burger').slice(0, 80),
          flavorNotes: String(aiJson.flavorNotes || ''),
          config: cfg,
          totalPriceMinor: priced.totalMinor,
          calories: priced.calories,
          allergens: priced.allergens,
        };
      } else {
        const leftValid = filterValid(aiJson.leftToppingSlugs, ['pizza-meats', 'pizza-veggies', 'pizza-premium', 'pizza-toppings']).slice(0, 8);
        const rightValid = filterValid(aiJson.rightToppingSlugs, ['pizza-meats', 'pizza-veggies', 'pizza-premium', 'pizza-toppings']).slice(0, 8);
        const mode =
          aiJson.distributionMode === 'quarter'
            ? 'quarter'
            : aiJson.distributionMode === 'half' || rightValid.length > 0
              ? 'half'
              : 'whole';
        const rawCfg = normalizePizzaConfig({
          size: ['small', 'medium', 'large', 'xlarge', 'family'].includes(String(aiJson.pizzaSize))
            ? aiJson.pizzaSize
            : 'medium',
          crustSlug: pickValid(aiJson.crustSlug, ['crusts'], 'classic-hand-tossed'),
          crustFinishSlug: pickValid(aiJson.crustFinishSlug, ['crust-finishes'], 'finish-classic'),
          sauceSlug: pickValid(aiJson.pizzaSauceSlug, ['pizza-sauces'], 'san-marzano-tomato'),
          sauceLevel: ['light', 'regular', 'extra'].includes(String(aiJson.sauceLevel))
            ? aiJson.sauceLevel
            : 'regular',
          cheeseSlug: pickValid(aiJson.pizzaCheeseSlug, ['pizza-cheeses'], 'mozzarella'),
          cheeseLevel: ['regular', 'extra', 'double'].includes(String(aiJson.cheeseLevel))
            ? aiJson.cheeseLevel
            : 'regular',
          distributionMode: mode,
          halfAndHalf: mode === 'half',
          leftToppings: leftValid.map((slug) => ({ slug, intensity: 'regular' })),
          rightToppings: mode === 'half' ? rightValid.map((slug) => ({ slug, intensity: 'regular' })) : [],
          seasonings: filterValid(aiJson.seasoningSlugs, ['pizza-seasonings']).slice(0, 3),
        });
        const cfg = applyExclusionsToPizzaConfig(rawCfg, excludedSlugs);
        const priced = calculatePizzaPriceMinor(cfg, ingMap);
        verifiedSuggestion = {
          studioType: 'pizza',
          title: String(aiJson.title || 'Chef Wood-Fired Pizza').slice(0, 80),
          flavorNotes: String(aiJson.flavorNotes || ''),
          config: cfg,
          totalPriceMinor: priced.totalMinor,
          calories: priced.calories,
          allergens: priced.allergens,
        };
      }
    }

    const fallbackReply =
      replyLang === 'ar'
        ? 'جهزتلك وصفة مخصصة من مطبخ بايت كرافت تقدر تفتحها وتجربها في الاستوديو فوراً!'
        : 'Here is a chef-crafted BiteCraft suggestion tailored to your taste!';
    const replyText =
      typeof aiJson.replyText === 'string' && aiJson.replyText.trim().length > 0
        ? aiJson.replyText.trim()
        : fallbackReply;

    await db.insert(aiMessages).values({
      conversationId: convId,
      role: 'assistant',
      content: replyText,
      structuredSuggestionJson: verifiedSuggestion,
    });

    await db.update(aiConversations).set({ updatedAt: new Date() }).where(eq(aiConversations.id, convId));

    res.json({
      conversationId: convId,
      replyText,
      suggestion: verifiedSuggestion,
    });
  } catch (error: unknown) {
    console.error('POST /api/ai-chef/chat failed:', error);
    const anyErr = error as { status?: number; isTimeout?: boolean; message?: string } | null;
    if (anyErr?.isTimeout || (error instanceof Error && /timed out|abort/i.test(error.message))) {
      return res.status(504).json({
        error:
          replyLang === 'ar'
            ? 'انتهى وقت انتظار الرد (20 ثانية). من فضلك اضغط "حاول مرة أخرى".'
            : 'BiteCraft AI Chef timed out after 20 seconds. Please tap "Try again".',
      });
    }
    const msg = error instanceof Error ? error.message : 'AI Chef request failed';
    if (anyErr?.status === 400 || anyErr?.status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      return res.status(503).json({
        error: 'BiteCraft AI Chef key is invalid or unauthorized. Please check GEMINI_API_KEY in Secrets.',
      });
    }
    if (anyErr?.status === 404 || /NOT_FOUND|not found/i.test(msg)) {
      return res.status(502).json({
        error: `Configured AI Chef model "${AI_CHEF_CONFIG.model}" is unavailable.`,
      });
    }
    if (anyErr?.status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
      return res.status(429).json({
        error:
          replyLang === 'ar'
            ? 'تم تجاوز حد الطلبات مؤقتاً. انتظر لحظات واضغط "حاول مرة أخرى".'
            : 'AI Chef rate limit reached. Please wait a moment and tap "Try again".',
      });
    }
    if (anyErr?.status === 503 || /UNAVAILABLE|high demand|overloaded/i.test(msg)) {
      return res.status(503).json({
        error:
          replyLang === 'ar'
            ? 'الشيف الذكي مشغول حالياً بسبب ضغط الطلبات. اضغط "حاول مرة أخرى".'
            : 'AI Chef is experiencing temporary high demand. Tap "Try again".',
      });
    }
    res.status(502).json({
      error:
        replyLang === 'ar'
          ? 'حدث خطأ مؤقت في خدمة الشيف. اضغط "حاول مرة أخرى".'
          : 'AI Chef encountered a temporary error. Tap "Try again".',
    });
  }
});
