import { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Box,
  Boxes,
  ClipboardList,
  FileSpreadsheet,
  FolderTree,
  Globe,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquareWarning,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Tag,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { AdminCatalogOrders } from '../components/admin/AdminCatalogOrders';
import { AdminOperations } from '../components/admin/AdminOperations';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminStudioAssets } from '../components/admin/AdminStudioAssets';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { hasPermission } from '../lib/pricing';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'ingredients'
  | 'model-assets'
  | 'ai-logs'
  | 'orders'
  | 'customers'
  | 'promotions'
  | 'inventory'
  | 'community'
  | 'reviews'
  | 'cms'
  | 'delivery'
  | 'staff'
  | 'audit'
  | 'reports'
  | 'settings';

export function AdminDashboardPage() {
  const {
    lang,
    setLang,
    t,
    user,
    authLoading,
    adminBootstrapRequired,
    envPasscodeConfigured,
    setAdminSession,
    signInWithGoogle,
    logout,
    navigate,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [claimForm, setClaimForm] = useState({ name: '', email: '', password: '' });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const isStaffUser = Boolean(
    user &&
      user.roles.some((r) =>
        [
          'super_admin',
          'admin',
          'manager',
          'order_manager',
          'kitchen_staff',
          'inventory_manager',
          'marketing_manager',
          'customer_support',
        ].includes(r),
      ),
  );

  const navItems: Array<{ id: AdminTab; label: string; perm: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: t.admin.overview, perm: 'dashboard.view', icon: LayoutDashboard },
    { id: 'orders', label: t.admin.orders, perm: 'orders.view', icon: ClipboardList },
    { id: 'products', label: t.admin.products, perm: 'products.manage', icon: UtensilsCrossed },
    { id: 'categories', label: t.admin.categories, perm: 'categories.manage', icon: FolderTree },
    { id: 'ingredients', label: t.admin.ingredients, perm: 'ingredients.manage', icon: Sliders },
    { id: 'model-assets', label: lang === 'ar' ? 'أصول 3D (GLB)' : '3D Model Assets', perm: 'ingredients.manage', icon: Box },
    { id: 'ai-logs', label: lang === 'ar' ? 'سجل الشيف الذكي' : 'AI Chef Logs', perm: 'dashboard.view', icon: Sparkles },
    { id: 'inventory', label: t.admin.inventory, perm: 'inventory.manage', icon: Boxes },
    { id: 'customers', label: t.admin.customers, perm: 'customers.view', icon: Users },
    { id: 'promotions', label: t.admin.promotions, perm: 'promotions.manage', icon: Tag },
    { id: 'community', label: t.admin.community, perm: 'community.moderate', icon: MessageSquareWarning },
    { id: 'reviews', label: t.admin.reviews, perm: 'reviews.moderate', icon: Star },
    { id: 'cms', label: t.admin.cms, perm: 'cms.manage', icon: BarChart3 },
    { id: 'delivery', label: t.admin.delivery, perm: 'delivery.manage', icon: MapPin },
    { id: 'staff', label: t.admin.staff, perm: 'staff.manage', icon: ShieldCheck },
    { id: 'audit', label: t.admin.audit, perm: 'audit.view', icon: Activity },
    { id: 'reports', label: t.admin.reports, perm: 'reports.export', icon: FileSpreadsheet },
    { id: 'settings', label: t.admin.settings, perm: 'settings.manage', icon: Settings },
  ];

  const handleClaimSuperAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: any }>('/api/auth/admin-claim', {
        method: 'POST',
        body: JSON.stringify(claimForm),
      });
      setAdminSession(res.token, res.user);
      pushToast('Super Admin account created and signed in', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Claim failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: any }>('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      setAdminSession(res.token, res.user);
      pushToast('Signed in to BiteCraft Control Center', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Invalid credentials', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#292522] text-[#FFF3DF] text-sm">
        {t.common.loading}
      </div>
    );
  }

  // Gate: Bootstrap Claim or Staff Login
  if (!isStaffUser) {
    return (
      <div className="min-h-screen bg-[#292522] px-4 py-12 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-[#E7D7BE]/20 bg-[#FFF3DF] p-8 space-y-6">
          <div className="flex items-center justify-between">
            <img src="/assets/bitecraft-logo.png" alt="BiteCraft" className="h-10 w-auto object-contain" />
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#292522]/75 hover:text-[#292522]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.admin.backToStore}
            </button>
          </div>

          {adminBootstrapRequired ? (
            <form onSubmit={handleClaimSuperAdmin} className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#F15A3B]">First-Run Setup</p>
                <h1 className="font-display text-2xl font-bold text-[#292522] mt-1">Claim Super Admin</h1>
                <p className="text-xs text-[#292522]/75 mt-1">
                  Create the initial Super Admin account for this BiteCraft deployment. This one-time setup locks automatically after completion.
                </p>
              </div>
              <div>
                <label htmlFor="claim-name" className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  id="claim-name"
                  required
                  value={claimForm.name}
                  onChange={(e) => setClaimForm({ ...claimForm, name: e.target.value })}
                  placeholder="Executive Chef / Owner"
                  className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="claim-email" className="block text-xs font-semibold mb-1">Admin Email</label>
                <input
                  id="claim-email"
                  type="email"
                  required
                  value={claimForm.email}
                  onChange={(e) => setClaimForm({ ...claimForm, email: e.target.value })}
                  placeholder="owner@bitecraft.com"
                  className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="claim-pass" className="block text-xs font-semibold mb-1">Password (min 8 chars)</label>
                <input
                  id="claim-pass"
                  type="password"
                  minLength={8}
                  required
                  value={claimForm.password}
                  onChange={(e) => setClaimForm({ ...claimForm, password: e.target.value })}
                  className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-xl bg-[#F15A3B] text-sm font-bold text-[#292522] hover:brightness-95"
              >
                Create Super Admin & Enter Dashboard
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#F15A3B]">RBAC Protected</p>
                <h1 className="font-display text-2xl font-bold text-[#292522] mt-1">{t.admin.title}</h1>
                <p className="text-xs text-[#292522]/75 mt-1">
                  {user
                    ? `Signed in as ${user.email}, which does not hold staff permissions.`
                    : envPasscodeConfigured
                      ? 'Enter staff credentials or the configured Super Admin passcode.'
                      : 'Sign in with your staff credentials or Google account.'}
                </p>
              </div>
              <form onSubmit={handleAdminLogin} className="space-y-3">
                <input
                  type="email"
                  placeholder="Staff Email"
                  required={!envPasscodeConfigured}
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-3 text-sm"
                />
                <input
                  type="password"
                  required
                  placeholder={envPasscodeConfigured ? 'Password or Super Admin Passcode' : 'Password'}
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="h-10 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-3 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 w-full rounded-xl bg-[#F15A3B] text-sm font-bold text-[#292522]"
                >
                  Sign In to Admin
                </button>
              </form>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="h-10 w-full rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] text-xs font-bold text-[#292522]"
              >
                Continue with Google Workspace
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const permittedItems = navItems.filter((item) => hasPermission(user!.permissions, item.perm));

  return (
    <div className="min-h-screen bg-[#FFF3DF] text-[#292522] flex flex-col lg:flex-row">
      {/* Dedicated Dark Charcoal Admin Sidebar */}
      <aside className="w-full lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto shrink-0 bg-[#292522] text-[#FFF3DF] flex flex-col justify-between p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#FFF3DF]/15 pb-3">
            <div>
              <div className="font-display text-base font-bold text-[#FFC64A]">BiteCraft</div>
              <div className="text-[11px] text-[#FFF3DF]/65">{t.admin.title}</div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-lg bg-[#FFF3DF]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#FFF3DF] hover:bg-[#FFF3DF]/20"
            >
              {t.admin.backToStore}
            </button>
          </div>

          <nav aria-label="Admin Modules" className="grid grid-cols-2 gap-0.5 sm:grid-cols-4 lg:grid-cols-1">
            {permittedItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-start text-xs font-semibold transition ${
                    active
                      ? 'bg-[#F15A3B] text-[#292522] font-bold'
                      : 'text-[#FFF3DF]/80 hover:bg-[#FFF3DF]/10 hover:text-[#FFF3DF]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 border-t border-[#FFF3DF]/15 pt-3 space-y-1.5 text-xs">
          <div className="font-semibold text-[#FFF3DF] truncate">{user?.name}</div>
          <div className="text-[11px] text-[#FFC64A] uppercase">{user?.roles.join(', ')}</div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="inline-flex h-8 items-center gap-1 rounded bg-[#FFF3DF]/10 px-2.5 text-[11px] font-semibold"
            >
              <Globe className="h-3.5 w-3.5" /> {lang === 'en' ? 'AR' : 'EN'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-8 items-center gap-1 rounded bg-[#FFF3DF]/10 px-2.5 text-[11px] font-semibold text-[#F15A3B]"
            >
              <LogOut className="h-3.5 w-3.5" /> {t.nav.signOut}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <main className="flex-1 p-5 sm:p-8 overflow-y-auto">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold text-[#292522]">
            {navItems.find((i) => i.id === activeTab)?.label || t.admin.overview}
          </h1>
        </div>

        {activeTab === 'overview' && <AdminOverview lang={lang} />}
        {(activeTab === 'products' ||
          activeTab === 'categories' ||
          activeTab === 'ingredients' ||
          activeTab === 'orders' ||
          activeTab === 'inventory') && (
          <AdminCatalogOrders section={activeTab} lang={lang} pushToast={pushToast} />
        )}
        {(activeTab === 'model-assets' || activeTab === 'ai-logs') && (
          <AdminStudioAssets mode={activeTab} pushToast={pushToast} />
        )}
        {(activeTab === 'customers' ||
          activeTab === 'promotions' ||
          activeTab === 'community' ||
          activeTab === 'reviews' ||
          activeTab === 'cms' ||
          activeTab === 'delivery' ||
          activeTab === 'staff' ||
          activeTab === 'audit' ||
          activeTab === 'reports' ||
          activeTab === 'settings') && (
          <AdminOperations section={activeTab} lang={lang} pushToast={pushToast} />
        )}
      </main>
    </div>
  );
}
