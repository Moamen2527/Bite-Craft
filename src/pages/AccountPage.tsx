import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Heart,
  LogOut,
  MapPin,
  Package,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  User,
  Wand2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { type BurgerConfig, formatEgp, type PizzaConfig } from '../lib/pricing';

interface OrderItemRow {
  id: number;
  titleSnapshotEn: string;
  titleSnapshotAr: string;
  unitPriceMinor: number;
  quantity: number;
  lineTotalMinor: number;
  selectedSize: string | null;
}

interface OrderRow {
  id: number;
  orderNumber: string;
  fulfillmentType: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
  createdAt: string;
  items: OrderItemRow[];
}

interface AddressRow {
  id: number;
  label: string;
  street: string;
  building: string | null;
  city: string;
  phone: string;
  isDefault: boolean;
}

interface FavoriteRow {
  favoriteId: number;
  product: {
    id: number;
    slug: string;
    nameEn: string;
    nameAr: string;
    priceMinor: number;
    imageUrl: string;
  };
}

interface CreationRow {
  id: number;
  studioType: 'burger' | 'pizza';
  name: string;
  configJson: BurgerConfig | PizzaConfig;
  computedPriceMinor: number;
  createdAt: string;
}

interface NotificationRow {
  id: number;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  isRead: boolean;
  createdAt: string;
}

export function AccountPage() {
  const { lang, t, user, signInWithGoogle, logout, refreshAuth, refreshCart, setCartOpen, setStudioDraft, navigate, pushToast } = useApp();

  const [tab, setTab] = useState<'orders' | 'profile' | 'addresses' | 'favorites' | 'creations' | 'notifications'>('orders');
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRow[]>([]);
  const [creations, setCreations] = useState<CreationRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [newAddress, setNewAddress] = useState({ label: 'Home', street: '', building: '', city: 'Cairo', phone: '' });

  useEffect(() => {
    setProfileName(user?.name || '');
    setProfilePhone(user?.phone || '');
  }, [user]);

  const loadAccountData = useCallback(async () => {
    try {
      const ordRes = await apiFetch<{ orders: OrderRow[] }>('/api/orders');
      setOrders(ordRes.orders);
      if (user) {
        const [addrRes, favRes, creRes, notifRes] = await Promise.all([
          apiFetch<{ addresses: AddressRow[] }>('/api/users/me/addresses'),
          apiFetch<{ favorites: FavoriteRow[] }>('/api/users/me/favorites'),
          apiFetch<{ creations: CreationRow[] }>('/api/custom-creations'),
          apiFetch<{ notifications: NotificationRow[] }>('/api/users/me/notifications'),
        ]);
        setAddresses(addrRes.addresses);
        setFavorites(favRes.favorites);
        setCreations(creRes.creations);
        setNotifications(notifRes.notifications);
      }
    } catch {
      // ignore transient auth load
    }
  }, [user]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: profileName, phone: profilePhone || null, preferredLang: lang }),
      });
      await refreshAuth();
      pushToast(lang === 'ar' ? 'تم تحديث البيانات' : 'Profile updated', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/users/me/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...newAddress, isDefault: addresses.length === 0 }),
      });
      setNewAddress({ label: 'Home', street: '', building: '', city: 'Cairo', phone: '' });
      await loadAccountData();
      pushToast('Address saved', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      await apiFetch(`/api/users/me/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleReorder = async (orderId: number) => {
    try {
      await apiFetch(`/api/orders/${orderId}/reorder`, { method: 'POST' });
      await refreshCart();
      setCartOpen(true);
      pushToast(lang === 'ar' ? 'تمت إضافة الطلب للسلة' : 'Items added to your cart', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handlePrintReceipt = (order: OrderRow) => {
    const win = document.createElement('iframe');
    win.style.position = 'fixed';
    win.style.right = '0';
    win.style.bottom = '0';
    win.style.width = '0';
    win.style.height = '0';
    win.style.border = '0';
    document.body.appendChild(win);
    const doc = win.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <html><head><title>${order.orderNumber}</title>
        <style>body{font-family:sans-serif;padding:24px;color:#292522;} table{width:100%;border-collapse:collapse;margin-top:16px;} td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left;}</style>
        </head><body>
          <h1>BiteCraft Receipt — ${order.orderNumber}</h1>
          <p>Date: ${new Date(order.createdAt).toLocaleString()} | Status: ${order.status}</p>
          <table><thead><tr><th>Item</th><th>Qty</th><th>Total</th></tr></thead><tbody>
          ${order.items.map((it) => `<tr><td>${it.titleSnapshotEn}</td><td>${it.quantity}</td><td>${(it.lineTotalMinor / 100).toFixed(2)} EGP</td></tr>`).join('')}
          </tbody></table>
          <h3>Total: ${(order.totalMinor / 100).toFixed(2)} EGP</h3>
        </body></html>
      `);
      doc.close();
      win.contentWindow?.focus();
      win.contentWindow?.print();
      window.setTimeout(() => document.body.removeChild(win), 1500);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 pb-24 md:pb-12 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#292522] text-lg font-bold text-[#FFF3DF]">
            {user ? user.name.slice(0, 2).toUpperCase() : <User className="h-6 w-6" />}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#292522]">
              {user ? user.name : t.account.title}
            </h1>
            <p className="text-xs text-[#292522]/70">
              {user ? user.email : t.account.signInPrompt}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!user ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="h-10 rounded-lg bg-[#F15A3B] px-5 text-sm font-bold text-[#292522] hover:brightness-95"
            >
              {t.account.signInGoogle}
            </button>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-4 text-xs font-semibold text-[#292522]"
            >
              <LogOut className="h-4 w-4" />
              {t.nav.signOut}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E7D7BE] pb-3">
        {(
          [
            { id: 'orders', label: t.account.orders, icon: Package },
            { id: 'creations', label: t.account.creations, icon: Sparkles },
            { id: 'favorites', label: t.account.favorites, icon: Heart },
            { id: 'addresses', label: t.account.addresses, icon: MapPin },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'profile', label: t.account.profile, icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition ${
                active
                  ? 'bg-[#292522] text-[#FFF3DF]'
                  : 'border border-[#E7D7BE] bg-[#FFF8EC] text-[#292522]/75 hover:text-[#292522]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-10 text-center text-sm text-[#292522]/70">
              {lang === 'ar' ? 'لا توجد طلبات بعد.' : 'No orders placed in this session yet.'}
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7D7BE] pb-3">
                  <div>
                    <div className="font-mono-num text-base font-bold text-[#292522]">{ord.orderNumber}</div>
                    <div className="text-xs text-[#292522]/65">
                      {new Date(ord.createdAt).toLocaleString()} · {ord.fulfillmentType} · {ord.paymentMethod.toUpperCase()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase text-[#64856A]">
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono-num text-lg font-bold text-[#292522]">
                      {formatEgp(ord.totalMinor, lang)}
                    </span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-sm text-[#292522]/85">
                  {ord.items.map((it) => (
                    <li key={it.id} className="flex justify-between">
                      <span>
                        {it.quantity}x {lang === 'ar' ? it.titleSnapshotAr : it.titleSnapshotEn}
                        {it.selectedSize ? ` (${it.selectedSize})` : ''}
                      </span>
                      <span className="font-mono-num font-semibold">{formatEgp(it.lineTotalMinor, lang)}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handlePrintReceipt(ord)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs font-semibold text-[#292522]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    {t.common.print}
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={() => handleReorder(ord.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-3.5 text-xs font-bold text-[#292522]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t.account.reorder}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Creations Tab */}
      {tab === 'creations' && (
        <div className="grid gap-4 md:grid-cols-2">
          {!user ? (
            <div className="col-span-2 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 text-center text-sm">
              {t.account.signInPrompt}
            </div>
          ) : creations.length === 0 ? (
            <div className="col-span-2 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 text-center text-sm text-[#292522]/70">
              No saved creations yet. Visit the 3D Burger or Pizza Studio to design one!
            </div>
          ) : (
            creations.map((c) => (
              <div key={c.id} className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase text-[#F15A3B]">{c.studioType}</span>
                  <h3 className="font-display text-lg font-bold text-[#292522]">{c.name}</h3>
                  <div className="font-mono-num text-sm font-semibold text-[#292522]/75">
                    {formatEgp(c.computedPriceMinor, lang)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStudioDraft({ studioType: c.studioType, name: c.name, config: c.configJson });
                    navigate(c.studioType === 'burger' ? '/studio/burger' : '/studio/pizza');
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-3.5 text-xs font-bold text-[#292522]"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Open in Studio
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Favorites Tab */}
      {tab === 'favorites' && (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {!user ? (
            <div className="col-span-3 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 text-center text-sm">
              {t.account.signInPrompt}
            </div>
          ) : favorites.length === 0 ? (
            <div className="col-span-3 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 text-center text-sm text-[#292522]/70">
              No favorites saved yet.
            </div>
          ) : (
            favorites.map((fav) => (
              <a
                key={fav.favoriteId}
                href={`/product/${fav.product.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/product/${fav.product.slug}`);
                }}
                className="overflow-hidden rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] transition hover:border-[#292522]/30"
              >
                <img src={fav.product.imageUrl} alt={fav.product.nameEn} className="h-40 w-full object-cover" />
                <div className="p-4">
                  <h3 className="font-display font-bold text-[#292522]">
                    {lang === 'ar' ? fav.product.nameAr : fav.product.nameEn}
                  </h3>
                  <div className="font-mono-num text-sm font-bold text-[#F15A3B] mt-1">
                    {formatEgp(fav.product.priceMinor, lang)}
                  </div>
                </div>
              </a>
            ))
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {addresses.map((addr) => (
              <div key={addr.id} className="flex items-start justify-between rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-4">
                <div>
                  <div className="text-sm font-bold text-[#292522]">{addr.label}</div>
                  <div className="text-xs text-[#292522]/75 mt-1">
                    {addr.street} {addr.building ? `, Bldg ${addr.building}` : ''}, {addr.city}
                  </div>
                  <div className="font-mono-num text-xs text-[#292522]/60 mt-1">{addr.phone}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  aria-label={`Delete address ${addr.label}`}
                  className="text-[#292522]/50 hover:text-[#F15A3B]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {user && (
            <form onSubmit={handleAddAddress} className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-[#292522]">{t.account.addAddress}</h2>
              <input
                type="text"
                required
                placeholder="Label (Home, Office)"
                value={newAddress.label}
                onChange={(e) => setNewAddress((a) => ({ ...a, label: e.target.value }))}
                className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Street Address"
                value={newAddress.street}
                onChange={(e) => setNewAddress((a) => ({ ...a, street: e.target.value }))}
                className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Building"
                  value={newAddress.building}
                  onChange={(e) => setNewAddress((a) => ({ ...a, building: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress((a) => ({ ...a, phone: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm"
                />
              </div>
              <button type="submit" className="h-10 w-full rounded-lg bg-[#F15A3B] text-sm font-bold text-[#292522]">
                {t.account.addAddress}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Notifications Tab */}
      {tab === 'notifications' && (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 text-center text-sm text-[#292522]/70">
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-4 flex justify-between gap-4">
                <div>
                  <div className="font-bold text-sm text-[#292522]">{lang === 'ar' ? n.titleAr : n.titleEn}</div>
                  <div className="text-xs text-[#292522]/75 mt-1">{lang === 'ar' ? n.bodyAr : n.bodyEn}</div>
                </div>
                <span className="text-[11px] text-[#292522]/50 whitespace-nowrap">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && user && (
        <form onSubmit={handleSaveProfile} className="max-w-lg rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6 space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold text-[#292522]/75 mb-1">
              {t.checkout.fullName}
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className="block text-xs font-semibold text-[#292522]/75 mb-1">
              {t.checkout.phone}
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-sm"
            />
          </div>
          <button type="submit" className="h-10 rounded-lg bg-[#F15A3B] px-5 text-sm font-bold text-[#292522]">
            {t.account.saveProfile}
          </button>
        </form>
      )}
    </div>
  );
}
