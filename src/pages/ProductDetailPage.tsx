import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, Star, AlertTriangle } from 'lucide-react';
import { ProductCard, type ProductRecord } from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { formatEgp } from '../lib/pricing';

interface ReviewRecord {
  id: number;
  authorName: string;
  rating: number;
  comment: string;
  adminReply: string | null;
  createdAt: string;
}

export function ProductDetailPage({ slug }: { slug: string }) {
  const { lang, t, user, addProductToCart, navigate, pushToast, signInWithGoogle } = useApp();
  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [related, setRelated] = useState<ProductRecord[]>([]);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);

  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        product: ProductRecord;
        reviews: ReviewRecord[];
        related: ProductRecord[];
      }>(`/api/products/${slug}`);
      setProduct(res.product);
      setReviews(res.reviews || []);
      setRelated(res.related || []);
      setActiveImage(res.product.imageUrl);
      setSelectedSize(res.product.sizes[0]?.id || '');
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      const res = await apiFetch<{ review: ReviewRecord }>(`/api/products/${slug}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      setReviews((prev) => [res.review, ...prev]);
      setComment('');
      pushToast(lang === 'ar' ? 'تم نشر تقييمك!' : 'Review posted!', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to post review', 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-3xl bg-[#E7D7BE]/40" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-display text-xl font-bold">{t.common.error}</p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="mt-4 rounded-lg bg-[#F15A3B] px-5 py-2.5 text-sm font-bold text-[#292522]"
        >
          {t.product.backToMenu}
        </button>
      </div>
    );
  }

  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const desc = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const baseMinor = product.salePriceMinor ?? product.priceMinor;
  const sizeObj = product.sizes.find((s) => s.id === selectedSize);
  const unitPriceMinor = Math.max(100, baseMinor + (sizeObj?.deltaMinor ?? 0));
  const gallery = product.galleryUrls.length ? product.galleryUrls : [product.imageUrl];

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('/menu')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#292522]/75 hover:text-[#F15A3B]"
      >
        <BackArrow className="h-4 w-4" />
        <span>{t.product.backToMenu}</span>
      </button>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden rounded-3xl border border-[#E7D7BE] bg-[#FFF8EC]">
            <img
              src={activeImage || product.imageUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3">
              {gallery.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  className={`h-20 w-24 overflow-hidden rounded-xl border-2 ${
                    activeImage === url ? 'border-[#F15A3B]' : 'border-[#E7D7BE]'
                  }`}
                >
                  <img src={url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="space-y-6 rounded-3xl border border-[#E7D7BE] bg-[#FFF8EC] p-6 sm:p-8 lg:col-span-6">
          <div>
            <div className="text-xs font-semibold text-[#64856A]">
              {product.category ? (lang === 'ar' ? product.category.nameAr : product.category.nameEn) : ''} ·{' '}
              {product.isAvailable ? t.product.available : t.product.unavailable}
            </div>
            <h1 className="mt-2 font-display text-3xl font-extrabold">{title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#292522]/80">{desc}</p>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-3xl font-extrabold text-[#F15A3B]">
              {formatEgp(unitPriceMinor * quantity, lang)}
            </span>
            {quantity > 1 && (
              <span className="font-mono-num text-xs text-[#292522]/60">
                ({formatEgp(unitPriceMinor, lang)} each)
              </span>
            )}
          </div>

          {product.sizes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#292522]/70">{t.product.sizes}</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setSelectedSize(sz.id)}
                    className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
                      selectedSize === sz.id
                        ? 'border-[#292522] bg-[#292522] text-[#FFF3DF]'
                        : 'border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]'
                    }`}
                  >
                    {lang === 'ar' ? sz.nameAr : sz.nameEn}
                    {sz.deltaMinor !== 0 && (
                      <span className="font-mono-num ms-1.5 opacity-80">
                        ({sz.deltaMinor > 0 ? `+${sz.deltaMinor / 100}` : sz.deltaMinor / 100} EGP)
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.allergens.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-3 text-xs text-[#292522]/80">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F15A3B]" />
              <div>
                <span className="font-bold">{t.product.allergens}: </span>
                <span>{product.allergens.join(' · ')}</span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="inline-flex h-12 items-center rounded-xl border border-[#E7D7BE] bg-[#FFF3DF]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-4 py-3 hover:bg-[#E7D7BE]/40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-mono-num px-4 text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                className="px-4 py-3 hover:bg-[#E7D7BE]/40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.isAvailable}
              onClick={() => addProductToCart(product.id, selectedSize || undefined, quantity)}
              className="h-12 flex-1 rounded-xl bg-[#F15A3B] px-6 text-sm font-bold text-[#292522] transition-transform hover:brightness-95 disabled:opacity-40"
            >
              {product.isAvailable ? t.menu.addToCart : t.menu.outOfStock}
            </button>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="grid gap-8 border-t border-[#E7D7BE] pt-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-2xl font-bold">{t.product.writeReview}</h2>
          {user ? (
            <form onSubmit={submitReview} className="space-y-4 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <div>
                <label className="text-xs font-bold">{t.product.rating}</label>
                <div className="mt-1 flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1"
                      aria-label={`${n} stars`}
                    >
                      <Star className={`h-5 w-5 ${n <= rating ? 'fill-[#FFC64A] text-[#FFC64A]' : 'text-[#292522]/30'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t.product.yourReview}
                className="w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-3 text-sm focus:border-[#F15A3B] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#292522] px-5 py-2.5 text-xs font-bold text-[#FFF3DF]"
              >
                {t.product.submitReview}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <p className="text-sm text-[#292522]/75">{t.account.signInPrompt}</p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="mt-3 rounded-lg bg-[#F15A3B] px-4 py-2 text-xs font-bold text-[#292522]"
              >
                {t.account.signInGoogle}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold">{t.product.reviews}</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#292522]/60">No reviews yet.</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{rev.authorName}</span>
                  <div className="flex gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-[#FFC64A] text-[#FFC64A]" />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm text-[#292522]/80">{rev.comment}</p>
                {rev.adminReply && (
                  <div className="mt-3 rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-3 text-xs">
                    <span className="font-bold text-[#64856A]">BiteCraft: </span>
                    {rev.adminReply}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-6 border-t border-[#E7D7BE] pt-10">
          <h2 className="font-display text-2xl font-bold">{t.product.related}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
