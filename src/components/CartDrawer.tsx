import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatEgp } from '../lib/pricing';

export function CartDrawer() {
  const {
    lang,
    t,
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeCartItem,
    applyCoupon,
    navigate,
    setStudioDraft,
  } = useApp();
  const [couponInput, setCouponInput] = useState('');
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#292522]/50" role="dialog" aria-modal="true" aria-label={t.cart.title}>
      <div className="flex h-full w-full max-w-md flex-col bg-[#FFF3DF] text-[#292522] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E7D7BE] px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#F15A3B]" />
            <h2 className="font-display text-lg font-bold">{t.cart.title}</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] hover:bg-[#E7D7BE]/40"
            aria-label={t.common.cancel}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-4 h-12 w-12 text-[#292522]/30" />
              <p className="font-display text-lg font-bold">{t.cart.emptyTitle}</p>
              <p className="mt-2 max-w-xs text-sm text-[#292522]/70">{t.cart.emptySub}</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/menu');
                }}
                className="mt-6 rounded-lg bg-[#F15A3B] px-5 py-2.5 text-sm font-semibold text-[#292522]"
              >
                {t.cart.browseMenu}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-3"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#E7D7BE]/40">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={lang === 'ar' ? item.titleSnapshotAr : item.titleSnapshotEn}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold">
                        {lang === 'ar' ? item.titleSnapshotAr : item.titleSnapshotEn}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        className="text-[#292522]/50 hover:text-[#F15A3B]"
                        aria-label={`${t.cart.remove} ${item.titleSnapshotEn}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#292522]/65">
                      {item.selectedSize && <span>{item.selectedSize}</span>}
                      {item.itemType !== 'product' && item.customConfig && (
                        <button
                          type="button"
                          onClick={() => {
                            setStudioDraft({
                              studioType: item.itemType === 'custom_burger' ? 'burger' : 'pizza',
                              name: item.titleSnapshotEn.replace(/^Custom (Burger|Pizza): /, ''),
                              config: item.customConfig as never,
                            });
                            setCartOpen(false);
                            navigate(item.itemType === 'custom_burger' ? '/studio/burger' : '/studio/pizza');
                          }}
                          className="font-semibold text-[#F15A3B] underline"
                        >
                          {t.cart.editCustom}
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-[#E7D7BE] bg-[#FFF3DF]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, item.quantity - 1)}
                          className="px-2.5 py-1 text-[#292522] hover:bg-[#E7D7BE]/40"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono-num px-2.5 text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, item.quantity + 1)}
                          className="px-2.5 py-1 text-[#292522] hover:bg-[#E7D7BE]/40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono-num text-sm font-bold">
                        {formatEgp(item.unitPriceMinor * item.quantity, lang)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-[#E7D7BE] bg-[#FFF8EC] px-6 py-4 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (couponInput.trim()) applyCoupon(couponInput.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={t.cart.couponPlaceholder}
                className="flex-1 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 py-2 text-sm text-[#292522] focus:border-[#F15A3B] focus:outline-none"
              />
              {cart.couponCode ? (
                <button
                  type="button"
                  onClick={() => {
                    setCouponInput('');
                    applyCoupon(null);
                  }}
                  className="rounded-lg border border-[#E7D7BE] px-3 py-2 text-xs font-semibold text-[#F15A3B]"
                >
                  {t.cart.removeCoupon} ({cart.couponCode})
                </button>
              ) : (
                <button
                  type="submit"
                  className="rounded-lg bg-[#292522] px-4 py-2 text-xs font-semibold text-[#FFF3DF]"
                >
                  {t.cart.applyCoupon}
                </button>
              )}
            </form>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#292522]/75">
                <span>{t.cart.subtotal}</span>
                <span className="font-mono-num">{formatEgp(cart.subtotalMinor, lang)}</span>
              </div>
              {cart.discountMinor > 0 && (
                <div className="flex justify-between text-[#64856A] font-medium">
                  <span>{t.cart.discount}</span>
                  <span className="font-mono-num">-{formatEgp(cart.discountMinor, lang)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#292522]/75">
                <span>{t.cart.tax}</span>
                <span className="font-mono-num">{formatEgp(cart.taxMinor, lang)}</span>
              </div>
              <div className="flex justify-between text-[#292522]/75">
                <span>{t.cart.deliveryFee}</span>
                <span className="font-mono-num">{formatEgp(cart.deliveryFeeMinor, lang)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E7D7BE] pt-2 text-base font-bold">
                <span>{t.cart.total}</span>
                <span className="font-mono-num text-[#F15A3B]">{formatEgp(cart.totalMinor, lang)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('/checkout');
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F15A3B] py-3 text-sm font-bold text-[#292522] transition-transform hover:brightness-95"
            >
              <span>{t.cart.checkout}</span>
              <Arrow className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
