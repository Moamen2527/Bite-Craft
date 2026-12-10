import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, MapPin, Truck, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { formatEgp } from '../lib/pricing';

interface DeliveryZone {
  id: number;
  nameEn: string;
  nameAr: string;
  feeMinor: number;
  minOrderMinor: number;
  estimatedMinutes: number;
}

interface ConfirmedOrder {
  order: {
    id: number;
    orderNumber: string;
    totalMinor: number;
    status: string;
    fulfillmentType: string;
    paymentMethod: string;
  };
  items: Array<{ id: number; titleSnapshotEn: string; titleSnapshotAr: string; quantity: number; lineTotalMinor: number }>;
}

export function CheckoutPage() {
  const { lang, t, user, cart, refreshCart, navigate, pushToast } = useApp();
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [paymobConfigured, setPaymobConfigured] = useState(false);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryZoneId, setDeliveryZoneId] = useState<number | undefined>(undefined);
  const [addressText, setAddressText] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'paymob'>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);
  const [idempotencyKey] = useState(() => `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
      if (!customerPhone && user.phone) setCustomerPhone(user.phone);
    }
  }, [user, customerName, customerEmail, customerPhone]);

  useEffect(() => {
    Promise.all([
      apiFetch<{ zones: DeliveryZone[] }>('/api/delivery-zones'),
      apiFetch<{ integrations: { paymobConfigured: boolean } }>('/api/cms'),
    ])
      .then(([zRes, cmsRes]) => {
        setZones(zRes.zones || []);
        if (zRes.zones?.[0]) setDeliveryZoneId(zRes.zones[0].id);
        setPaymobConfigured(Boolean(cmsRes.integrations?.paymobConfigured));
      })
      .catch(() => null);
  }, []);

  const selectedZone = zones.find((z) => z.id === deliveryZoneId);
  const effectiveDeliveryFee = fulfillmentType === 'pickup' ? 0 : selectedZone?.feeMinor ?? 3000;
  const taxable = Math.max(0, cart.subtotalMinor - cart.discountMinor);
  const effectiveTax = Math.round((taxable * 14) / 100);
  const effectiveTotal = taxable + effectiveTax + effectiveDeliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<ConfirmedOrder>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          fulfillmentType,
          deliveryZoneId: fulfillmentType === 'delivery' ? deliveryZoneId : undefined,
          addressText: fulfillmentType === 'delivery' ? addressText : 'Store Pickup',
          notes,
          paymentMethod,
          idempotencyKey,
        }),
      });
      setConfirmed(res);
      await refreshCart();
      pushToast(t.checkout.confirmedTitle, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Checkout failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#64856A] bg-[#FFF8EC] p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-[#64856A]" />
          <h1 className="mt-4 font-display text-3xl font-extrabold">{t.checkout.confirmedTitle}</h1>
          <p className="mt-2 text-sm text-[#292522]/70">
            {t.checkout.orderNumber}:{' '}
            <span className="font-mono-num font-bold text-[#292522]">{confirmed.order.orderNumber}</span>
          </p>

          <div className="mt-6 space-y-2 border-t border-b border-[#E7D7BE] py-4 text-start text-sm">
            {confirmed.items.map((it) => (
              <div key={it.id} className="flex justify-between">
                <span>
                  {it.quantity}× {lang === 'ar' ? it.titleSnapshotAr : it.titleSnapshotEn}
                </span>
                <span className="font-mono-num font-semibold">{formatEgp(it.lineTotalMinor, lang)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-2 text-base font-bold">
              <span>{t.cart.total}</span>
              <span className="font-mono-num text-[#F15A3B]">{formatEgp(confirmed.order.totalMinor, lang)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="rounded-xl bg-[#292522] px-5 py-2.5 text-sm font-bold text-[#FFF3DF]"
            >
              {t.checkout.trackOrder}
            </button>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="rounded-xl bg-[#F15A3B] px-5 py-2.5 text-sm font-bold text-[#292522]"
            >
              {t.cart.browseMenu}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">{t.cart.emptyTitle}</h1>
        <p className="mt-2 text-sm text-[#292522]/70">{t.cart.emptySub}</p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="mt-6 rounded-xl bg-[#F15A3B] px-6 py-3 text-sm font-bold text-[#292522]"
        >
          {t.cart.browseMenu}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold">{t.checkout.title}</h1>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Customer Info */}
          <div className="space-y-4 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6">
            <h2 className="font-display text-lg font-bold">{t.checkout.customerInfo}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-name" className="text-xs font-bold">{t.checkout.fullName}</label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm focus:border-[#F15A3B] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="checkout-phone" className="text-xs font-bold">{t.checkout.phone}</label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+20 10..."
                  className="mt-1 h-11 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm focus:border-[#F15A3B] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="checkout-email" className="text-xs font-bold">{t.checkout.email}</label>
                <input
                  id="checkout-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm focus:border-[#F15A3B] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Fulfillment & Zone */}
          <div className="space-y-4 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6">
            <h2 className="font-display text-lg font-bold">{t.checkout.fulfillment}</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold ${
                  fulfillmentType === 'delivery'
                    ? 'border-[#292522] bg-[#292522] text-[#FFF3DF]'
                    : 'border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]'
                }`}
              >
                <Truck className="h-4 w-4" />
                <span>{t.checkout.delivery}</span>
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold ${
                  fulfillmentType === 'pickup'
                    ? 'border-[#292522] bg-[#292522] text-[#FFF3DF]'
                    : 'border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]'
                }`}
              >
                <Store className="h-4 w-4" />
                <span>{t.checkout.pickup}</span>
              </button>
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="space-y-4 pt-2">
                <div>
                  <label htmlFor="checkout-zone" className="text-xs font-bold">{t.checkout.zone}</label>
                  <select
                    id="checkout-zone"
                    value={deliveryZoneId ?? ''}
                    onChange={(e) => setDeliveryZoneId(Number(e.target.value))}
                    className="mt-1 h-11 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm focus:border-[#F15A3B] focus:outline-none"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {lang === 'ar' ? z.nameAr : z.nameEn} — {formatEgp(z.feeMinor, lang)} ({z.estimatedMinutes} min)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="checkout-address" className="flex items-center gap-1.5 text-xs font-bold">
                    <MapPin className="h-3.5 w-3.5 text-[#F15A3B]" />
                    <span>{t.checkout.address}</span>
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    value={addressText}
                    onChange={(e) => setAddressText(e.target.value)}
                    placeholder={t.checkout.addressPlaceholder}
                    className="mt-1 h-11 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm focus:border-[#F15A3B] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="checkout-notes" className="text-xs font-bold">{t.checkout.notes}</label>
              <textarea
                id="checkout-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-3 text-sm focus:border-[#F15A3B] focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-4 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6">
            <h2 className="font-display text-lg font-bold">{t.checkout.paymentMethod}</h2>
            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-4">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="accent-[#F15A3B]"
                />
                <span className="text-sm font-semibold">{t.checkout.cod}</span>
              </label>
              <label
                className={`flex items-center justify-between rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-4 ${
                  paymobConfigured ? 'cursor-pointer' : 'opacity-65'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!paymobConfigured}
                    checked={paymentMethod === 'paymob'}
                    onChange={() => setPaymentMethod('paymob')}
                    className="accent-[#F15A3B]"
                  />
                  <CreditCard className="h-4 w-4 text-[#64856A]" />
                  <span className="text-sm font-semibold">{t.checkout.paymob}</span>
                </div>
              </label>
              {!paymobConfigured && (
                <p className="text-xs text-[#292522]/65">{t.checkout.paymobUnconfigured}</p>
              )}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-4 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6">
            <h2 className="font-display text-lg font-bold">{t.cart.title}</h2>
            <div className="divide-y divide-[#E7D7BE] text-sm">
              {cart.items.map((item) => (
                <div key={item.id} className="flex justify-between py-2.5">
                  <span>
                    {item.quantity}× {lang === 'ar' ? item.titleSnapshotAr : item.titleSnapshotEn}
                  </span>
                  <span className="font-mono-num font-semibold">
                    {formatEgp(item.unitPriceMinor * item.quantity, lang)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 border-t border-[#E7D7BE] pt-4 text-sm">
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
                <span className="font-mono-num">{formatEgp(effectiveTax, lang)}</span>
              </div>
              <div className="flex justify-between text-[#292522]/75">
                <span>{t.cart.deliveryFee}</span>
                <span className="font-mono-num">{formatEgp(effectiveDeliveryFee, lang)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E7D7BE] pt-3 text-lg font-extrabold">
                <span>{t.cart.total}</span>
                <span className="font-mono-num text-[#F15A3B]">{formatEgp(effectiveTotal, lang)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#F15A3B] py-3.5 text-sm font-bold text-[#292522] transition-transform hover:brightness-95 disabled:opacity-50"
            >
              {submitting ? t.common.loading : t.checkout.placeOrder}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
