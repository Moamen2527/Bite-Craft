import { Heart, Plus, Utensils } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatEgp } from '../lib/pricing';

export interface ProductRecord {
  id: number;
  slug: string;
  categoryId: number;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  priceMinor: number;
  salePriceMinor: number | null;
  imageUrl: string;
  galleryUrls: string[];
  sizes: Array<{ id: string; nameEn: string; nameAr: string; deltaMinor: number }>;
  allergens: string[];
  badgeEn: string | null;
  badgeAr: string | null;
  prepTimeMinutes?: number;
  calories?: number;
  isAvailable: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  category?: { slug: string; nameEn: string; nameAr: string } | null;
}

export function ProductCard({
  product,
  isFavorited = false,
  onToggleFavorite,
}: {
  product: ProductRecord;
  isFavorited?: boolean;
  onToggleFavorite?: (productId: number) => void;
}) {
  const { lang, t, addProductToCart, navigate } = useApp();
  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const desc = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const catName = product.category ? (lang === 'ar' ? product.category.nameAr : product.category.nameEn) : '';
  const badge = lang === 'ar' ? product.badgeAr : product.badgeEn;
  const activePrice = product.salePriceMinor ?? product.priceMinor;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] transition-transform duration-200 hover:-translate-y-0.5">
      <a
        href={`/product/${product.slug}`}
        onClick={(e) => {
          e.preventDefault();
          navigate(`/product/${product.slug}`);
        }}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#E7D7BE]/40"
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#E7D7BE]/30 text-[#292522]/40">
            <Utensils className="h-10 w-10" />
          </div>
        )}
        {!product.isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#292522]/70">
            <span className="rounded-lg bg-[#FFF3DF] px-3 py-1 text-xs font-bold text-[#292522]">
              {t.menu.outOfStock}
            </span>
          </div>
        )}
      </a>

      <div className="flex flex-1 flex-col p-4">
        {/* Zero-pill unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#292522]/60">
          <div className="flex items-center gap-1.5 truncate">
            {catName && <span>{catName}</span>}
            {catName && badge && <span aria-hidden="true">·</span>}
            {badge && <span className="font-semibold text-[#F15A3B]">{badge}</span>}
          </div>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(product.id)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[#E7D7BE]/40"
              aria-label={`Favorite ${title}`}
            >
              <Heart className={`h-4 w-4 ${isFavorited ? 'fill-[#F15A3B] text-[#F15A3B]' : 'text-[#292522]/50'}`} />
            </button>
          )}
        </div>

        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="mt-1 font-display text-base font-bold text-[#292522] hover:text-[#F15A3B]"
        >
          {title}
        </a>

        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-[#292522]/70">{desc}</p>
        {(product.calories || product.prepTimeMinutes) && (
          <div className="mt-2 font-mono-num text-[11px] text-[#292522]/55">
            {product.calories ? `${product.calories} kcal` : ''}
            {product.calories && product.prepTimeMinutes ? ' · ' : ''}
            {product.prepTimeMinutes ? `${product.prepTimeMinutes}m` : ''}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E7D7BE] pt-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-base font-bold text-[#292522]">
              {formatEgp(activePrice, lang)}
            </span>
            {product.salePriceMinor && (
              <span className="font-mono-num text-xs text-[#292522]/45 line-through">
                {formatEgp(product.priceMinor, lang)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.isAvailable}
            onClick={() => addProductToCart(product.id, product.sizes[0]?.id, 1)}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#F15A3B] px-3 text-xs font-bold text-[#292522] transition-transform hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.menu.addToCart}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
