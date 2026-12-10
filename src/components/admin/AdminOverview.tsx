import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, DollarSign, ShoppingBag, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatEgp } from '../../lib/pricing';

interface DashboardData {
  range: string;
  revenueNote: string;
  kpis: {
    totalRevenueMinor: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalCustomers: number;
    activeCustomers: number;
    totalProducts: number;
    lowStockCount: number;
  };
  lowStockIngredients: Array<{ id: number; nameEn: string; stockQty: number; lowStockThreshold: number }>;
  bestSellingProducts: Array<{ name: string; qty: number; revenueMinor: number }>;
  recentOrders: Array<{ id: number; orderNumber: string; customerName: string; status: string; totalMinor: number; createdAt: string }>;
  recentCustomers: Array<{ id: number; name: string; email: string; isActive: boolean; createdAt: string }>;
  chartSeries: Array<{ date: string; revenueMinor: number; orders: number }>;
  topCreations: Array<{ id: number; title: string; studioType: string; likesCount: number; priceMinorSnapshot: number }>;
}

export function AdminOverview({ lang }: { lang: 'en' | 'ar' }) {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'month' | 'custom'>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom' && customFrom) qs.set('from', customFrom);
      if (range === 'custom' && customTo) qs.set('to', customTo);
      const res = await apiFetch<DashboardData>(`/api/admin/dashboard?${qs.toString()}`);
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo]);

  useEffect(() => {
    load();
  }, [load]);

  const maxChartRev = Math.max(1, ...(data?.chartSeries.map((c) => c.revenueMinor) || [1]));

  return (
    <div className="space-y-6">
      {/* Range Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#292522]">
            {lang === 'ar' ? 'التحليلات المباشرة من قاعدة البيانات' : 'Live Database Analytics'}
          </h2>
          <p className="text-xs text-[#292522]/65">{data?.revenueNote || 'Revenue excludes cancelled and refunded orders.'}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'month', label: 'This Month' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold ${
                range === r.id ? 'bg-[#292522] text-[#FFF3DF]' : 'border border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]'
              }`}
            >
              {r.label}
            </button>
          ))}
          {range === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-8 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs"
              />
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-8 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {err && (
        <div className="rounded-xl border border-[#F15A3B] bg-[#F15A3B]/10 p-4 text-sm font-medium text-[#292522]">
          {err}
        </div>
      )}

      {loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#292522]/65">
                <span>Total Revenue</span>
                <DollarSign className="h-4 w-4 text-[#F15A3B]" />
              </div>
              <div className="font-mono-num mt-2 text-2xl font-bold text-[#292522]" data-testid="admin-kpi-revenue">
                {formatEgp(data.kpis.totalRevenueMinor, lang)}
              </div>
            </div>

            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#292522]/65">
                <span>Orders ({data.kpis.pendingOrders} active)</span>
                <ShoppingBag className="h-4 w-4 text-[#64856A]" />
              </div>
              <div className="font-mono-num mt-2 text-2xl font-bold text-[#292522]" data-testid="admin-kpi-orders">
                {data.kpis.totalOrders}
              </div>
              <div className="mt-1 text-[11px] text-[#292522]/60">
                {data.kpis.completedOrders} delivered · {data.kpis.cancelledOrders} cancelled
              </div>
            </div>

            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#292522]/65">
                <span>Customers ({data.kpis.activeCustomers} active)</span>
                <Users className="h-4 w-4 text-[#292522]" />
              </div>
              <div className="font-mono-num mt-2 text-2xl font-bold text-[#292522]">{data.kpis.totalCustomers}</div>
              <div className="mt-1 text-[11px] text-[#292522]/60">{data.kpis.totalProducts} active catalog items</div>
            </div>

            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#292522]/65">
                <span>Low Stock Alerts</span>
                <AlertTriangle className={`h-4 w-4 ${data.kpis.lowStockCount > 0 ? 'text-[#F15A3B]' : 'text-[#64856A]'}`} />
              </div>
              <div className="font-mono-num mt-2 text-2xl font-bold text-[#292522]">{data.kpis.lowStockCount}</div>
              <div className="mt-1 text-[11px] text-[#292522]/60">Ingredients at or below threshold</div>
            </div>
          </div>

          {/* Chart + Low Stock Panel */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
              <h3 className="font-display text-sm font-bold text-[#292522] mb-4">Daily Revenue & Order Volume</h3>
              {data.chartSeries.length === 0 ? (
                <div className="flex h-48 items-center justify-center text-xs text-[#292522]/60">
                  No completed or active orders in selected date range.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <svg viewBox={`0 0 ${Math.max(480, data.chartSeries.length * 64)} 190`} className="h-48 w-full min-w-[420px]">
                    {[40, 90, 148].map((gy) => (
                      <line key={gy} x1={12} x2={Math.max(468, data.chartSeries.length * 64 - 12)} y1={gy} y2={gy} stroke="#E7D7BE" strokeDasharray={gy === 148 ? undefined : '4 4'} />
                    ))}
                    {data.chartSeries.map((pt, idx) => {
                      const barW = 38;
                      const x = 24 + idx * 64;
                      const h = Math.max(8, Math.round((pt.revenueMinor / maxChartRev) * 116));
                      const y = 148 - h;
                      return (
                        <g key={pt.date}>
                          <rect x={x} y={y} width={barW} height={h} rx={5} fill="#F15A3B" />
                          <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="10" fill="#292522" fontWeight="600">
                            {Math.round(pt.revenueMinor / 100)}
                          </text>
                          <text x={x + barW / 2} y={168} textAnchor="middle" fontSize="10" fill="#292522" opacity="0.65">
                            {pt.date.slice(5)}
                          </text>
                          <text x={x + barW / 2} y={182} textAnchor="middle" fontSize="9" fill="#64856A">
                            {pt.orders} ord
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#292522]">Low-Stock Ingredients</h3>
              {data.lowStockIngredients.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-[#64856A]">
                  <CheckCircle2 className="h-4 w-4" /> All studio ingredients adequately stocked.
                </div>
              ) : (
                <div className="space-y-2">
                  {data.lowStockIngredients.map((ing) => (
                    <div key={ing.id} className="flex items-center justify-between rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 py-2 text-xs">
                      <span className="font-semibold text-[#292522]">{ing.nameEn}</span>
                      <span className="font-mono-num font-bold text-[#F15A3B]">
                        {ing.stockQty} / {ing.lowStockThreshold}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Best Sellers + Top Community + Recent Orders */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#292522]">Best-Selling Items</h3>
              {data.bestSellingProducts.map((p) => (
                <div key={p.name} className="flex items-center justify-between border-b border-[#E7D7BE]/60 pb-2 text-xs">
                  <span className="font-medium text-[#292522] truncate pe-2">{p.name}</span>
                  <span className="font-mono-num font-bold text-[#292522] whitespace-nowrap">
                    {p.qty}x · {formatEgp(p.revenueMinor, lang)}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#292522]">Top Community Creations</h3>
              {data.topCreations.map((c) => (
                <div key={c.id} className="flex items-center justify-between border-b border-[#E7D7BE]/60 pb-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#292522]">{c.title}</div>
                    <div className="text-[11px] text-[#292522]/60 uppercase">{c.studioType}</div>
                  </div>
                  <span className="font-mono-num font-bold text-[#F15A3B]">{c.likesCount} likes</span>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#292522]">Recent Orders</h3>
              {data.recentOrders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between border-b border-[#E7D7BE]/60 pb-2 text-xs">
                  <div>
                    <div className="font-mono-num font-bold text-[#292522]">{o.orderNumber}</div>
                    <div className="text-[11px] text-[#292522]/65">{o.customerName}</div>
                  </div>
                  <div className="text-end">
                    <div className="font-mono-num font-bold text-[#292522]">{formatEgp(o.totalMinor, lang)}</div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-[#64856A]">
                      <Clock className="h-3 w-3" /> {o.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
