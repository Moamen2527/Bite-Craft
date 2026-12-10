import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Box, Flame, Heart, Layers, Sparkles, Star, X } from 'lucide-react';
import { ProductCard, type ProductRecord } from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { formatEgp } from '../lib/pricing';

interface CategoryRecord {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string | null;
  descriptionAr: string | null;
  imageUrl: string | null;
}

interface CommunityPostRecord {
  id: number;
  title: string;
  description: string | null;
  studioType: 'burger' | 'pizza';
  configSnapshot: Record<string, unknown>;
  priceMinorSnapshot: number;
  likesCount: number;
  remixesCount: number;
  authorName: string;
}

interface CmsSection {
  sectionKey: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string | null;
  subtitleAr: string | null;
  bodyEn: string | null;
  bodyAr: string | null;
  imageUrl: string | null;
  isActive: boolean;
}

export function HomePage() {
  const { lang, t, navigate, setStudioDraft, pushToast } = useApp();
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductRecord[]>([]);
  const [combos, setCombos] = useState<ProductRecord[]>([]);
  const [featuredCommunity, setFeaturedCommunity] = useState<CommunityPostRecord[]>([]);
  const [cms, setCms] = useState<Record<string, CmsSection>>({});
  const [loading, setLoading] = useState(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [cmsRes, catRes, bestRes, comboRes, commRes] = await Promise.all([
          apiFetch<{ sections: Record<string, CmsSection> }>('/api/cms'),
          apiFetch<{ categories: CategoryRecord[] }>('/api/categories'),
          apiFetch<{ products: ProductRecord[] }>('/api/products?bestSeller=true'),
          apiFetch<{ products: ProductRecord[] }>('/api/products?category=combos'),
          apiFetch<{ posts: CommunityPostRecord[] }>('/api/community?filter=featured'),
        ]);
        if (!active) return;
        setCms(cmsRes.sections || {});
        setCategories(catRes.categories || []);
        setBestSellers((bestRes.products || []).slice(0, 4));
        setCombos((comboRes.products || []).slice(0, 3));
        setFeaturedCommunity((commRes.posts || []).slice(0, 3));
      } catch {
        // Non-blocking fallback handled below
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const heroSection = cms.hero;
  const announcement = cms.announcement;

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      await apiFetch('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      setNewsletterEmail('');
      pushToast(lang === 'ar' ? 'تم اشتراكك في نادي بايت كرافت!' : 'Subscribed to BiteCraft Kitchen Club!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Subscription failed', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="space-y-16 pb-12">
      {/* Slim Dismissible Announcement Bar */}
      {announcement?.isActive && !bannerDismissed && (
        <div className="border-b border-[#E7D7BE] bg-[#292522] px-4 py-2 text-center text-xs font-medium text-[#FFF3DF]">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-4">
            <span>{lang === 'ar' ? announcement.titleAr : announcement.titleEn}</span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="text-[#FFF3DF]/70 hover:text-[#FFC64A]"
              aria-label="Dismiss announcement"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:pt-10">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center space-y-6 lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64856A]">
              {lang === 'ar'
                ? heroSection?.subtitleAr || t.brand.slogan
                : heroSection?.subtitleEn || t.brand.slogan}
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-[#292522] text-balance sm:text-5xl lg:text-6xl">
              {lang === 'ar' ? heroSection?.titleAr || t.hero.headline : heroSection?.titleEn || t.hero.headline}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#292522]/75">
              {lang === 'ar' ? heroSection?.bodyAr || t.hero.subtext : heroSection?.bodyEn || t.hero.subtext}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F15A3B] px-6 text-sm font-bold text-[#292522] transition-transform hover:brightness-95"
              >
                <span>{t.hero.exploreMenu}</span>
                <Arrow className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/studio/burger')}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#292522] bg-[#FFF8EC] px-6 text-sm font-bold text-[#292522] transition-colors hover:bg-[#292522] hover:text-[#FFF3DF]"
              >
                <Box className="h-4 w-4 text-[#F15A3B]" />
                <span>{t.hero.createBurger}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/studio/pizza')}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] px-5 text-sm font-semibold text-[#292522] transition-colors hover:border-[#292522]"
              >
                <span>{t.hero.createPizza}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-3xl border border-[#E7D7BE] bg-[#292522]">
              <img
                src={heroSection?.imageUrl || '/src/assets/images/hero_bitecraft_feast_1796732722793.jpg'}
                alt="BiteCraft gourmet smash burger and wood-fired pizza"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#292522]/90 via-[#292522]/40 to-transparent p-6 text-[#FFF3DF]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-lg font-bold text-[#FFC64A]">{t.brand.secondarySlogan}</p>
                    <p className="text-xs text-[#FFF3DF]/85">
                      {lang === 'ar' ? 'اختر من القائمة أو صمّم طبقة بطبقة في الاستوديو 3D' : 'Order chef signatures or stack your own in 3D'}
                    </p>
                  </div>
                  <span className="font-mono-num rounded-lg bg-[#FFC64A] px-3 py-1 text-xs font-bold text-[#292522]">
                    {lang === 'ar' ? 'توصيل في 30 دقيقة' : '30–40 min Cairo delivery'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{t.home.categoriesTitle}</h2>
            <p className="mt-1 text-sm text-[#292522]/70">{t.home.categoriesSub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F15A3B] hover:underline"
          >
            <span>{t.hero.exploreMenu}</span>
            <Arrow className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl border border-[#E7D7BE] bg-[#E7D7BE]/40" />
              ))
            : categories.slice(0, 5).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/menu?category=${cat.slug}`)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] text-start transition-transform hover:-translate-y-0.5"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#E7D7BE]/30">
                    {cat.imageUrl && (
                      <img
                        src={cat.imageUrl}
                        alt={lang === 'ar' ? cat.nameAr : cat.nameEn}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-display text-sm font-bold text-[#292522]">
                      {lang === 'ar' ? cat.nameAr : cat.nameEn}
                    </p>
                  </div>
                </button>
              ))}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{t.home.bestSellersTitle}</h2>
            <p className="mt-1 text-sm text-[#292522]/70">{t.home.bestSellersSub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F15A3B] hover:underline"
          >
            <span>{t.menu.sortBestSeller}</span>
            <Arrow className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl border border-[#E7D7BE] bg-[#E7D7BE]/40" />
              ))
            : bestSellers.map((prod) => <ProductCard key={prod.id} product={prod} />)}
        </div>
      </section>

      {/* Interactive 3D Studios Spotlight */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-3xl border border-[#E7D7BE] bg-[#292522] p-8 text-[#FFF3DF]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFC64A]">
                <Layers className="h-4 w-4" />
                <span>{lang === 'ar' ? 'استوديو ثلاثي الأبعاد' : '3D Interactive Builder'}</span>
              </div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">{t.home.burgerStudioTitle}</h2>
              <p className="text-sm leading-relaxed text-[#FFF3DF]/80">{t.home.burgerStudioSub}</p>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#FFF3DF]/15 pt-6">
              <span className="font-mono-num text-xs text-[#FFC64A]">
                {lang === 'ar' ? '4 أحجام · 61 مكوناً · واقع معزز AR' : '4 sizes · 61 ingredients · Made with AR'}
              </span>
              <button
                type="button"
                onClick={() => navigate('/studio/burger')}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F15A3B] px-5 text-sm font-bold text-[#292522]"
              >
                <span>{t.hero.createBurger}</span>
                <Arrow className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 text-[#292522]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64856A]">
                <Flame className="h-4 w-4" />
                <span>{lang === 'ar' ? 'تخصيص كامل / نصفين / أرباع' : 'Whole, Half & Quarter Pizza'}</span>
              </div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">{t.home.pizzaStudioTitle}</h2>
              <p className="text-sm leading-relaxed text-[#292522]/75">{t.home.pizzaStudioSub}</p>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E7D7BE] pt-6">
              <span className="font-mono-num text-xs text-[#64856A]">
                {lang === 'ar' ? '5 أحجام · أطراف محشوة · شيف الذكاء الاصطناعي' : '5 sizes · Stuffed crust · AI Chef · AR'}
              </span>
              <button
                type="button"
                onClick={() => navigate('/studio/pizza')}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#292522] px-5 text-sm font-bold text-[#FFF3DF]"
              >
                <span>{t.hero.createPizza}</span>
                <Arrow className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Community Creations */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{t.home.communityTitle}</h2>
            <p className="mt-1 text-sm text-[#292522]/70">{t.home.communitySub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/community')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F15A3B] hover:underline"
          >
            <span>{t.nav.community}</span>
            <Arrow className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {featuredCommunity.map((post) => (
            <div key={post.id} className="flex flex-col justify-between rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <div>
                <div className="flex items-center justify-between text-xs text-[#292522]/60">
                  <span>
                    {post.studioType === 'burger' ? t.nav.burgerStudio : t.nav.pizzaStudio} · {post.authorName}
                  </span>
                  <span className="flex items-center gap-1 font-mono-num">
                    <Heart className="h-3.5 w-3.5 text-[#F15A3B]" />
                    {post.likesCount}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold">{post.title}</h3>
                {post.description && <p className="mt-1 text-xs leading-relaxed text-[#292522]/70">{post.description}</p>}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E7D7BE] pt-4">
                <span className="font-mono-num text-sm font-bold">{formatEgp(post.priceMinorSnapshot, lang)}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStudioDraft({
                      studioType: post.studioType,
                      name: post.title,
                      config: post.configSnapshot as never,
                    });
                    navigate(post.studioType === 'burger' ? '/studio/burger' : '/studio/pizza');
                  }}
                  className="rounded-lg bg-[#FFC64A] px-3.5 py-2 text-xs font-bold text-[#292522] hover:brightness-95"
                >
                  {t.community.tryCreation}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Combos, Why BiteCraft, Reviews & Newsletter */}
      {combos.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{t.home.offersTitle}</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {combos.map((combo) => (
              <ProductCard key={combo.id} product={combo} />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 rounded-3xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold">{t.home.whyTitle}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Sparkles className="h-5 w-5 text-[#F15A3B]" />
                <h3 className="font-display text-sm font-bold">
                  {lang === 'ar' ? 'لحم معتق وعجينة طازجة' : 'Dry-Aged Beef & 48h Dough'}
                </h3>
                <p className="text-xs text-[#292522]/70">
                  {lang === 'ar' ? 'نجهز كل المكونات طازجة يومياً في مطبخنا.' : 'Freshly ground patties and cold-fermented sourdough every morning.'}
                </p>
              </div>
              <div className="space-y-1">
                <Box className="h-5 w-5 text-[#64856A]" />
                <h3 className="font-display text-sm font-bold">
                  {lang === 'ar' ? 'معاينة 3D تفاعلية' : 'Real-Time 3D Layering'}
                </h3>
                <p className="text-xs text-[#292522]/70">
                  {lang === 'ar' ? 'شاهد كل طبقة وسعرها لحظياً قبل الطلب.' : 'See every layer stack live with transparent pricing before ordering.'}
                </p>
              </div>
              <div className="space-y-1">
                <Star className="h-5 w-5 text-[#FFC64A]" />
                <h3 className="font-display text-sm font-bold">
                  {lang === 'ar' ? 'وصفات المجتمع' : 'Creator Community'}
                </h3>
                <p className="text-xs text-[#292522]/70">
                  {lang === 'ar' ? 'احفظ إبداعاتك وشاركها ليجربها الآخرون.' : 'Name your builds, earn likes, and remix recipes from fellow chefs.'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-2xl border border-[#E7D7BE] bg-[#FFF3DF] p-6 lg:col-span-5">
            <h3 className="font-display text-lg font-bold">{t.home.newsletterTitle}</h3>
            <p className="mt-1 text-xs text-[#292522]/70">{t.home.newsletterSub}</p>
            <form onSubmit={handleNewsletter} className="mt-4 flex gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={t.home.newsletterPlaceholder}
                className="flex-1 rounded-lg border border-[#E7D7BE] bg-white px-3 py-2 text-sm focus:border-[#F15A3B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="rounded-lg bg-[#F15A3B] px-4 py-2 text-xs font-bold text-[#292522] whitespace-nowrap"
              >
                {t.home.subscribe}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
