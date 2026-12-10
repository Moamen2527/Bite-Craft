import { useCallback, useEffect, useState } from 'react';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { ProductCard, type ProductRecord } from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';

interface CategoryRecord {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
}

export function MenuPage() {
  const { lang, t, user, currentPath, pushToast } = useApp();
  const initialCat = new URLSearchParams(currentPath.split('?')[1] || '').get('category') || 'all';

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [favoritedIds, setFavoritedIds] = useState<Set<number>>(new Set());
  const [categorySlug, setCategorySlug] = useState(initialCat);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [maxPriceEgp, setMaxPriceEgp] = useState(900);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (categorySlug && categorySlug !== 'all') qs.set('category', categorySlug);
      if (search.trim()) qs.set('search', search.trim());
      if (sort) qs.set('sort', sort);
      if (maxPriceEgp < 900) qs.set('maxPriceMinor', String(maxPriceEgp * 100));

      const [catRes, prodRes] = await Promise.all([
        apiFetch<{ categories: CategoryRecord[] }>('/api/categories'),
        apiFetch<{ products: ProductRecord[] }>(`/api/products?${qs.toString()}`),
      ]);
      setCategories(catRes.categories || []);
      setProducts(prodRes.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load menu');
    } finally {
      setLoading(false);
    }
  }, [categorySlug, search, sort, maxPriceEgp]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    if (!user) {
      setFavoritedIds(new Set());
      return;
    }
    apiFetch<{ favorites: Array<{ product: { id: number } }> }>('/api/users/me/favorites')
      .then((res) => setFavoritedIds(new Set(res.favorites.map((f) => f.product.id))))
      .catch(() => null);
  }, [user]);

  const handleToggleFavorite = async (productId: number) => {
    if (!user) {
      pushToast(lang === 'ar' ? 'سجّل الدخول لحفظ المفضلة' : 'Sign in to save favorites', 'info');
      return;
    }
    try {
      const res = await apiFetch<{ favorited: boolean }>(`/api/users/me/favorites/${productId}`, {
        method: 'POST',
      });
      setFavoritedIds((prev) => {
        const next = new Set(prev);
        if (res.favorited) next.add(productId);
        else next.delete(productId);
        return next;
      });
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to update favorite', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t.menu.title}</h1>
        <p className="mt-1 text-sm text-[#292522]/70">{t.menu.subtitle}</p>
      </div>

      {/* Filter & Search Bar */}
      <div className="space-y-4 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#292522]/45" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.menu.searchPlaceholder}
              className="h-11 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] ps-10 pe-3 text-sm focus:border-[#F15A3B] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-4">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#292522]/60" />
            <label htmlFor="price-range" className="text-xs font-semibold whitespace-nowrap">
              {t.menu.maxPrice}: <span className="font-mono-num">{maxPriceEgp} EGP</span>
            </label>
            <input
              id="price-range"
              type="range"
              min={50}
              max={900}
              step={25}
              value={maxPriceEgp}
              onChange={(e) => setMaxPriceEgp(Number(e.target.value))}
              className="w-full accent-[#F15A3B]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm font-medium focus:border-[#F15A3B] focus:outline-none"
            >
              <option value="featured">{t.menu.sortFeatured}</option>
              <option value="bestseller">{t.menu.sortBestSeller}</option>
              <option value="price_asc">{t.menu.sortPriceAsc}</option>
              <option value="price_desc">{t.menu.sortPriceDesc}</option>
            </select>
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategorySlug('all')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              categorySlug === 'all'
                ? 'bg-[#292522] text-[#FFF3DF]'
                : 'border border-[#E7D7BE] bg-[#FFF3DF] text-[#292522] hover:bg-[#E7D7BE]/40'
            }`}
          >
            {t.menu.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategorySlug(cat.slug)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                categorySlug === cat.slug
                  ? 'bg-[#F15A3B] text-[#292522]'
                  : 'border border-[#E7D7BE] bg-[#FFF3DF] text-[#292522] hover:bg-[#E7D7BE]/40'
              }`}
            >
              {lang === 'ar' ? cat.nameAr : cat.nameEn}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="rounded-2xl border border-[#F15A3B] bg-[#FFF8EC] p-8 text-center">
          <p className="text-sm font-semibold text-[#F15A3B]">{error}</p>
          <button
            type="button"
            onClick={loadMenu}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#292522] px-4 py-2 text-xs font-semibold text-[#FFF3DF]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.menu.tryAgain}</span>
          </button>
        </div>
      ) : loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-2xl border border-[#E7D7BE] bg-[#E7D7BE]/40" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-12 text-center">
          <p className="text-base font-semibold">{t.menu.noResults}</p>
          <button
            type="button"
            onClick={() => {
              setCategorySlug('all');
              setSearch('');
              setMaxPriceEgp(900);
            }}
            className="mt-4 rounded-lg bg-[#F15A3B] px-5 py-2 text-xs font-bold text-[#292522]"
          >
            {t.menu.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((prod) => (
            <ProductCard
              key={prod.id}
              product={prod}
              isFavorited={favoritedIds.has(prod.id)}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
