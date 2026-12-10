import crypto from 'node:crypto';
import { Router } from 'express';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { allergens, arModels, ingredientAllergens, ingredients } from '../../db/schema.ts';
import { type AuthRequest, rateLimit } from '../../middleware/auth.ts';

export const arModelsRouter = Router();

const createArModelSchema = z.object({
  studioType: z.enum(['burger', 'pizza']),
  title: z.string().trim().min(1).max(100),
  config: z.record(z.string(), z.unknown()),
  previewImageUrl: z.string().max(400_000).optional(),
  ingredientSlugs: z.array(z.string()).max(40).optional(),
});

arModelsRouter.post('/ar-models', rateLimit('ar-models', 30, 60_000), async (req: AuthRequest, res) => {
  const parsed = createArModelSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid AR scene payload' });
  }

  try {
    const shareToken = crypto.randomBytes(8).toString('base64url');
    let allergenList: string[] = [];

    if (parsed.data.ingredientSlugs?.length) {
      const ingRows = await db.select().from(ingredients);
      const ingIdBySlug = new Map(ingRows.map((i) => [i.slug, i.id]));
      const targetIds = parsed.data.ingredientSlugs
        .map((s) => ingIdBySlug.get(s))
        .filter((id): id is number => Boolean(id));

      if (targetIds.length) {
        const allAllergens = await db.select().from(allergens);
        const allMap = new Map(allAllergens.map((a) => [a.id, a.nameEn]));
        const mappings = await db.select().from(ingredientAllergens);
        const matched = new Set<string>();
        for (const m of mappings) {
          if (targetIds.includes(m.ingredientId)) {
            const nm = allMap.get(m.allergenId);
            if (nm) matched.add(nm);
          }
        }
        allergenList = Array.from(matched);
      }
    }

    const safePreview =
      parsed.data.previewImageUrl &&
      (parsed.data.previewImageUrl.startsWith('data:image/') || parsed.data.previewImageUrl.startsWith('/uploads/'))
        ? parsed.data.previewImageUrl
        : null;

    const [created] = await db
      .insert(arModels)
      .values({
        shareToken,
        studioType: parsed.data.studioType,
        title: parsed.data.title,
        configJson: parsed.data.config,
        arSceneUrl: `/studio/${parsed.data.studioType}?ar=${shareToken}`,
        previewImageUrl: safePreview,
        allergensJson: allergenList,
        userId: req.authUser?.id ?? null,
      })
      .returning();

    res.status(201).json({
      model: created,
      shareUrl: `/studio/${parsed.data.studioType}?ar=${shareToken}`,
    });
  } catch (error) {
    console.error('POST /api/ar-models failed:', error);
    res.status(500).json({ error: 'Failed to create AR snapshot' });
  }
});

arModelsRouter.get('/ar-models/:token', async (req, res) => {
  try {
    const [row] = await db.select().from(arModels).where(eq(arModels.shareToken, req.params.token));
    if (!row) return res.status(404).json({ error: 'AR creation not found' });

    await db
      .update(arModels)
      .set({ viewCount: sql`${arModels.viewCount} + 1` })
      .where(eq(arModels.id, row.id));

    res.json({ model: { ...row, viewCount: row.viewCount + 1 } });
  } catch (error) {
    console.error('GET /api/ar-models/:token failed:', error);
    res.status(500).json({ error: 'Failed to load AR model' });
  }
});
