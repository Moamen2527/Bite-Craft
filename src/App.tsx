/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { X } from 'lucide-react';
import { AiChefWidget } from './components/AiChefWidget';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AppProvider, useApp } from './context/AppContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BurgerStudioPage } from './pages/BurgerStudioPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CommunityPage } from './pages/CommunityPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { PizzaStudioPage } from './pages/PizzaStudioPage';
import { ProductDetailPage } from './pages/ProductDetailPage';

function ToastRegion() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 end-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.type === 'error'
              ? 'border-[#F15A3B] bg-[#292522] text-[#FFF3DF]'
              : toast.type === 'success'
                ? 'border-[#64856A] bg-[#292522] text-[#FFF3DF]'
                : 'border-[#E7D7BE] bg-[#FFF8EC] text-[#292522]'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function AppShell() {
  const { currentPath } = useApp();
  const pathname = currentPath.split('?')[0] || '/';
  const isAdminRoute = pathname.startsWith('/admin');

  const renderPage = () => {
    if (pathname === '/' || pathname === '') return <HomePage />;
    if (pathname === '/menu') return <MenuPage />;
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.slice('/product/'.length));
      return <ProductDetailPage slug={slug} />;
    }
    if (pathname === '/studio/burger') return <BurgerStudioPage />;
    if (pathname === '/studio/pizza') return <PizzaStudioPage />;
    if (pathname === '/community') return <CommunityPage />;
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname === '/account') return <AccountPage />;
    if (isAdminRoute) return <AdminDashboardPage />;
    return <HomePage />;
  };

  if (isAdminRoute) {
    return (
      <>
        {renderPage()}
        <ToastRegion />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF3DF] text-[#292522]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CartDrawer />
      <AiChefWidget />
      <ToastRegion />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
