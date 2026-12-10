import { ShoppingBag, User, Globe, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Navbar() {
  const { lang, setLang, t, cart, setCartOpen, user, currentPath, navigate } = useApp();
  const pathname = currentPath.split('?')[0];
  const itemCount = cart.items.reduce((s, i) => s + i.quantity, 0);

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/menu', label: t.nav.menu },
    { href: '/studio/burger', label: t.nav.burgerStudio },
    { href: '/studio/pizza', label: t.nav.pizzaStudio },
    { href: '/community', label: t.nav.community },
  ];

  const isStaffOrAdmin =
    user?.roles.some((r) =>
      ['super_admin', 'admin', 'manager', 'order_manager', 'kitchen_staff', 'inventory_manager', 'marketing_manager', 'customer_support'].includes(r),
    ) ?? false;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E7D7BE] bg-[#FFF3DF]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3 lg:gap-8">
          {/* Zone 1: Brand Mark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F15A3B]"
            aria-label="BiteCraft Home"
          >
            <img
              src="/assets/bitecraft-logo.png"
              alt="BiteCraft"
              referrerPolicy="no-referrer"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(link.href);
                  }}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[#F15A3B] text-[#292522] font-semibold'
                      : 'border-transparent text-[#292522]/75 hover:border-[#E7D7BE] hover:text-[#292522]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-2.5 sm:px-3 text-xs font-semibold text-[#292522] transition-colors hover:border-[#292522]/30 whitespace-nowrap shrink-0"
              aria-label={lang === 'en' ? 'Switch to Arabic' : 'التبديل إلى الإنجليزية'}
            >
              <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#64856A]" />
              <span>{lang === 'en' ? 'العربية' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-3 text-xs font-semibold text-[#292522] transition-colors hover:border-[#292522]/30 whitespace-nowrap shrink-0"
              aria-label={t.nav.admin}
            >
              <ShieldCheck className="h-4 w-4 text-[#F15A3B]" />
              <span>{isStaffOrAdmin ? t.nav.admin : t.nav.admin}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/account')}
              className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-2.5 sm:px-3 text-xs font-semibold text-[#292522] transition-colors hover:border-[#292522]/30 whitespace-nowrap shrink-0"
              aria-label={t.nav.account}
            >
              <User className="h-4 w-4" />
              <span className="hidden lg:inline max-w-[110px] truncate">{user ? user.name : t.nav.account}</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex h-9 sm:h-10 items-center gap-1.5 sm:gap-2 rounded-lg bg-[#F15A3B] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-[#292522] transition-transform hover:brightness-95 active:scale-[0.98] whitespace-nowrap shrink-0"
              aria-label={`${t.nav.cart} (${itemCount})`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">{t.nav.cart}</span>
              <span className="font-mono-num rounded bg-[#292522] px-1.5 py-0.5 text-xs font-bold text-[#FFF3DF]">
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom bar outside sticky header */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[#E7D7BE] bg-[#FFF3DF] py-2 px-1 md:hidden"
      >
        {navLinks.map((link) => {
          const active = pathname === link.href;
          return (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                navigate(link.href);
              }}
              className={`px-1.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                active ? 'text-[#F15A3B]' : 'text-[#292522]/80'
              }`}
            >
              {link.label}
            </a>
          );
        })}
      </nav>
    </>
  );
}
