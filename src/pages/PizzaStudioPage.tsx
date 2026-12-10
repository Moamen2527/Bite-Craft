import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Box,
  Camera,
  Check,
  Eye,
  Flame,
  Layers,
  Pencil,
  RotateCcw,
  RotateCw,
  Share2,
  ShoppingBag,
  Shuffle,
  Smartphone,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MadeWithArModal } from '../components/MadeWithArModal';
import type { CameraPreset, LightingPreset, StudioIngredientMeta, StudioViewerHandle } from '../components/studio3d/types';
import { ThreePizzaViewer } from '../components/ThreePizzaViewer';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import {
  calculatePizzaPriceMinor,
  formatEgp,
  normalizePizzaConfig,
  PIZZA_LIMITS,
  PIZZA_SIZE_BASE_MINOR,
  PIZZA_SIZE_META,
  type PizzaConfig,
  type PizzaDistributionMode,
  type PizzaQuarterKey,
  type PizzaSize,
  type StudioIngredientOption,
  validatePizzaConfig,
} from '../lib/pricing';

interface ApiIngredient extends StudioIngredientMeta {
  id: number;
  groupId: number;
  studioType: string;
  extraPriceMinor: number;
  calories: number;
  descriptionEn?: string;
  descriptionAr?: string;
  isDefault: boolean;
  isAvailable: boolean;
  stockQty: number;
}

interface ApiGroup {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
}

const DEFAULT_PIZZA: PizzaConfig = {
  size: 'medium',
  crustSlug: 'classic-hand-tossed',
  crustFinishSlug: 'finish-classic',
  sauceSlug: 'san-marzano-tomato',
  sauceLevel: 'regular',
  cheeseSlug: 'mozzarella',
  cheeseLevel: 'regular',
  extraCheese: false,
  halfAndHalf: false,
  distributionMode: 'whole',
  leftToppings: [
    { slug: 'pepperoni', intensity: 'regular' },
    { slug: 'basil-leaves', intensity: 'regular' },
  ],
  rightToppings: [],
  quarters: { q1: [], q2: [], q3: [], q4: [] },
  seasonings: ['seasoning-oregano'],
};

export function PizzaStudioPage() {
  const { lang, t, user, studioDraft, setStudioDraft, addCustomToCart, pushToast, signInWithGoogle, navigate, currentPath } =
    useApp();

  const viewerRef = useRef<StudioViewerHandle | null>(null);
  const [groups, setGroups] = useState<ApiGroup[]>([]);
  const [ingredients, setIngredients] = useState<ApiIngredient[]>([]);
  const [loading, setLoading] = useState(true);

  const [config, setConfig] = useState<PizzaConfig>(() =>
    studioDraft?.studioType === 'pizza' ? normalizePizzaConfig(studioDraft.config) : DEFAULT_PIZZA,
  );
  const [creationName, setCreationName] = useState<string>(() =>
    studioDraft?.studioType === 'pizza' ? studioDraft.name : 'Supreme Wood-Fired Pizza',
  );
  const [activeHalf, setActiveHalf] = useState<'left' | 'right'>('left');
  const [activeQuarter, setActiveQuarter] = useState<PizzaQuarterKey>('q1');
  const [history, setHistory] = useState<PizzaConfig[]>([]);
  const [future, setFuture] = useState<PizzaConfig[]>([]);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [arOpen, setArOpen] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('warmOven');
  const [activeTab, setActiveTab] = useState<
    'all' | 'crusts' | 'sauce' | 'cheese' | 'meats' | 'veggies' | 'premium' | 'seasonings'
  >('all');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (studioDraft?.studioType === 'pizza') {
      setConfig(normalizePizzaConfig(studioDraft.config));
      setCreationName(studioDraft.name);
      setStudioDraft(null);
    }
  }, [studioDraft, setStudioDraft]);

  useEffect(() => {
    const token = new URLSearchParams(currentPath.split('?')[1] || '').get('ar');
    if (!token) return;
    apiFetch<{ model: { studioType: string; title: string; configSnapshot: unknown } }>(`/api/ar-models/${encodeURIComponent(token)}`)
      .then((res) => {
        if (res.model?.studioType === 'pizza') {
          setConfig(normalizePizzaConfig(res.model.configSnapshot));
          setCreationName(res.model.title || 'Shared AR Pizza');
          pushToast(lang === 'ar' ? 'تم تحميل بيتزا الواقع المعزز!' : 'Loaded shared AR pizza blueprint!', 'success');
        }
      })
      .catch(() => null);
  }, [currentPath, lang, pushToast]);

  useEffect(() => {
    apiFetch<{ groups: ApiGroup[]; ingredients: ApiIngredient[] }>('/api/ingredients?studioType=pizza')
      .then((res) => {
        setGroups(res.groups);
        setIngredients(res.ingredients);
      })
      .catch((err) => pushToast(err instanceof Error ? err.message : t.common.error, 'error'))
      .finally(() => setLoading(false));
  }, [pushToast, t.common.error]);

  const groupSlugById = useMemo(() => new Map(groups.map((g) => [g.id, g.slug])), [groups]);

  const ingredientBySlug = useMemo(() => {
    const m = new Map<string, ApiIngredient & { groupSlug: string }>();
    for (const ing of ingredients) {
      m.set(ing.slug, { ...ing, groupSlug: groupSlugById.get(ing.groupId) || 'pizza-veggies' });
    }
    return m;
  }, [ingredients, groupSlugById]);

  const pricingMap = useMemo(() => {
    const m = new Map<string, StudioIngredientOption>();
    for (const [slug, ing] of ingredientBySlug.entries()) {
      m.set(slug, {
        slug,
        groupSlug: ing.groupSlug,
        extraPriceMinor: ing.extraPriceMinor,
        isAvailable: ing.isAvailable && ing.stockQty > 0,
        calories: ing.calories,
        allergens: ing.allergens?.map((a) => (lang === 'ar' ? a.nameAr : a.nameEn)) || [],
      });
    }
    return m;
  }, [ingredientBySlug, lang]);

  const livePricing = useMemo(() => calculatePizzaPriceMinor(config, pricingMap), [config, pricingMap]);
  const validation = useMemo(() => validatePizzaConfig(config), [config]);

  const groupedIngredients = useMemo(() => {
    const byGroup = new Map<string, ApiIngredient[]>();
    for (const ing of ingredients) {
      const gSlug = groupSlugById.get(ing.groupId) || 'pizza-veggies';
      const arr = byGroup.get(gSlug) || [];
      arr.push(ing);
      byGroup.set(gSlug, arr);
    }
    return byGroup;
  }, [ingredients, groupSlugById]);

  const configRef = useRef(config);
  configRef.current = config;

  const updateConfig = (updater: (prev: PizzaConfig) => PizzaConfig) => {
    const prev = configRef.current;
    const next = updater(prev);
    const check = validatePizzaConfig(next);
    if (!check.valid) {
      pushToast(check.error || 'Limit reached', 'info');
      return;
    }
    configRef.current = next;
    setHistory((h) => [...h.slice(-19), prev]);
    setFuture([]);
    setConfig(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [config, ...f]);
    setConfig(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, config]);
    setConfig(next);
  };

  const handleReset = () => {
    setHistory((h) => [...h.slice(-19), config]);
    setFuture([]);
    setConfig(DEFAULT_PIZZA);
    viewerRef.current?.resetCamera();
  };

  const handleRandomize = () => {
    const avail = (slug: string) =>
      (groupedIngredients.get(slug) || []).filter((i) => i.isAvailable && i.stockQty > 0);
    const crusts = avail('crusts');
    const finishes = avail('crust-finishes');
    const sauces = avail('pizza-sauces');
    const cheeses = avail('pizza-cheeses');
    const meats = avail('pizza-meats');
    const veggies = avail('pizza-veggies');
    if (!crusts.length || !sauces.length || !cheeses.length) return;

    const pool = [...meats, ...veggies];
    const pickedToppings = pool
      .filter(() => Math.random() > 0.65)
      .slice(0, 4)
      .map((item) => ({
        slug: item.slug,
        intensity: (Math.random() > 0.72 ? 'extra' : 'regular') as 'regular' | 'extra',
      }));

    updateConfig(() => ({
      ...DEFAULT_PIZZA,
      size: (['small', 'medium', 'large', 'xlarge'] as PizzaSize[])[Math.floor(Math.random() * 4)],
      crustSlug: crusts[Math.floor(Math.random() * crusts.length)].slug,
      crustFinishSlug: finishes.length ? finishes[Math.floor(Math.random() * finishes.length)].slug : 'finish-classic',
      sauceSlug: sauces[Math.floor(Math.random() * sauces.length)].slug,
      cheeseSlug: cheeses[Math.floor(Math.random() * cheeses.length)].slug,
      extraCheese: Math.random() > 0.6,
      cheeseLevel: Math.random() > 0.6 ? 'extra' : 'regular',
      distributionMode: 'whole',
      halfAndHalf: false,
      leftToppings: pickedToppings.length ? pickedToppings : [{ slug: 'pepperoni', intensity: 'regular' }],
    }));
  };

  const distMode: PizzaDistributionMode = config.distributionMode ?? (config.halfAndHalf ? 'half' : 'whole');

  const setDistributionMode = (mode: PizzaDistributionMode) => {
    updateConfig((prev) => {
      const nextQuarters = prev.quarters ?? { q1: [], q2: [], q3: [], q4: [] };
      const seedCopy = prev.leftToppings.length ? [...prev.leftToppings] : [];
      return {
        ...prev,
        distributionMode: mode,
        halfAndHalf: mode === 'half',
        rightToppings: mode === 'half' && prev.rightToppings.length === 0 ? seedCopy : prev.rightToppings,
        quarters:
          mode === 'quarter' &&
          nextQuarters.q1.length === 0 &&
          nextQuarters.q2.length === 0 &&
          nextQuarters.q3.length === 0 &&
          nextQuarters.q4.length === 0
            ? { q1: seedCopy, q2: seedCopy, q3: [], q4: [] }
            : nextQuarters,
      };
    });
  };

  const activeList = useMemo(() => {
    if (distMode === 'quarter') {
      return config.quarters?.[activeQuarter] ?? [];
    }
    if (distMode === 'half' && activeHalf === 'right') {
      return config.rightToppings;
    }
    return config.leftToppings;
  }, [config, distMode, activeHalf, activeQuarter]);

  const toggleTopping = (slug: string) => {
    updateConfig((prev) => {
      const currentMode = prev.distributionMode ?? (prev.halfAndHalf ? 'half' : 'whole');
      if (currentMode === 'quarter') {
        const qs = prev.quarters ?? { q1: [], q2: [], q3: [], q4: [] };
        const list = qs[activeQuarter] ?? [];
        const existing = list.find((item) => item.slug === slug);
        const nextList = !existing
          ? [...list, { slug, intensity: 'regular' as const }]
          : existing.intensity === 'regular'
            ? list.map((item) => (item.slug === slug ? { ...item, intensity: 'extra' as const } : item))
            : list.filter((item) => item.slug !== slug);
        return { ...prev, quarters: { ...qs, [activeQuarter]: nextList } };
      }

      const targetKey = currentMode === 'half' && activeHalf === 'right' ? 'rightToppings' : 'leftToppings';
      const list = prev[targetKey];
      const existing = list.find((item) => item.slug === slug);
      const nextList = !existing
        ? [...list, { slug, intensity: 'regular' as const }]
        : existing.intensity === 'regular'
          ? list.map((item) => (item.slug === slug ? { ...item, intensity: 'extra' as const } : item))
          : list.filter((item) => item.slug !== slug);
      return { ...prev, [targetKey]: nextList };
    });
  };

  const toggleSeasoning = (slug: string) => {
    updateConfig((prev) => {
      const curr = prev.seasonings ?? [];
      return {
        ...prev,
        seasonings: curr.includes(slug) ? curr.filter((x) => x !== slug) : [...curr, slug],
      };
    });
  };

  const handleSaveCreation = async () => {
    if (!creationName.trim()) {
      pushToast(lang === 'ar' ? 'يرجى إدخال اسم التصميم' : 'Please name your pizza first', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/custom-creations', {
        method: 'POST',
        body: JSON.stringify({ studioType: 'pizza', name: creationName.trim(), config }),
      });
      pushToast(lang === 'ar' ? 'تم حفظ البيتزا بنجاح' : 'Pizza recipe saved!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishCommunity = async () => {
    if (!user) {
      pushToast(lang === 'ar' ? 'سجّل الدخول لنشر إبداعك في المجتمع' : 'Sign in to publish to the BiteCraft Community', 'info');
      await signInWithGoogle();
      return;
    }
    if (!creationName.trim()) {
      pushToast(lang === 'ar' ? 'أدخل اسماً لإبداعك' : 'Please enter a creation title', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/community', {
        method: 'POST',
        body: JSON.stringify({
          studioType: 'pizza',
          title: creationName.trim(),
          description: `${config.size} stone-oven pizza (${distMode}) crafted in 3D Studio`,
          config,
        }),
      });
      pushToast(lang === 'ar' ? 'تم نشر البيتزا في المجتمع!' : 'Published to BiteCraft Community!', 'success');
      navigate('/community');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async () => {
    if (!validation.valid || livePricing.unavailableSlugs.length > 0) {
      pushToast(validation.error || 'Some selected toppings are unavailable', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addCustomToCart('custom_pizza', creationName.trim() || 'Custom Pizza', config);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSnapshot = () => {
    const dataUrl = viewerRef.current?.captureSnapshotDataUrl();
    if (!dataUrl) {
      pushToast('3D Snapshot ready in 3D mode only', 'info');
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${(creationName || 'bitecraft-pizza').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
    pushToast(lang === 'ar' ? 'تم حفظ صورة البيتزا!' : 'Pizza studio snapshot downloaded!', 'success');
  };

  const summaryLine = useMemo(() => {
    const crust = ingredientBySlug.get(config.crustSlug);
    const sauce = ingredientBySlug.get(config.sauceSlug);
    const cheese = ingredientBySlug.get(config.cheeseSlug);
    const topNames = config.leftToppings.slice(0, 3).map((tp) => {
      const m = ingredientBySlug.get(tp.slug);
      return m ? (lang === 'ar' ? m.nameAr : m.nameEn) : tp.slug;
    });
    return [
      crust ? (lang === 'ar' ? crust.nameAr : crust.nameEn) : null,
      sauce ? (lang === 'ar' ? sauce.nameAr : sauce.nameEn) : null,
      cheese ? (lang === 'ar' ? cheese.nameAr : cheese.nameEn) : null,
      ...topNames,
    ]
      .filter(Boolean)
      .join(', ');
  }, [config, ingredientBySlug, lang]);

  const showSection = (k: typeof activeTab) => activeTab === 'all' || activeTab === k;

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-[#1A0F0A] text-[#FFF3DF] pb-20 md:pb-8">
      <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 space-y-4">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-[#5A3922] bg-[#24150E] px-4 py-2.5">
            <img
              src="/src/assets/images/product_artisan_pizza_1796732724126.jpg"
              alt="Pizza Studio"
              className="h-9 w-9 rounded-xl object-cover border border-[#FFC64A]/40"
            />
            <div>
              <h1 className="font-display text-base font-bold text-[#FFF3DF] sm:text-lg">{t.studio.pizzaTitle}</h1>
              <p className="text-[11px] text-[#FFF3DF]/65">
                {lang === 'ar' ? 'صمّم بيتزا الفرن الحجري ثلاثية الأبعاد' : 'Create Your Wood-Fired Masterpiece'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-[#5A3922] bg-[#24150E] p-1">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                  viewMode === '3d' ? 'bg-[#3C2518] text-[#FFF3DF]' : 'text-[#FFF3DF]/65'
                }`}
              >
                <Box className="h-3.5 w-3.5 text-[#FFC64A]" />
                <span>3D</span>
              </button>
              <button
                type="button"
                onClick={() => setArOpen(true)}
                data-testid="pizza-ar-switch"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-3 text-xs font-bold text-[#292522] hover:brightness-95"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>AR · Made with AR</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
              className="h-10 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFF3DF]/85"
            >
              {viewMode === '3d' ? '2D Top' : '3D Stage'}
            </button>

            <button
              type="button"
              onClick={() =>
                setLightingPreset((p) => (p === 'warmOven' ? 'studioDaylight' : p === 'studioDaylight' ? 'dramatic' : 'warmOven'))
              }
              aria-label="Cycle Lighting"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFC64A]"
            >
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden sm:inline capitalize">{lightingPreset}</span>
            </button>

            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              aria-label={t.studio.undo}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#5A3922] bg-[#24150E] text-[#FFF3DF] disabled:opacity-35"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0}
              aria-label={t.studio.redo}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#5A3922] bg-[#24150E] text-[#FFF3DF] disabled:opacity-35"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFF3DF]"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#F15A3B]" />
              <span>{t.studio.randomize}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="h-10 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFF3DF]/75"
            >
              {t.studio.reset}
            </button>
          </div>
        </div>

        {/* Main Studio Grid */}
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Left: Photorealistic 3D Viewport + Controls + Bottom Action Bar */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className="relative h-[400px] sm:h-[520px] w-full overflow-hidden rounded-3xl border border-[#5A3922] bg-gradient-to-b from-[#2A1910] via-[#1E120C] to-[#140B07]"
              data-studio-type="pizza"
              data-price-minor={livePricing.totalMinor}
              data-size={config.size}
              data-distribution-mode={distMode}
            >
              <img
                src="/src/assets/images/studio_culinary_backdrop_1796764855730.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
              />

              {viewMode === '3d' ? (
                <div className="relative z-10 h-full w-full">
                  <ThreePizzaViewer
                    ref={viewerRef}
                    config={config}
                    ingredientBySlug={ingredientBySlug}
                    exploded={exploded}
                    lightingPreset={lightingPreset}
                    onWebglError={() => setViewMode('2d')}
                  />
                </div>
              ) : (
                <div className="relative z-10 flex h-full w-full flex-col items-center justify-center p-6">
                  <div
                    className="relative flex h-64 w-64 items-center justify-center rounded-full border-[14px] shadow-inner"
                    style={{
                      borderColor: ingredientBySlug.get(config.crustSlug)?.colorHex || '#D89B56',
                      backgroundColor: ingredientBySlug.get(config.sauceSlug)?.colorHex || '#C92B1E',
                    }}
                  >
                    <div
                      className="h-52 w-52 rounded-full flex flex-wrap items-center justify-center gap-1.5 p-4 text-center"
                      style={{ backgroundColor: ingredientBySlug.get(config.cheeseSlug)?.colorHex || '#FFF0C6' }}
                    >
                      {activeList.map((tp) => (
                        <span
                          key={tp.slug}
                          className="rounded px-2 py-0.5 text-[11px] font-bold text-[#FFF3DF]"
                          style={{ backgroundColor: ingredientBySlug.get(tp.slug)?.colorHex || '#B92922' }}
                        >
                          {lang === 'ar' ? ingredientBySlug.get(tp.slug)?.nameAr : ingredientBySlug.get(tp.slug)?.nameEn}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Left Floating Camera Controls */}
              {viewMode === '3d' && (
                <div className="absolute start-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => viewerRef.current?.resetCamera()}
                    aria-label="Reset camera view"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewerRef.current?.zoomIn()}
                    aria-label="Zoom in"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewerRef.current?.zoomOut()}
                    aria-label="Zoom out"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExploded((e) => !e)}
                    aria-pressed={exploded}
                    aria-label={t.studio.exploded}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                      exploded ? 'border-[#F15A3B] bg-[#F15A3B] text-[#292522]' : 'border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF]'
                    }`}
                  >
                    <Layers className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSnapshot}
                    aria-label="Capture Pizza Snapshot"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Camera Angle Presets */}
              {viewMode === '3d' && (
                <div className="absolute end-3 top-3 z-20 flex items-center gap-1 rounded-xl border border-[#5A3922] bg-[#24150E]/95 p-1 text-[11px]">
                  {(['hero', 'top', 'closeup', 'side'] as CameraPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => viewerRef.current?.setCameraPreset(preset)}
                      className="rounded-lg px-2 py-1 font-semibold capitalize text-[#FFF3DF]/80 hover:bg-[#3C2518] hover:text-[#FFC64A]"
                    >
                      {preset === 'closeup' ? 'Macro' : preset}
                    </button>
                  ))}
                </div>
              )}

              {/* AI Chef Trigger */}
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent('bitecraft:open-aichef', { detail: { studioType: 'pizza' } }))
                }
                data-testid="pizza-studio-ai-chef-trigger"
                className="absolute bottom-3 start-3 z-20 flex items-center gap-2.5 rounded-2xl border border-[#6E492D] bg-[#24150E]/95 p-1.5 pe-3 text-start shadow-lg hover:border-[#FFC64A]"
              >
                <img
                  src="/src/assets/images/ai_chef_avatar_1796764855272.jpg"
                  alt="BiteCraft AI Chef"
                  className="h-9 w-9 rounded-xl object-cover border border-[#FFC64A]/40"
                />
                <div className="hidden sm:block">
                  <div className="text-[11px] font-bold text-[#FFC64A]">BiteCraft AI Chef</div>
                  <div className="text-[10px] text-[#FFF3DF]/70">
                    {lang === 'ar' ? 'اطلب وصفة شيف' : 'Suggest a recipe'}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#F15A3B]" />
              </button>

              {viewMode === '3d' && (
                <div className="pointer-events-none absolute bottom-3 end-3 z-20 hidden sm:flex items-center gap-1.5 rounded-lg border border-[#5A3922] bg-[#24150E]/90 px-2.5 py-1 text-[11px] text-[#FFF3DF]/75">
                  <Eye className="h-3 w-3 text-[#FFC64A]" />
                  <span>{t.studio.rotateHint}</span>
                </div>
              )}
            </div>

            {/* Bottom Summary Bar */}
            <div className="rounded-3xl border border-[#5A3922] bg-[#24150E] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#FFF3DF]/10 pb-3.5">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <label htmlFor="pizza-creation-name" className="sr-only">
                      {t.studio.creationName}
                    </label>
                    <input
                      id="pizza-creation-name"
                      type="text"
                      value={creationName}
                      onChange={(e) => setCreationName(e.target.value)}
                      className="w-full bg-transparent font-display text-xl font-bold text-[#FFF3DF] focus:outline-none border-b border-transparent focus:border-[#FFC64A]"
                    />
                    <Pencil className="h-4 w-4 shrink-0 text-[#FFF3DF]/45" />
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-[#FFF3DF]/65">{summaryLine}</p>
                </div>

                <div>
                  <div className="font-mono-num text-2xl font-extrabold text-[#FFC64A]" data-testid="pizza-live-price">
                    {formatEgp(livePricing.totalMinor, lang)}
                  </div>
                  <div className="flex items-center justify-end gap-1 text-xs font-semibold text-[#88C08D]">
                    <Flame className="h-3.5 w-3.5 text-[#F15A3B]" />
                    <span>{livePricing.calories} kcal</span>
                  </div>
                </div>
              </div>

              {livePricing.allergens.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#FFC64A]/25 bg-[#1B100B] px-3 py-2 text-xs text-[#FFF3DF]/85">
                  <AlertTriangle className="h-3.5 w-3.5 text-[#FFC64A] shrink-0" />
                  <span className="font-semibold text-[#FFC64A]">{t.product.allergens}:</span>
                  <span>{livePricing.allergens.join(' · ')}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveCreation}
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#5A3922] bg-[#1B100B] px-4 text-xs font-semibold text-[#FFF3DF] hover:border-[#FFC64A]"
                >
                  <Bookmark className="h-4 w-4 text-[#FFC64A]" />
                  <span>{t.studio.saveCreation}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePublishCommunity}
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#5A3922] bg-[#1B100B] px-4 text-xs font-semibold text-[#FFF3DF] hover:border-[#F15A3B]"
                >
                  <Share2 className="h-4 w-4 text-[#F15A3B]" />
                  <span>{t.studio.publishCommunity}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={submitting || livePricing.unavailableSlugs.length > 0}
                  data-testid="pizza-add-to-cart"
                  className="ms-auto flex h-11 flex-1 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#FFC64A] px-5 text-sm font-extrabold text-[#292522] transition hover:brightness-95 disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {t.studio.addToCart} · {formatEgp(livePricing.totalMinor, lang)}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Extensive Pizza Configurator */}
          <div className="lg:col-span-5 rounded-3xl border border-[#5A3922] bg-[#24150E] p-4 sm:p-5 space-y-4 lg:max-h-[760px] lg:overflow-y-auto">
            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#FFF3DF]/10 pb-3">
              {(
                [
                  { id: 'all', en: 'All', ar: 'الكل' },
                  { id: 'crusts', en: 'Dough (10)', ar: 'العجينة' },
                  { id: 'sauce', en: 'Sauce (10)', ar: 'الصلصة' },
                  { id: 'cheese', en: 'Cheese (14)', ar: 'الأجبان' },
                  { id: 'meats', en: 'Meats (13)', ar: 'اللحوم' },
                  { id: 'veggies', en: 'Veggies (21)', ar: 'الخضار' },
                  { id: 'premium', en: 'Premium (12)', ar: 'فاخرة' },
                  { id: 'seasonings', en: 'Seasonings (6)', ar: 'التوابل' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id ? 'bg-[#F15A3B] text-[#292522] font-bold' : 'bg-[#1B100B] text-[#FFF3DF]/75'
                  }`}
                >
                  {lang === 'ar' ? tab.ar : tab.en}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="h-96 animate-pulse rounded-2xl bg-[#1B100B]" />
            ) : (
              <div className="space-y-5">
                {/* Pizza Sizes (10" - 18") */}
                {activeTab === 'all' && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {t.studio.size}
                    </h2>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(['small', 'medium', 'large', 'xlarge', 'family'] as PizzaSize[]).map((sz) => {
                        const meta = PIZZA_SIZE_META[sz];
                        const active = config.size === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updateConfig((p) => ({ ...p, size: sz }))}
                            className={`rounded-xl border p-2 text-center transition ${
                              active ? 'border-[#F15A3B] bg-[#3A1F12] ring-1 ring-[#F15A3B]' : 'border-[#5A3922] bg-[#1B100B]'
                            }`}
                          >
                            <div className="font-mono-num text-xs font-bold text-[#FFF3DF]">{meta.inches}</div>
                            <div className="text-[10px] text-[#FFF3DF]/75 truncate">
                              {lang === 'ar' ? meta.labelAr : meta.labelEn}
                            </div>
                            <div className="font-mono-num text-[10px] text-[#FFC64A]">
                              {Math.round(PIZZA_SIZE_BASE_MINOR[sz] / 100)} EGP
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Dough & Crust + Crust Finish */}
                {showSection('crusts') && (
                  <section className="space-y-3">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {lang === 'ar' ? 'العجينة وحواف الخبز' : 'Dough & Crust Style'}
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('crusts') || []).map((ing) => (
                        <button
                          key={ing.slug}
                          type="button"
                          disabled={!ing.isAvailable || ing.stockQty <= 0}
                          onClick={() => updateConfig((p) => ({ ...p, crustSlug: ing.slug }))}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                            config.crustSlug === ing.slug ? 'border-[#F15A3B] bg-[#3A1F12]' : 'border-[#5A3922] bg-[#1B100B]'
                          } disabled:opacity-40`}
                        >
                          <span className="font-semibold text-[#FFF3DF] truncate">
                            {lang === 'ar' ? ing.nameAr : ing.nameEn}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#FFC64A] shrink-0">
                            {ing.extraPriceMinor > 0 ? `+${Math.round(ing.extraPriceMinor / 100)}` : 'Incl.'}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFF3DF]/70">
                        {lang === 'ar' ? 'لمسة الأطراف' : 'Crust Edge Finish'}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(groupedIngredients.get('crust-finishes') || []).map((ing) => (
                          <button
                            key={ing.slug}
                            type="button"
                            onClick={() => updateConfig((p) => ({ ...p, crustFinishSlug: ing.slug }))}
                            className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                              config.crustFinishSlug === ing.slug
                                ? 'border-[#FFC64A] bg-[#3A2811] text-[#FFC64A]'
                                : 'border-[#5A3922] bg-[#1B100B] text-[#FFF3DF]/80'
                            }`}
                          >
                            {lang === 'ar' ? ing.nameAr : ing.nameEn}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {/* Base Sauces + Sauce Quantity */}
                {showSection('sauce') && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                        {t.studio.sauce}
                      </h2>
                      <div className="inline-flex rounded-lg border border-[#5A3922] bg-[#1B100B] p-0.5 text-[10px]">
                        {(['light', 'regular', 'extra'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => updateConfig((p) => ({ ...p, sauceLevel: lvl }))}
                            className={`rounded-md px-2 py-0.5 font-semibold capitalize ${
                              (config.sauceLevel ?? 'regular') === lvl ? 'bg-[#F15A3B] text-[#292522]' : 'text-[#FFF3DF]/70'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('pizza-sauces') || []).map((ing) => (
                        <button
                          key={ing.slug}
                          type="button"
                          disabled={!ing.isAvailable || ing.stockQty <= 0}
                          onClick={() => updateConfig((p) => ({ ...p, sauceSlug: ing.slug }))}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                            config.sauceSlug === ing.slug ? 'border-[#F15A3B] bg-[#3A1F12]' : 'border-[#5A3922] bg-[#1B100B]'
                          } disabled:opacity-40`}
                        >
                          <span className="flex items-center gap-2 font-semibold text-[#FFF3DF] min-w-0">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                              style={{ backgroundColor: ing.colorHex }}
                            />
                            <span className="truncate">{lang === 'ar' ? ing.nameAr : ing.nameEn}</span>
                          </span>
                          <span className="font-mono-num text-[10px] text-[#FFC64A] shrink-0">
                            {ing.extraPriceMinor > 0 ? `+${Math.round(ing.extraPriceMinor / 100)}` : 'Incl.'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Cheese Blend + Level */}
                {showSection('cheese') && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                        {t.studio.cheese}
                      </h2>
                      <div className="inline-flex rounded-lg border border-[#5A3922] bg-[#1B100B] p-0.5 text-[10px]">
                        {(['regular', 'extra', 'double'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() =>
                              updateConfig((p) => ({ ...p, cheeseLevel: lvl, extraCheese: lvl !== 'regular' }))
                            }
                            className={`rounded-md px-2 py-0.5 font-semibold capitalize ${
                              (config.cheeseLevel ?? 'regular') === lvl ? 'bg-[#FFC64A] text-[#292522]' : 'text-[#FFF3DF]/70'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('pizza-cheeses') || []).map((ing) => (
                        <button
                          key={ing.slug}
                          type="button"
                          disabled={!ing.isAvailable || ing.stockQty <= 0}
                          onClick={() => updateConfig((p) => ({ ...p, cheeseSlug: ing.slug }))}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                            config.cheeseSlug === ing.slug ? 'border-[#FFC64A] bg-[#3A2811]' : 'border-[#5A3922] bg-[#1B100B]'
                          } disabled:opacity-40`}
                        >
                          <span className="flex items-center gap-2 font-semibold text-[#FFF3DF] min-w-0">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded border border-white/25"
                              style={{ backgroundColor: ing.colorHex }}
                            />
                            <span className="truncate">{lang === 'ar' ? ing.nameAr : ing.nameEn}</span>
                          </span>
                          <span className="font-mono-num text-[10px] text-[#FFC64A] shrink-0">
                            {ing.extraPriceMinor > 0 ? `+${Math.round(ing.extraPriceMinor / 100)}` : 'Incl.'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Topping Zone Selector Bar (Whole / Half & Half / Quarter) */}
                {(showSection('meats') || showSection('veggies') || showSection('premium')) && (
                  <section className="rounded-2xl border border-[#5A3922] bg-[#1B100B] p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                        {lang === 'ar' ? 'توزيع الإضافات' : 'Topping Placement'}
                      </span>
                      <div className="inline-flex rounded-lg border border-[#5A3922] bg-[#24150E] p-0.5 text-[11px]">
                        {(
                          [
                            { id: 'whole', en: 'Whole', ar: 'كاملة' },
                            { id: 'half', en: 'Half & Half', ar: 'نصفين' },
                            { id: 'quarter', en: 'Quarter (4)', ar: 'أرباع' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setDistributionMode(m.id)}
                            className={`rounded-md px-2.5 py-1 font-bold ${
                              distMode === m.id ? 'bg-[#F15A3B] text-[#292522]' : 'text-[#FFF3DF]/70'
                            }`}
                          >
                            {lang === 'ar' ? m.ar : m.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    {distMode === 'half' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveHalf('left')}
                          className={`rounded-lg py-1.5 text-xs font-bold ${
                            activeHalf === 'left' ? 'bg-[#FFC64A] text-[#292522]' : 'border border-[#5A3922] text-[#FFF3DF]/75'
                          }`}
                        >
                          {t.studio.leftHalf} ({config.leftToppings.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveHalf('right')}
                          className={`rounded-lg py-1.5 text-xs font-bold ${
                            activeHalf === 'right' ? 'bg-[#FFC64A] text-[#292522]' : 'border border-[#5A3922] text-[#FFF3DF]/75'
                          }`}
                        >
                          {t.studio.rightHalf} ({config.rightToppings.length})
                        </button>
                      </div>
                    )}

                    {distMode === 'quarter' && (
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['q1', 'q2', 'q3', 'q4'] as PizzaQuarterKey[]).map((qk, idx) => (
                          <button
                            key={qk}
                            type="button"
                            onClick={() => setActiveQuarter(qk)}
                            className={`rounded-lg py-1.5 text-xs font-bold ${
                              activeQuarter === qk ? 'bg-[#FFC64A] text-[#292522]' : 'border border-[#5A3922] text-[#FFF3DF]/75'
                            }`}
                          >
                            Q{idx + 1} ({config.quarters?.[qk]?.length ?? 0})
                          </button>
                        ))}
                      </div>
                    )}

                    <p className="text-[11px] text-[#FFF3DF]/60">
                      {lang === 'ar'
                        ? 'انقر للإضافة · انقر ثانية لـ 2x إضافي · انقر ثالثة للإزالة'
                        : 'Click to add · click again for 2x Extra · third click removes'}
                    </p>
                  </section>
                )}

                {/* Meats & Seafood */}
                {showSection('meats') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {lang === 'ar' ? 'اللحوم والمأكولات البحرية' : 'Meats & Seafood'}
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('pizza-meats') || []).map((ing) => {
                        const match = activeList.find((x) => x.slug === ing.slug);
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            disabled={!ing.isAvailable || ing.stockQty <= 0}
                            onClick={() => toggleTopping(ing.slug)}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                              match
                                ? match.intensity === 'extra'
                                  ? 'border-[#F15A3B] bg-[#3A1F12]'
                                  : 'border-[#88C08D] bg-[#1D2B1B]'
                                : 'border-[#5A3922] bg-[#1B100B]'
                            } disabled:opacity-40`}
                          >
                            <span className="flex items-center gap-2 font-semibold text-[#FFF3DF] min-w-0">
                              <span
                                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                                style={{ backgroundColor: ing.colorHex }}
                              />
                              <span className="truncate">{lang === 'ar' ? ing.nameAr : ing.nameEn}</span>
                              {match && (
                                <span className="font-mono-num text-[10px] font-extrabold text-[#FFC64A]">
                                  {match.intensity === 'extra' ? '2x' : '1x'}
                                </span>
                              )}
                            </span>
                            <span className="font-mono-num text-[10px] text-[#FFC64A] shrink-0">
                              +{Math.round(ing.extraPriceMinor / 100)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Farm Vegetables */}
                {showSection('veggies') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {lang === 'ar' ? 'الخضروات الطازجة' : 'Farm Vegetables'}
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('pizza-veggies') || []).map((ing) => {
                        const match = activeList.find((x) => x.slug === ing.slug);
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            disabled={!ing.isAvailable || ing.stockQty <= 0}
                            onClick={() => toggleTopping(ing.slug)}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                              match
                                ? match.intensity === 'extra'
                                  ? 'border-[#F15A3B] bg-[#3A1F12]'
                                  : 'border-[#88C08D] bg-[#1D2B1B]'
                                : 'border-[#5A3922] bg-[#1B100B]'
                            } disabled:opacity-40`}
                          >
                            <span className="flex items-center gap-2 font-semibold text-[#FFF3DF] min-w-0">
                              <span
                                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                                style={{ backgroundColor: ing.colorHex }}
                              />
                              <span className="truncate">{lang === 'ar' ? ing.nameAr : ing.nameEn}</span>
                              {match && (
                                <span className="font-mono-num text-[10px] font-extrabold text-[#FFC64A]">
                                  {match.intensity === 'extra' ? '2x' : '1x'}
                                </span>
                              )}
                            </span>
                            <span className="font-mono-num text-[10px] text-[#FFC64A] shrink-0">
                              +{Math.round(ing.extraPriceMinor / 100)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Premium & Glazes */}
                {showSection('premium') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {lang === 'ar' ? 'إضافات الشيف الفاخرة' : 'Premium Ingredients & Glazes'}
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('pizza-premium') || []).map((ing) => {
                        const match = activeList.find((x) => x.slug === ing.slug);
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            disabled={!ing.isAvailable || ing.stockQty <= 0}
                            onClick={() => toggleTopping(ing.slug)}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                              match ? 'border-[#FFC64A] bg-[#3A2811]' : 'border-[#5A3922] bg-[#1B100B]'
                            } disabled:opacity-40`}
                          >
                            <span className="flex items-center gap-2 font-semibold text-[#FFF3DF] min-w-0">
                              {match && <Check className="h-3.5 w-3.5 text-[#FFC64A] shrink-0" />}
                              <span className="truncate">{lang === 'ar' ? ing.nameAr : ing.nameEn}</span>
                            </span>
                            <span className="font-mono-num text-[10px] text-[#FFC64A] shrink-0">
                              +{Math.round(ing.extraPriceMinor / 100)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Final Seasonings */}
                {showSection('seasonings') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {lang === 'ar' ? 'التوابل النهائية' : 'Final Seasonings'}
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {(groupedIngredients.get('pizza-seasonings') || []).map((ing) => {
                        const selected = (config.seasonings ?? []).includes(ing.slug);
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            onClick={() => toggleSeasoning(ing.slug)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                              selected
                                ? 'border-[#88C08D] bg-[#1D2B1B] text-[#FFF3DF]'
                                : 'border-[#5A3922] bg-[#1B100B] text-[#FFF3DF]/75'
                            }`}
                          >
                            {selected ? '✓ ' : '+ '}
                            {lang === 'ar' ? ing.nameAr : ing.nameEn}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Made with AR Modal */}
      <MadeWithArModal
        isOpen={arOpen}
        onClose={() => setArOpen(false)}
        title={creationName}
        studioType="pizza"
        config={config}
        priceMinor={livePricing.totalMinor}
        calories={livePricing.calories}
        allergens={livePricing.allergens}
        exportGlb={() => {
          if (!viewerRef.current) {
            return Promise.reject(
              new Error(
                lang === 'ar'
                  ? 'يرجى تفعيل وضع العرض ثلاثي الأبعاد لتصدير مجسم GLB.'
                  : 'Switch to 3D stage view to package the .GLB model.',
              ),
            );
          }
          return viewerRef.current.exportGlbBlob();
        }}
      />
    </div>
  );
}
