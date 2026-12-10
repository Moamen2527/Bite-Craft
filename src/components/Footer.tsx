import { useApp } from '../context/AppContext';

export function Footer() {
  const { lang, t, navigate } = useApp();

  return (
    <footer className="mt-16 border-t border-[#E7D7BE] bg-[#292522] pb-20 text-[#FFF3DF] md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="space-y-3">
          <img
            src="/assets/bitecraft-logo.png"
            alt="BiteCraft"
            referrerPolicy="no-referrer"
            className="h-12 w-auto object-contain"
          />
          <p className="text-sm font-semibold text-[#FFC64A]">{t.brand.slogan}</p>
          <p className="text-xs leading-relaxed text-[#FFF3DF]/70">
            {lang === 'ar'
              ? 'منصة بايت كرافت للمطاعم التفاعلية: اطلب من القائمة أو صمّم برجرك وبيتزتك في الاستوديو ثلاثي الأبعاد.'
              : 'Artisan smashed burgers, stone-baked sourdough pizzas, and interactive 3D culinary studios in Cairo.'}
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-[#FFC64A]">
            {lang === 'ar' ? 'استكشف' : 'Explore'}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[#FFF3DF]/80">
            <li>
              <a href="/menu" onClick={(e) => { e.preventDefault(); navigate('/menu'); }} className="hover:text-[#FFC64A]">
                {t.nav.menu}
              </a>
            </li>
            <li>
              <a href="/studio/burger" onClick={(e) => { e.preventDefault(); navigate('/studio/burger'); }} className="hover:text-[#FFC64A]">
                {t.nav.burgerStudio}
              </a>
            </li>
            <li>
              <a href="/studio/pizza" onClick={(e) => { e.preventDefault(); navigate('/studio/pizza'); }} className="hover:text-[#FFC64A]">
                {t.nav.pizzaStudio}
              </a>
            </li>
            <li>
              <a href="/community" onClick={(e) => { e.preventDefault(); navigate('/community'); }} className="hover:text-[#FFC64A]">
                {t.nav.community}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-[#FFC64A]">
            {lang === 'ar' ? 'الحساب والإدارة' : 'Platform'}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[#FFF3DF]/80">
            <li>
              <a href="/account" onClick={(e) => { e.preventDefault(); navigate('/account'); }} className="hover:text-[#FFC64A]">
                {t.nav.account}
              </a>
            </li>
            <li>
              <a href="/checkout" onClick={(e) => { e.preventDefault(); navigate('/checkout'); }} className="hover:text-[#FFC64A]">
                {t.cart.checkout}
              </a>
            </li>
            <li>
              <a href="/admin" onClick={(e) => { e.preventDefault(); navigate('/admin'); }} className="hover:text-[#FFC64A]">
                {t.nav.admin}
              </a>
            </li>
            <li>
              <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:text-[#FFC64A]">
                OpenAPI Specification
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-[#FFC64A]">
            {lang === 'ar' ? 'المطبخ والتواصل' : 'Kitchen & Hours'}
          </h3>
          <div className="mt-3 space-y-2 text-sm text-[#FFF3DF]/80">
            <p>{lang === 'ar' ? '14 شارع 9، المعادي، القاهرة' : '14 Road 9, Maadi, Cairo, Egypt'}</p>
            <p className="font-mono-num">+20 2 2555 0199</p>
            <p>{lang === 'ar' ? 'يومياً 11:00 صباحاً – 2:00 بعد منتصف الليل' : 'Daily 11:00 AM – 2:00 AM'}</p>
          </div>
        </div>
      </div>

      <div className="border-t border-[#FFF3DF]/10 px-4 pt-6 text-center text-xs text-[#FFF3DF]/60">
        © {new Date().getFullYear()} BiteCraft. {t.brand.secondarySlogan}
      </div>
    </footer>
  );
}
