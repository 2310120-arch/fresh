import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  CartItemInput,
  CartQuote,
  Category,
  Customer,
  Locale,
  SlotType,
  Zone,
} from '../shared/types';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  zones: Zone[];
  selectedZone: Zone | null;
  setSelectedZoneId: (id: string) => void;
  categories: Category[];
  cartItems: CartItemInput[];
  cartQuote: CartQuote | null;
  cartCount: number;
  couponCode: string | null;
  setCouponCode: (code: string | null) => void;
  slotType: SlotType;
  setSlotType: (t: SlotType) => void;
  addToCart: (productId: string, variantId: string, qty?: number, productName?: string) => void;
  updateCartQty: (productId: string, variantId: string, qty: number) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  recentlyViewed: string[];
  recordRecentlyViewed: (slug: string) => void;
  customer: Customer | null;
  setCustomer: (c: Customer | null) => void;
  refreshCustomer: () => Promise<void>;
  route: string;
  navigate: (to: string) => void;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  isLoadingBootstrap: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readStorage<Locale>('fb_locale', 'en'));
  const [zones, setZones] = useState<Zone[]>([]);
  const [selectedZoneId, setSelectedZoneIdState] = useState<string>(() =>
    readStorage<string>('fb_zone', 'zone-dhaka-north')
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [cartItems, setCartItems] = useState<CartItemInput[]>(() => readStorage<CartItemInput[]>('fb_cart', []));
  const [couponCode, setCouponCodeState] = useState<string | null>(() => readStorage<string | null>('fb_coupon', null));
  const [slotType, setSlotType] = useState<SlotType>('standard');
  const [cartQuote, setCartQuote] = useState<CartQuote | null>(null);
  const [wishlist, setWishlist] = useState<string[]>(() => readStorage<string[]>('fb_wishlist', ['prod-1', 'prod-3']));
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => readStorage<string[]>('fb_recent', []));
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);
  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isLoadingBootstrap, setIsLoadingBootstrap] = useState(true);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setLocale = useCallback((loc: Locale) => {
    setLocaleState(loc);
    localStorage.setItem('fb_locale', JSON.stringify(loc));
    document.documentElement.lang = loc === 'bn' ? 'bn' : 'en';
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'bn' : 'en');
  }, [locale, setLocale]);

  const setSelectedZoneId = useCallback(
    (id: string) => {
      setSelectedZoneIdState(id);
      localStorage.setItem('fb_zone', JSON.stringify(id));
      const zone = zones.find((z) => z.id === id);
      if (zone) {
        pushToast(
          locale === 'bn'
            ? `ডেলিভারি জোন পরিবর্তিত হয়েছে: ${zone.nameBn}`
            : `Delivery zone updated to ${zone.nameEn}`,
          'info'
        );
      }
    },
    [zones, locale, pushToast]
  );

  const setCouponCode = useCallback((code: string | null) => {
    setCouponCodeState(code);
    localStorage.setItem('fb_coupon', JSON.stringify(code));
  }, []);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/auth/me');
      if (res.ok) {
        const data = await res.json();
        setCustomer(data.customer ?? null);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === 'bn' ? 'bn' : 'en';
    Promise.all([
      fetch('/api/v1/zones').then((r) => r.json()),
      fetch('/api/v1/categories').then((r) => r.json()),
      fetch('/api/v1/auth/me').then((r) => r.json()),
    ])
      .then(([zRes, cRes, aRes]) => {
        setZones(zRes.zones ?? []);
        setCategories(cRes.categories ?? []);
        setCustomer(aRes.customer ?? null);
      })
      .finally(() => setIsLoadingBootstrap(false));
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const normalized = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname + window.location.search !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setRoute(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    localStorage.setItem('fb_cart', JSON.stringify(cartItems));
    let cancelled = false;
    fetch('/api/v1/cart/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zoneId: selectedZoneId,
        items: cartItems,
        couponCode,
        slotType,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data.quote) {
          setCartQuote(data.quote);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [cartItems, selectedZoneId, couponCode, slotType]);

  const addToCart = useCallback(
    (productId: string, variantId: string, qty = 1, productName?: string) => {
      setCartItems((prev) => {
        const idx = prev.findIndex((i) => i.productId === productId && i.variantId === variantId);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qty };
          return copy;
        }
        return [...prev, { productId, variantId, quantity: qty }];
      });
      pushToast(
        productName
          ? locale === 'bn'
            ? `${productName} ঝুড়িতে যোগ হয়েছে`
            : `Added ${productName} to basket`
          : locale === 'bn'
            ? 'ঝুড়িতে যোগ করা হয়েছে'
            : 'Added to basket',
        'success'
      );
    },
    [locale, pushToast]
  );

  const updateCartQty = useCallback((productId: string, variantId: string, qty: number) => {
    setCartItems((prev) => {
      if (qty <= 0) {
        return prev.filter((i) => !(i.productId === productId && i.variantId === variantId));
      }
      return prev.map((i) =>
        i.productId === productId && i.variantId === variantId ? { ...i, quantity: qty } : i
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setCouponCode(null);
  }, [setCouponCode]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        localStorage.setItem('fb_wishlist', JSON.stringify(next));
        pushToast(
          exists
            ? locale === 'bn'
              ? 'পছন্দের তালিকা থেকে সরানো হয়েছে'
              : 'Removed from saved items'
            : locale === 'bn'
              ? 'পছন্দের তালিকায় সংরক্ষিত হয়েছে'
              : 'Saved to wishlist',
          'info'
        );
        return next;
      });
    },
    [locale, pushToast]
  );

  const recordRecentlyViewed = useCallback((slug: string) => {
    setRecentlyViewed((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 8);
      localStorage.setItem('fb_recent', JSON.stringify(next));
      return next;
    });
  }, []);

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? zones[0] ?? null,
    [zones, selectedZoneId]
  );

  const cartCount = useMemo(() => cartItems.reduce((sum, i) => sum + i.quantity, 0), [cartItems]);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        zones,
        selectedZone,
        setSelectedZoneId,
        categories,
        cartItems,
        cartQuote,
        cartCount,
        couponCode,
        setCouponCode,
        slotType,
        setSlotType,
        addToCart,
        updateCartQty,
        clearCart,
        wishlist,
        toggleWishlist,
        recentlyViewed,
        recordRecentlyViewed,
        customer,
        setCustomer,
        refreshCustomer,
        route,
        navigate,
        isCartDrawerOpen,
        setCartDrawerOpen,
        isAuthModalOpen,
        setAuthModalOpen,
        toasts,
        pushToast,
        dismissToast,
        isLoadingBootstrap,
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
