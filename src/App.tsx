import React from 'react';
import { CheckCircle2, Info, X, AlertTriangle, ShoppingBasket } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { formatBDT } from './shared/money';
import { Header } from './components/ui/Header';
import { Footer } from './components/ui/Footer';
import { CartDrawer } from './components/ui/CartDrawer';
import { AuthModal } from './components/ui/AuthModal';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { AccountPage } from './pages/AccountPage';
import { WishlistPage } from './pages/WishlistPage';
import { AboutPage, ContactPage } from './pages/AboutContactPages';
import { AdminPage } from './pages/AdminPage';

function ToastShelf() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 right-4 z-50 flex flex-col gap-2 sm:bottom-6 max-w-sm"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'error' ? AlertTriangle : toast.tone === 'info' ? Info : CheckCircle2;
        const style =
          toast.tone === 'error'
            ? 'bg-[#93000A] text-white'
            : toast.tone === 'info'
            ? 'bg-[#1C2922] text-white'
            : 'bg-[#174D35] text-white';

        return (
          <div
            key={toast.id}
            className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold shadow-lg ${style}`}
          >
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function MobileBasketStrip() {
  const { route, cartCount, cartQuote, locale, setCartDrawerOpen } = useApp();
  const path = route.split('?')[0];
  if (cartCount === 0 || path.startsWith('/product/') || path === '/cart' || path === '/checkout') {
    return null;
  }

  return (
    <div className="fixed bottom-3 left-4 right-4 z-30 md:hidden">
      <button
        type="button"
        onClick={() => setCartDrawerOpen(true)}
        className="flex min-h-[48px] w-full items-center justify-between rounded-full bg-[#174D35] px-5 text-white shadow-card-hover"
      >
        <span className="inline-flex items-center gap-2 text-xs font-semibold">
          <ShoppingBasket className="h-4 w-4 text-[#F4B942]" />
          <span className="tabular-nums">
            {cartCount} {locale === 'bn' ? 'টি পণ্য' : cartCount === 1 ? 'item' : 'items'}
          </span>
        </span>
        <span className="font-display text-sm font-bold tabular-nums">
          {formatBDT(cartQuote?.grandTotalPoisha ?? 0, locale)} · {locale === 'bn' ? 'ঝুড়ি দেখুন' : 'View Basket'}
        </span>
      </button>
    </div>
  );
}

function RouterView() {
  const { route, navigate } = useApp();
  const path = route.split('?')[0];

  if (path === '/' || path === '') {
    return <HomePage />;
  }
  if (path === '/shop') {
    return <ShopPage />;
  }
  if (path.startsWith('/product/')) {
    const slug = decodeURIComponent(path.replace('/product/', '').split('/')[0]);
    return <ProductDetailPage slug={slug} />;
  }
  if (path === '/cart') {
    return <CartPage />;
  }
  if (path === '/checkout') {
    return <CheckoutPage />;
  }
  if (path.startsWith('/orders/')) {
    const orderId = decodeURIComponent(path.replace('/orders/', '').split('/')[0]);
    return <OrderConfirmationPage orderId={orderId} />;
  }
  if (path === '/account') {
    return <AccountPage />;
  }
  if (path === '/wishlist') {
    return <WishlistPage />;
  }
  if (path === '/about') {
    return <AboutPage />;
  }
  if (path === '/contact') {
    return <ContactPage />;
  }
  if (path === '/admin') {
    return <AdminPage />;
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-bold text-[#1C2922]">Page Not Found</h1>
      <p className="mt-2 text-sm text-[#78837B]">
        The aisle or order page you requested could not be found.
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mt-5 min-h-[44px] rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white"
      >
        Back to FreshBasket Home
      </button>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <div className="flex min-h-screen flex-col bg-[#F7F8F2] text-[#1C2922]">
        <Header />
        <main className="flex-1">
          <RouterView />
        </main>
        <Footer />
        <CartDrawer />
        <AuthModal />
        <MobileBasketStrip />
        <ToastShelf />
      </div>
    </AppProvider>
  );
}
