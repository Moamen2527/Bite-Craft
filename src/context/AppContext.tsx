import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { translations, type Lang } from '../i18n/translations';
import { apiFetch, getMemoryBearerToken, setMemoryBearerToken } from '../lib/api';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { BurgerConfig, PizzaConfig } from '../lib/pricing';

export interface AuthUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  preferredLang: string;
  roles: string[];
  permissions: string[];
}

export interface CartLineItem {
  id: number;
  itemType: 'product' | 'custom_burger' | 'custom_pizza';
  productId: number | null;
  creationId: number | null;
  titleSnapshotEn: string;
  titleSnapshotAr: string;
  unitPriceMinor: number;
  quantity: number;
  selectedSize: string | null;
  customConfig: Record<string, unknown> | null;
  imageUrl: string | null;
}

export interface CartSnapshot {
  items: CartLineItem[];
  couponCode: string | null;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StudioDraft {
  studioType: 'burger' | 'pizza';
  name: string;
  config: BurgerConfig | PizzaConfig;
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof translations)['en'] | (typeof translations)['ar'];
  user: AuthUser | null;
  authLoading: boolean;
  adminBootstrapRequired: boolean;
  envPasscodeConfigured: boolean;
  refreshAuth: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  setAdminSession: (token: string, user: AuthUser) => void;
  cart: CartSnapshot;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addProductToCart: (productId: number, selectedSize?: string, quantity?: number) => Promise<void>;
  addCustomToCart: (itemType: 'custom_burger' | 'custom_pizza', name: string, config: BurgerConfig | PizzaConfig, creationId?: number) => Promise<void>;
  updateCartQty: (itemId: number, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  applyCoupon: (code: string | null) => Promise<void>;
  studioDraft: StudioDraft | null;
  setStudioDraft: (draft: StudioDraft | null) => void;
  toasts: ToastMessage[];
  pushToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  currentPath: string;
  navigate: (to: string) => void;
}

const emptyCart: CartSnapshot = {
  items: [],
  couponCode: null,
  subtotalMinor: 0,
  discountMinor: 0,
  taxMinor: 0,
  deliveryFeeMinor: 0,
  totalMinor: 0,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('bitecraft.v1.lang');
    return saved === 'ar' ? 'ar' : 'en';
  });
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname + window.location.search);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminBootstrapRequired, setAdminBootstrapRequired] = useState(false);
  const [envPasscodeConfigured, setEnvPasscodeConfigured] = useState(false);
  const [cart, setCart] = useState<CartSnapshot>(emptyCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [studioDraft, setStudioDraft] = useState<StudioDraft | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem('bitecraft.v1.lang', next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) return;
    window.history.pushState({}, '', to);
    setCurrentPath(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch<CartSnapshot>('/api/cart');
      setCart(data);
    } catch {
      // Keep previous cart state on transient failure
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await apiFetch<{
        user: AuthUser | null;
        adminBootstrapRequired: boolean;
        envPasscodeConfigured: boolean;
      }>('/api/auth/me');
      if (!res.user && getMemoryBearerToken()) {
        setMemoryBearerToken(null);
      }
      setUser(res.user);
      setAdminBootstrapRequired(res.adminBootstrapRequired);
      setEnvPasscodeConfigured(res.envPasscodeConfigured);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await apiFetch('/api/cart/merge', { method: 'POST' }).catch(() => null);
      }
      await refreshAuth();
      await refreshCart();
    });
    return () => unsub();
  }, [refreshAuth, refreshCart]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      await apiFetch('/api/cart/merge', { method: 'POST' }).catch(() => null);
      await refreshAuth();
      await refreshCart();
      pushToast(lang === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Sign-in cancelled or failed', 'error');
    }
  }, [lang, pushToast, refreshAuth, refreshCart]);

  const setAdminSession = useCallback(
    (token: string, nextUser: AuthUser) => {
      setMemoryBearerToken(token);
      setUser(nextUser);
      setAdminBootstrapRequired(false);
      refreshCart();
    },
    [refreshCart],
  );

  const logout = useCallback(async () => {
    setMemoryBearerToken(null);
    await signOut(auth).catch(() => null);
    setUser(null);
    await refreshAuth();
    await refreshCart();
    pushToast(lang === 'ar' ? 'تم تسجيل الخروج' : 'Signed out', 'info');
  }, [lang, pushToast, refreshAuth, refreshCart]);

  const addProductToCart = useCallback(
    async (productId: number, selectedSize?: string, quantity = 1) => {
      try {
        const data = await apiFetch<CartSnapshot>('/api/cart/items', {
          method: 'POST',
          body: JSON.stringify({ itemType: 'product', productId, selectedSize, quantity }),
        });
        setCart(data);
        setCartOpen(true);
        pushToast(lang === 'ar' ? 'تمت الإضافة إلى السلة' : 'Added to your cart', 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Failed to add to cart', 'error');
      }
    },
    [lang, pushToast],
  );

  const addCustomToCart = useCallback(
    async (
      itemType: 'custom_burger' | 'custom_pizza',
      name: string,
      config: BurgerConfig | PizzaConfig,
      creationId?: number,
    ) => {
      try {
        const data = await apiFetch<CartSnapshot>('/api/cart/items', {
          method: 'POST',
          body: JSON.stringify({ itemType, name, config, quantity: 1, creationId }),
        });
        setCart(data);
        setCartOpen(true);
        pushToast(lang === 'ar' ? 'تمت إضافة تصميمك إلى السلة' : 'Custom creation added to cart', 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Failed to add creation to cart', 'error');
      }
    },
    [lang, pushToast],
  );

  const updateCartQty = useCallback(
    async (itemId: number, quantity: number) => {
      try {
        const data = await apiFetch<CartSnapshot>(`/api/cart/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify({ quantity }),
        });
        setCart(data);
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Failed to update quantity', 'error');
      }
    },
    [pushToast],
  );

  const removeCartItem = useCallback(
    async (itemId: number) => {
      try {
        const data = await apiFetch<CartSnapshot>(`/api/cart/items/${itemId}`, {
          method: 'DELETE',
        });
        setCart(data);
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Failed to remove item', 'error');
      }
    },
    [pushToast],
  );

  const applyCoupon = useCallback(
    async (code: string | null) => {
      try {
        const data = await apiFetch<CartSnapshot>('/api/cart/coupon', {
          method: 'POST',
          body: JSON.stringify({ code }),
        });
        setCart(data);
        pushToast(
          code
            ? lang === 'ar'
              ? 'تم تطبيق كود الخصم'
              : `Coupon ${code.toUpperCase()} applied`
            : lang === 'ar'
              ? 'تمت إزالة كود الخصم'
              : 'Coupon removed',
          'success',
        );
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Invalid coupon', 'error');
      }
    },
    [lang, pushToast],
  );

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: translations[lang],
        user,
        authLoading,
        adminBootstrapRequired,
        envPasscodeConfigured,
        refreshAuth,
        signInWithGoogle,
        logout,
        setAdminSession,
        cart,
        cartOpen,
        setCartOpen,
        refreshCart,
        addProductToCart,
        addCustomToCart,
        updateCartQty,
        removeCartItem,
        applyCoupon,
        studioDraft,
        setStudioDraft,
        toasts,
        pushToast,
        dismissToast,
        currentPath,
        navigate,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
