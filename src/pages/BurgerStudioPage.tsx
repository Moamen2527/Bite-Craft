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
  Heart,
  Layers,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Share2,
  ShoppingBag,
  Shuffle,
  Smartphone,
  Sparkles,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MadeWithArModal } from '../components/MadeWithArModal';
import { getIngredientPhotoThumbnail } from '../components/studio3d/ingredientThumbnails';
import type { CameraPreset, LightingPreset, StudioIngredientMeta, StudioViewerHandle } from '../components/studio3d/types';
import { ThreeBurgerViewer } from '../components/ThreeBurgerViewer';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { detectArSupport } from '../lib/arSupport';
import {
  BURGER_LIMITS,
  BURGER_SIZE_META,
  type BurgerConfig,
  type BurgerSize,
  calculateBurgerPriceMinor,
  formatEgp,
  normalizeBurgerConfig,
  type StudioIngredientOption,
  validateBurgerConfig,
} from '../lib/pricing';

interface ApiIngredient extends StudioIngredientMeta {
  id: number;
  groupId: number;
  studioType: string;
  extraPriceMinor: number;
  calories: number;
  descriptionEn?: string;
  descriptionAr?: string;
  maxQty?: number;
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

const DEFAULT_BURGER: BurgerConfig = {
  size: 'regular',
  bunSlug: 'brioche-bun',
  patties: [{ slug: 'beef-patty' }],
  cheeses: ['cheddar'],
  toppings: [
    { slug: 'lettuce', qty: 1 },
    { slug: 'tomato', qty: 1 },
    { slug: 'pickles', qty: 1 },
  ],
  sauces: ['craft-sauce'],
  extras: [],
};

export function BurgerStudioPage() {
  const { lang, t, user, studioDraft, setStudioDraft, addCustomToCart, pushToast, signInWithGoogle, navigate, currentPath } =
    useApp();

  const viewerRef = useRef<StudioViewerHandle | null>(null);
  const [groups, setGroups] = useState<ApiGroup[]>([]);
  const [ingredients, setIngredients] = useState<ApiIngredient[]>([]);
  const [loading, setLoading] = useState(true);

  const [config, setConfig] = useState<BurgerConfig>(() =>
    studioDraft?.studioType === 'burger' ? normalizeBurgerConfig(studioDraft.config) : DEFAULT_BURGER,
  );
  const [creationName, setCreationName] = useState<string>(() =>
    studioDraft?.studioType === 'burger' ? studioDraft.name : 'Ultimate Craft Burger',
  );
  const [history, setHistory] = useState<BurgerConfig[]>([]);
  const [future, setFuture] = useState<BurgerConfig[]>([]);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [arSupported, setArSupported] = useState(false);
  const [arOpen, setArOpen] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('warmOven');
  const [activeTab, setActiveTab] = useState<'all' | 'buns' | 'patties' | 'cheeses' | 'toppings' | 'sauces' | 'extras'>('all');
  const [submitting, setSubmitting] = useState(false);
  const [favoriteKeys, setFavoriteKeys] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    detectArSupport().then((supported) => {
      if (mounted) setArSupported(supported);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      const storageKey = `bitecraft_favorite_burgers_${user?.id ?? 'guest'}`;
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFavoriteKeys(parsed.filter((x): x is string => typeof x === 'string'));
      }
    } catch {
      // Ignore storage errors
    }
  }, [user?.id]);

  // Hydrate from studioDraft (AI Chef or Community Remix)
  useEffect(() => {
    if (studioDraft?.studioType === 'burger') {
      setConfig(normalizeBurgerConfig(studioDraft.config));
      setCreationName(studioDraft.name);
      setStudioDraft(null);
    }
  }, [studioDraft, setStudioDraft]);

  // Hydrate shared AR snapshot if ?ar=token
  useEffect(() => {
    const token = new URLSearchParams(currentPath.split('?')[1] || '').get('ar');
    if (!token) return;
    apiFetch<{ model: { studioType: string; title: string; configSnapshot: unknown } }>(`/api/ar-models/${encodeURIComponent(token)}`)
      .then((res) => {
        if (res.model?.studioType === 'burger') {
          setConfig(normalizeBurgerConfig(res.model.configSnapshot));
          setCreationName(res.model.title || 'Shared AR Burger');
          pushToast(lang === 'ar' ? 'تم تحميل وصفة الواقع المعزز!' : 'Loaded shared AR burger blueprint!', 'success');
        }
      })
      .catch(() => null);
  }, [currentPath, lang, pushToast]);

  useEffect(() => {
    apiFetch<{ groups: ApiGroup[]; ingredients: ApiIngredient[] }>('/api/ingredients?studioType=burger')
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
      m.set(ing.slug, { ...ing, groupSlug: groupSlugById.get(ing.groupId) || 'toppings' });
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

  const livePricing = useMemo(() => calculateBurgerPriceMinor(config, pricingMap), [config, pricingMap]);
  const validation = useMemo(() => validateBurgerConfig(config), [config]);

  const groupedIngredients = useMemo(() => {
    const byGroup = new Map<string, ApiIngredient[]>();
    for (const ing of ingredients) {
      const gSlug = groupSlugById.get(ing.groupId) || 'toppings';
      const arr = byGroup.get(gSlug) || [];
      arr.push(ing);
      byGroup.set(gSlug, arr);
    }
    return byGroup;
  }, [ingredients, groupSlugById]);

  const configRef = useRef(config);
  configRef.current = config;

  const updateConfig = (updater: (prev: BurgerConfig) => BurgerConfig) => {
    const prev = configRef.current;
    const next = updater(prev);
    const check = validateBurgerConfig(next);
    if (!check.valid) {
      pushToast(check.error || 'Limit reached', 'info');
      return;
    }
    configRef.current = next;
    setHistory((h) => [...h.slice(-19), prev]);
    setFuture([]);
    setConfig(next);
  };

  const handleSizeChange = (sz: BurgerSize) => {
    updateConfig((prev) => {
      let nextPatties = [...prev.patties];
      if (sz === 'double' && nextPatties.length < 2) {
        nextPatties = [nextPatties[0] || { slug: 'beef-patty' }, nextPatties[0] || { slug: 'beef-patty' }];
      } else if (sz === 'triple' && nextPatties.length < 3) {
        const base = nextPatties[0] || { slug: 'beef-patty' };
        while (nextPatties.length < 3) nextPatties.push({ ...base });
      }
      return { ...prev, size: sz, patties: nextPatties };
    });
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
    setConfig(DEFAULT_BURGER);
    viewerRef.current?.resetCamera();
  };

  const handleRandomize = () => {
    const pickAvail = (slug: string) =>
      (groupedIngredients.get(slug) || []).filter((i) => i.isAvailable && i.stockQty > 0);
    const buns = pickAvail('buns');
    const patties = pickAvail('patties');
    const cheeses = pickAvail('cheeses');
    const toppings = pickAvail('toppings');
    const sauces = pickAvail('sauces');
    const extras = pickAvail('extras');
    if (!buns.length || !patties.length) return;

    const pattyCount = 1 + Math.floor(Math.random() * 2);
    const chosenPatties = Array.from({ length: pattyCount }, () => ({
      slug: patties[Math.floor(Math.random() * patties.length)].slug,
    }));
    const chosenCheeses = cheeses.length ? [cheeses[Math.floor(Math.random() * cheeses.length)].slug] : [];
    const chosenToppings = toppings
      .filter(() => Math.random() > 0.55)
      .slice(0, 4)
      .map((item) => ({ slug: item.slug, qty: 1 }));
    const chosenSauces = sauces.length ? [sauces[Math.floor(Math.random() * sauces.length)].slug] : [];
    const chosenExtras = extras.length && Math.random() > 0.45 ? [{ slug: extras[Math.floor(Math.random() * extras.length)].slug, qty: 1 }] : [];

    updateConfig(() => ({
      size: pattyCount === 2 ? 'double' : Math.random() > 0.5 ? 'large' : 'regular',
      bunSlug: buns[Math.floor(Math.random() * buns.length)].slug,
      patties: chosenPatties,
      cheeses: chosenCheeses,
      toppings: chosenToppings,
      sauces: chosenSauces,
      extras: chosenExtras,
    }));
  };

  const currentFavoriteKey = useMemo(() => JSON.stringify(config), [config]);
  const isFavorited = favoriteKeys.includes(currentFavoriteKey);

  const handleToggleFavorite = () => {
    const next = isFavorited
      ? favoriteKeys.filter((k) => k !== currentFavoriteKey)
      : [...favoriteKeys.slice(-29), currentFavoriteKey];
    setFavoriteKeys(next);
    try {
      localStorage.setItem(`bitecraft_favorite_burgers_${user?.id ?? 'guest'}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    pushToast(
      !isFavorited
        ? lang === 'ar'
          ? 'تمت إضافة البرجر إلى المفضلة!'
          : 'Added burger to favorites!'
        : lang === 'ar'
          ? 'تمت إزالة البرجر من المفضلة'
          : 'Removed burger from favorites',
      'success',
    );
  };

  const handleSaveCreation = async () => {
    if (!creationName.trim()) {
      pushToast(lang === 'ar' ? 'يرجى إدخال اسم التصميم' : 'Please name your creation first', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/custom-creations', {
        method: 'POST',
        body: JSON.stringify({ studioType: 'burger', name: creationName.trim(), config }),
      });
      pushToast(lang === 'ar' ? 'تم حفظ الوصفة بنجاح' : 'Creation saved to your account!', 'success');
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
          studioType: 'burger',
          title: creationName.trim(),
          description: `${config.patties.length}x patty ${config.size} craft burger built in 3D Studio`,
          config,
        }),
      });
      pushToast(lang === 'ar' ? 'تم نشر إبداعك في المجتمع!' : 'Published to BiteCraft Community!', 'success');
      navigate('/community');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async () => {
    if (!validation.valid || livePricing.unavailableSlugs.length > 0) {
      pushToast(validation.error || 'Some selected ingredients are out of stock', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addCustomToCart('custom_burger', creationName.trim() || 'Custom Burger', config);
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
    a.download = `${(creationName || 'bitecraft-burger').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
    pushToast(lang === 'ar' ? 'تم حفظ صورة البرجر!' : 'Studio snapshot downloaded!', 'success');
  };

  const toggleCheese = (slug: string) => {
    updateConfig((prev) => {
      const exists = prev.cheeses.includes(slug);
      return {
        ...prev,
        cheeses: exists ? prev.cheeses.filter((c) => c !== slug) : [...prev.cheeses, slug].slice(0, 3),
      };
    });
  };

  const adjustQtyItem = (field: 'toppings' | 'extras', slug: string, delta: number) => {
    updateConfig((prev) => {
      const list = prev[field] ?? [];
      const idx = list.findIndex((item) => item.slug === slug);
      if (idx === -1 && delta > 0) {
        return { ...prev, [field]: [...list, { slug, qty: 1 }] };
      }
      if (idx === -1) return prev;
      const nextQty = list[idx].qty + delta;
      if (nextQty <= 0) {
        return { ...prev, [field]: list.filter((item) => item.slug !== slug) };
      }
      if (nextQty > BURGER_LIMITS.maxQtyPerIngredient) return prev;
      const copy = [...list];
      copy[idx] = { slug, qty: nextQty };
      return { ...prev, [field]: copy };
    });
  };

  const toggleSauce = (slug: string) => {
    updateConfig((prev) => {
      const exists = prev.sauces.includes(slug);
      if (exists) return { ...prev, sauces: prev.sauces.filter((s) => s !== slug) };
      if (prev.sauces.length >= BURGER_LIMITS.maxSauces) return prev;
      return { ...prev, sauces: [...prev.sauces, slug] };
    });
  };

  const ingredientSummaryText = useMemo(() => {
    const names: string[] = [];
    const bun = ingredientBySlug.get(config.bunSlug);
    if (bun) names.push(lang === 'ar' ? bun.nameAr : bun.nameEn);
    config.patties.forEach((p) => {
      const m = ingredientBySlug.get(p.slug);
      if (m) names.push(lang === 'ar' ? m.nameAr : m.nameEn);
    });
    config.cheeses.forEach((c) => {
      const m = ingredientBySlug.get(c);
      if (m) names.push(lang === 'ar' ? m.nameAr : m.nameEn);
    });
    config.toppings.slice(0, 3).forEach((tp) => {
      const m = ingredientBySlug.get(tp.slug);
      if (m) names.push(lang === 'ar' ? m.nameAr : m.nameEn);
    });
    return names.join(', ');
  }, [config, ingredientBySlug, lang]);

  const showSection = (key: typeof activeTab) => activeTab === 'all' || activeTab === key;

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-[#1A0F0A] text-[#FFF3DF] pb-20 md:pb-8">
      <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 space-y-4">
        {/* Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-[#5A3922] bg-[#24150E] px-4 py-2.5">
            <img
              src="/src/assets/images/product_signature_burger_1796732724394.jpg"
              alt="Burger Studio"
              className="h-9 w-9 rounded-xl object-cover border border-[#FFC64A]/40"
            />
            <div>
              <h1 className="font-display text-base font-bold text-[#FFF3DF] sm:text-lg">{t.studio.burgerTitle}</h1>
              <p className="text-[11px] text-[#FFF3DF]/65">
                {lang === 'ar' ? 'صمّم برجرك المثالي ثلاثي الأبعاد' : 'Build Your Photorealistic Craft Burger'}
              </p>
            </div>
          </div>

          {/* Right Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 3D / AR Mode Switch (AR shown only when device supports WebXR/QuickLook/SceneViewer) */}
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
              {arSupported && (
                <button
                  type="button"
                  onClick={() => setArOpen(true)}
                  data-testid="burger-ar-switch"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-3 text-xs font-bold text-[#292522] hover:brightness-95"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>AR</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
              className="h-10 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFF3DF]/85 hover:border-[#FFC64A]"
            >
              {viewMode === '3d' ? '2D Layers' : '3D Stage'}
            </button>

            <button
              type="button"
              onClick={() =>
                setLightingPreset((p) => (p === 'warmOven' ? 'studioDaylight' : p === 'studioDaylight' ? 'dramatic' : 'warmOven'))
              }
              aria-label="Cycle Studio Lighting"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFC64A]"
            >
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden sm:inline capitalize">
                {lightingPreset === 'warmOven' ? 'Warm Oven' : lightingPreset === 'studioDaylight' ? 'Daylight' : 'Dramatic'}
              </span>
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
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFF3DF] hover:border-[#F15A3B]"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#F15A3B]" />
              <span>{t.studio.randomize}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="h-10 rounded-xl border border-[#5A3922] bg-[#24150E] px-3 text-xs font-semibold text-[#FFF3DF]/75 hover:text-[#FFF3DF]"
            >
              {t.studio.reset}
            </button>
          </div>
        </div>

        {/* Main Culinary Studio Grid */}
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Left: Full-Bleed Photorealistic 3D Viewport + Controls + Bottom Summary Bar */}
          <div className="min-w-0 lg:col-span-7 xl:col-span-7 space-y-4">
            <div
              className="relative h-[440px] sm:h-[560px] lg:h-[600px] w-full overflow-hidden rounded-3xl border border-[#5A3922] bg-gradient-to-b from-[#2A1910] via-[#1E120C] to-[#140B07]"
              data-studio-type="burger"
              data-price-minor={livePricing.totalMinor}
              data-patty-count={config.patties.length}
              data-calories={livePricing.calories}
            >
              {/* Softly blurred warm restaurant background behind 3D stage */}
              <img
                src="/src/assets/images/studio_culinary_backdrop_1796764855730.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-35 blur-[3px]"
              />

              {viewMode === '3d' ? (
                <div className="relative z-10 h-full w-full">
                  <ThreeBurgerViewer
                    ref={viewerRef}
                    config={config}
                    ingredientBySlug={ingredientBySlug}
                    exploded={exploded}
                    lightingPreset={lightingPreset}
                    onWebglError={() => setViewMode('2d')}
                  />
                </div>
              ) : (
                <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-2 p-6">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#FFC64A] mb-2">
                    2D Layer Stack Preview
                  </div>
                  <div className="w-60 space-y-1.5 text-center">
                    <div
                      className="mx-auto h-9 w-52 rounded-t-full border border-white/20 flex items-center justify-center text-xs font-bold text-[#FFF3DF]"
                      style={{ backgroundColor: ingredientBySlug.get(config.bunSlug)?.colorHex || '#D88A38' }}
                    >
                      {lang === 'ar' ? ingredientBySlug.get(config.bunSlug)?.nameAr : ingredientBySlug.get(config.bunSlug)?.nameEn}
                    </div>
                    {config.sauces.map((s) => (
                      <div key={s} className="mx-auto h-2.5 w-48 rounded-full" style={{ backgroundColor: ingredientBySlug.get(s)?.colorHex || '#F15A3B' }} />
                    ))}
                    {config.toppings.map((tp) => (
                      <div
                        key={tp.slug}
                        className="mx-auto rounded-md py-0.5 text-[11px] font-semibold text-[#FFF3DF]"
                        style={{ backgroundColor: ingredientBySlug.get(tp.slug)?.colorHex || '#64856A' }}
                      >
                        {tp.qty}x {lang === 'ar' ? ingredientBySlug.get(tp.slug)?.nameAr : ingredientBySlug.get(tp.slug)?.nameEn}
                      </div>
                    ))}
                    {config.cheeses.map((c, idx) => (
                      <div
                        key={`${c}-${idx}`}
                        className="mx-auto h-3.5 w-52 rounded text-[10px] font-bold text-[#292522] flex items-center justify-center"
                        style={{ backgroundColor: ingredientBySlug.get(c)?.colorHex || '#FFC64A' }}
                      >
                        {lang === 'ar' ? ingredientBySlug.get(c)?.nameAr : ingredientBySlug.get(c)?.nameEn}
                      </div>
                    ))}
                    {config.patties.map((p, idx) => (
                      <div
                        key={`${p.slug}-${idx}`}
                        className="mx-auto h-6 w-52 rounded-lg text-[11px] font-bold text-[#FFF3DF] flex items-center justify-center"
                        style={{ backgroundColor: ingredientBySlug.get(p.slug)?.colorHex || '#5C311E' }}
                      >
                        {lang === 'ar' ? ingredientBySlug.get(p.slug)?.nameAr : ingredientBySlug.get(p.slug)?.nameEn}
                      </div>
                    ))}
                    <div
                      className="mx-auto h-6 w-52 rounded-b-xl border border-white/20"
                      style={{ backgroundColor: ingredientBySlug.get(config.bunSlug)?.colorHex || '#D88A38' }}
                    />
                  </div>
                </div>
              )}

              {/* Left Vertical Floating Camera Controls Rail */}
              {viewMode === '3d' && (
                <div className="absolute start-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => viewerRef.current?.resetCamera()}
                    aria-label="Reset camera view"
                    title="Reset View"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewerRef.current?.zoomIn()}
                    aria-label="Zoom in"
                    title="Zoom In"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewerRef.current?.zoomOut()}
                    aria-label="Zoom out"
                    title="Zoom Out"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExploded((e) => !e)}
                    aria-pressed={exploded}
                    aria-label={t.studio.exploded}
                    title={t.studio.exploded}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                      exploded
                        ? 'border-[#F15A3B] bg-[#F15A3B] text-[#292522]'
                        : 'border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF]'
                    }`}
                  >
                    <Layers className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSnapshot}
                    aria-label="Take 3D Snapshot"
                    title="Snapshot"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6E492D] bg-[#24150E]/95 text-[#FFF3DF] hover:border-[#FFC64A]"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Camera Angle Quick Chips (Top-Right inside Viewport) */}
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

              {/* Bottom-Left AI Chef Dock inside Studio */}
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent('bitecraft:open-aichef', { detail: { studioType: 'burger' } }))
                }
                data-testid="studio-ai-chef-trigger"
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
                    {lang === 'ar' ? 'اطلب اقتراح شيف' : 'Suggest a recipe'}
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

            {/* Bottom Summary & Action Bar matching mockup */}
            <div className="rounded-3xl border border-[#5A3922] bg-[#24150E] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#FFF3DF]/10 pb-3.5">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <label htmlFor="burger-creation-name" className="sr-only">
                      {t.studio.creationName}
                    </label>
                    <input
                      id="burger-creation-name"
                      type="text"
                      value={creationName}
                      onChange={(e) => setCreationName(e.target.value)}
                      placeholder={t.studio.creationPlaceholder}
                      className="w-full bg-transparent font-display text-xl font-bold text-[#FFF3DF] focus:outline-none border-b border-transparent focus:border-[#FFC64A]"
                    />
                    <Pencil className="h-4 w-4 shrink-0 text-[#FFF3DF]/45" />
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-[#FFF3DF]/65">{ingredientSummaryText}</p>
                </div>

                <div className="flex items-center gap-4">
                  <div>
                    <div className="font-mono-num text-2xl font-extrabold text-[#FFC64A]" data-testid="studio-live-price">
                      {formatEgp(livePricing.totalMinor, lang)}
                    </div>
                    <div className="flex items-center justify-end gap-1 text-xs font-semibold text-[#88C08D]">
                      <Flame className="h-3.5 w-3.5 text-[#F15A3B]" />
                      <span>{livePricing.calories} kcal</span>
                    </div>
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
                  onClick={handleToggleFavorite}
                  aria-pressed={isFavorited}
                  aria-label={lang === 'ar' ? 'إضافة للمفضلة' : 'Favorite creation'}
                  data-testid="burger-favorite-btn"
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                    isFavorited
                      ? 'border-[#F15A3B] bg-[#3A1F12] text-[#F15A3B]'
                      : 'border-[#5A3922] bg-[#1B100B] text-[#FFF3DF]/80 hover:border-[#FFC64A]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorited ? 'fill-[#F15A3B]' : ''}`} />
                </button>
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
                  data-testid="burger-add-to-cart"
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

          {/* Right: Sleek Dark Culinary Configurator Panel */}
          <div className="min-w-0 lg:col-span-5 xl:col-span-5 rounded-3xl border border-[#5A3922] bg-[#24150E] p-4 sm:p-5 space-y-4 lg:max-h-[760px] lg:overflow-y-auto">
            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#FFF3DF]/10 pb-3">
              {(
                [
                  { id: 'all', labelEn: 'All Layers', labelAr: 'الكل' },
                  { id: 'buns', labelEn: 'Buns (8)', labelAr: 'الخبز' },
                  { id: 'patties', labelEn: 'Protein (9)', labelAr: 'البروتين' },
                  { id: 'cheeses', labelEn: 'Cheese (10)', labelAr: 'الجبن' },
                  { id: 'toppings', labelEn: 'Veggies (13)', labelAr: 'الخضار' },
                  { id: 'sauces', labelEn: 'Sauces (13)', labelAr: 'الصلصات' },
                  { id: 'extras', labelEn: 'Extras (8)', labelAr: 'إضافات' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-[#F15A3B] text-[#292522] font-bold'
                      : 'bg-[#1B100B] text-[#FFF3DF]/75 hover:text-[#FFF3DF]'
                  }`}
                >
                  {lang === 'ar' ? tab.labelAr : tab.labelEn}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="h-96 animate-pulse rounded-2xl bg-[#1B100B]" />
            ) : (
              <div className="space-y-5">
                {/* Size Picker */}
                {activeTab === 'all' && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {t.studio.size}
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['regular', 'large', 'double', 'triple'] as BurgerSize[]).map((sz) => {
                        const active = config.size === sz;
                        const meta = BURGER_SIZE_META[sz];
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => handleSizeChange(sz)}
                            className={`rounded-xl border px-3 py-2 text-start transition ${
                              active
                                ? 'border-[#F15A3B] bg-[#3A1F12] ring-1 ring-[#F15A3B]'
                                : 'border-[#5A3922] bg-[#1B100B] hover:border-[#FFC64A]/50'
                            }`}
                          >
                            <div className="text-xs font-bold text-[#FFF3DF]">{lang === 'ar' ? meta.labelAr : meta.labelEn}</div>
                            <div className="font-mono-num text-[10px] text-[#FFF3DF]/60">
                              {sz === 'regular' ? '40 EGP' : sz === 'large' ? '50 EGP' : sz === 'double' ? '70 EGP' : '95 EGP'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Bun Selection */}
                {showSection('buns') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {t.studio.bun}
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(groupedIngredients.get('buns') || []).map((ing) => {
                        const selected = config.bunSlug === ing.slug;
                        const disabled = !ing.isAvailable || ing.stockQty <= 0;
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            disabled={disabled}
                            onClick={() => updateConfig((p) => ({ ...p, bunSlug: ing.slug }))}
                            className={`flex flex-col justify-between rounded-xl border p-2.5 text-start transition ${
                              selected
                                ? 'border-[#F15A3B] bg-[#3A1F12] ring-1 ring-[#F15A3B]'
                                : 'border-[#5A3922] bg-[#1B100B] hover:border-[#FFC64A]/50'
                            } disabled:opacity-40`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <img
                                src={getIngredientPhotoThumbnail(ing.slug, 'buns', ing.colorHex, ing.thumbnailUrl)}
                                alt={lang === 'ar' ? ing.nameAr : ing.nameEn}
                                className="h-10 w-10 shrink-0 rounded-lg object-cover border border-white/15 bg-[#120A06]"
                              />
                              {selected && <Check className="h-3.5 w-3.5 text-[#FFC64A]" />}
                            </div>
                            <div className="mt-2 text-xs font-bold text-[#FFF3DF] leading-tight">
                              {lang === 'ar' ? ing.nameAr : ing.nameEn}
                            </div>
                            <div className="mt-0.5 font-mono-num text-[10px] text-[#FFC64A]/90">
                              {ing.extraPriceMinor > 0 ? `+${formatEgp(ing.extraPriceMinor, lang)}` : lang === 'ar' ? 'مشمول' : 'Included'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Protein & Patties */}
                {showSection('patties') && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                        {t.studio.patties}
                      </h2>
                      <span className="font-mono-num text-xs font-bold text-[#88C08D]">
                        {config.patties.length} / {BURGER_LIMITS.maxPatties}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {config.patties.map((p, idx) => {
                        const meta = ingredientBySlug.get(p.slug);
                        return (
                          <div
                            key={idx}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#6E492D] bg-[#1B100B] px-2.5 py-1 text-xs"
                          >
                            <span className="font-semibold">
                              #{idx + 1} {lang === 'ar' ? meta?.nameAr : meta?.nameEn}
                            </span>
                            {config.patties.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateConfig((prev) => ({
                                    ...prev,
                                    patties: prev.patties.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="text-[#F15A3B] font-bold hover:underline"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(groupedIngredients.get('patties') || []).map((ing) => {
                        const disabled =
                          !ing.isAvailable || ing.stockQty <= 0 || config.patties.length >= BURGER_LIMITS.maxPatties;
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            disabled={disabled}
                            onClick={() => updateConfig((prev) => ({ ...prev, patties: [...prev.patties, { slug: ing.slug }] }))}
                            className="flex flex-col justify-between rounded-xl border border-[#5A3922] bg-[#1B100B] p-2.5 text-start hover:border-[#F15A3B] disabled:opacity-40"
                          >
                            <div className="flex items-center justify-between">
                              <img
                                src={getIngredientPhotoThumbnail(ing.slug, 'patties', ing.colorHex, ing.thumbnailUrl)}
                                alt={lang === 'ar' ? ing.nameAr : ing.nameEn}
                                className="h-10 w-10 shrink-0 rounded-lg object-cover border border-white/15 bg-[#120A06]"
                              />
                              <span className="text-[11px] font-bold text-[#F15A3B]">+ Add</span>
                            </div>
                            <div className="mt-1.5 text-xs font-bold text-[#FFF3DF] leading-tight">
                              {lang === 'ar' ? ing.nameAr : ing.nameEn}
                            </div>
                            <div className="mt-0.5 font-mono-num text-[10px] text-[#FFC64A]">
                              +{formatEgp(ing.extraPriceMinor, lang)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Cheeses */}
                {showSection('cheeses') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {t.studio.cheeses}
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('cheeses') || []).map((ing) => {
                        const selected = config.cheeses.includes(ing.slug);
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            disabled={!ing.isAvailable || ing.stockQty <= 0}
                            onClick={() => toggleCheese(ing.slug)}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                              selected
                                ? 'border-[#FFC64A] bg-[#3A2811]'
                                : 'border-[#5A3922] bg-[#1B100B] hover:border-[#FFC64A]/45'
                            } disabled:opacity-40`}
                          >
                            <span className="flex items-center gap-2.5 font-semibold text-[#FFF3DF] min-w-0">
                              <img
                                src={getIngredientPhotoThumbnail(ing.slug, 'cheeses', ing.colorHex, ing.thumbnailUrl)}
                                alt={lang === 'ar' ? ing.nameAr : ing.nameEn}
                                className="h-9 w-9 shrink-0 rounded-lg object-cover border border-white/15 bg-[#120A06]"
                              />
                              <span className="truncate">{lang === 'ar' ? ing.nameAr : ing.nameEn}</span>
                            </span>
                            <span className="font-mono-num text-[10px] text-[#FFC64A]">
                              +{formatEgp(ing.extraPriceMinor, lang)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Vegetables */}
                {showSection('toppings') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {t.studio.toppings}
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {(groupedIngredients.get('toppings') || []).map((ing) => {
                        const qty = config.toppings.find((x) => x.slug === ing.slug)?.qty ?? 0;
                        const disabled = !ing.isAvailable || ing.stockQty <= 0;
                        return (
                          <div
                            key={ing.slug}
                            className={`flex items-center justify-between rounded-xl border px-2.5 py-2 ${
                              qty > 0 ? 'border-[#88C08D] bg-[#1D2B1B]' : 'border-[#5A3922] bg-[#1B100B]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={getIngredientPhotoThumbnail(ing.slug, 'toppings', ing.colorHex, ing.thumbnailUrl)}
                                alt={lang === 'ar' ? ing.nameAr : ing.nameEn}
                                className="h-9 w-9 shrink-0 rounded-lg object-cover border border-white/15 bg-[#120A06]"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[#FFF3DF]">
                                  {lang === 'ar' ? ing.nameAr : ing.nameEn}
                                </div>
                                <div className="font-mono-num text-[10px] text-[#FFC64A]/85">
                                  +{formatEgp(ing.extraPriceMinor, lang)}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={qty === 0}
                                onClick={() => adjustQtyItem('toppings', ing.slug, -1)}
                                aria-label={`Remove ${ing.nameEn}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#5A3922] bg-[#24150E] text-[#FFF3DF] disabled:opacity-30"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="font-mono-num w-4 text-center text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                disabled={disabled || qty >= BURGER_LIMITS.maxQtyPerIngredient}
                                onClick={() => adjustQtyItem('toppings', ing.slug, 1)}
                                aria-label={`Add ${ing.nameEn}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#5A3922] bg-[#24150E] text-[#FFF3DF] disabled:opacity-30"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Sauces */}
                {showSection('sauces') && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                        {t.studio.sauces}
                      </h2>
                      <Sparkles className="h-3.5 w-3.5 text-[#F15A3B]" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(groupedIngredients.get('sauces') || []).map((ing) => {
                        const selected = config.sauces.includes(ing.slug);
                        return (
                          <button
                            key={ing.slug}
                            type="button"
                            disabled={!ing.isAvailable || ing.stockQty <= 0}
                            onClick={() => toggleSauce(ing.slug)}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs ${
                              selected ? 'border-[#F15A3B] bg-[#3A1F12]' : 'border-[#5A3922] bg-[#1B100B]'
                            } disabled:opacity-40`}
                          >
                            <span className="flex items-center gap-2.5 font-semibold text-[#FFF3DF] min-w-0">
                              <img
                                src={getIngredientPhotoThumbnail(ing.slug, 'sauces', ing.colorHex, ing.thumbnailUrl)}
                                alt={lang === 'ar' ? ing.nameAr : ing.nameEn}
                                className="h-8 w-8 shrink-0 rounded-lg object-cover border border-white/15 bg-[#120A06]"
                              />
                              <span className="truncate">{lang === 'ar' ? ing.nameAr : ing.nameEn}</span>
                            </span>
                            <span className="font-mono-num text-[10px] text-[#FFC64A] shrink-0">
                              +{formatEgp(ing.extraPriceMinor, lang)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Extras */}
                {showSection('extras') && (
                  <section className="space-y-2.5">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                      {lang === 'ar' ? 'إضافات فاخرة' : 'Gourmet Extras'}
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {(groupedIngredients.get('extras') || []).map((ing) => {
                        const qty = (config.extras ?? []).find((x) => x.slug === ing.slug)?.qty ?? 0;
                        const disabled = !ing.isAvailable || ing.stockQty <= 0;
                        return (
                          <div
                            key={ing.slug}
                            className={`flex items-center justify-between rounded-xl border px-2.5 py-2 ${
                              qty > 0 ? 'border-[#F15A3B] bg-[#3A1F12]' : 'border-[#5A3922] bg-[#1B100B]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={getIngredientPhotoThumbnail(ing.slug, 'extras', ing.colorHex, ing.thumbnailUrl)}
                                alt={lang === 'ar' ? ing.nameAr : ing.nameEn}
                                className="h-9 w-9 shrink-0 rounded-lg object-cover border border-white/15 bg-[#120A06]"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[#FFF3DF]">
                                  {lang === 'ar' ? ing.nameAr : ing.nameEn}
                                </div>
                                <div className="font-mono-num text-[10px] text-[#FFC64A]/85">
                                  +{formatEgp(ing.extraPriceMinor, lang)}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={qty === 0}
                                onClick={() => adjustQtyItem('extras', ing.slug, -1)}
                                aria-label={`Remove ${ing.nameEn}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#5A3922] bg-[#24150E] text-[#FFF3DF] disabled:opacity-30"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="font-mono-num w-4 text-center text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                disabled={disabled || qty >= BURGER_LIMITS.maxQtyPerIngredient}
                                onClick={() => adjustQtyItem('extras', ing.slug, 1)}
                                aria-label={`Add ${ing.nameEn}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#5A3922] bg-[#24150E] text-[#FFF3DF] disabled:opacity-30"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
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

      {/* Made with AR Interactive Modal */}
      <MadeWithArModal
        isOpen={arOpen}
        onClose={() => setArOpen(false)}
        title={creationName}
        studioType="burger"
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
