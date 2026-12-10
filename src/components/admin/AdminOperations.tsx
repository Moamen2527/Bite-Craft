import { useCallback, useEffect, useState } from 'react';
import { Download, ShieldAlert, UserPlus } from 'lucide-react';
import { apiFetch, getMemoryBearerToken } from '../../lib/api';
import { formatEgp } from '../../lib/pricing';

interface AdminOperationsProps {
  section: 'customers' | 'promotions' | 'community' | 'reviews' | 'cms' | 'delivery' | 'staff' | 'audit' | 'reports' | 'settings';
  lang: 'en' | 'ar';
  pushToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminOperations({ section, lang, pushToast }: AdminOperationsProps) {
  const [customers, setCustomers] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [communityData, setCommunityData] = useState<{ posts: any[]; reports: any[] }>({ posts: [], reports: [] });
  const [reviews, setReviews] = useState<any[]>([]);
  const [cmsSections, setCmsSections] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [staffData, setStaffData] = useState<{ staff: any[]; roles: any[]; permissions: any[] }>({ staff: [], roles: [], permissions: [] });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settingsData, setSettingsData] = useState<{ general: Record<string, any>; integrations: { paymobConfigured: boolean; smtpConfigured: boolean } }>({
    general: {},
    integrations: { paymobConfigured: false, smtpConfigured: false },
  });

  const [newCoupon, setNewCoupon] = useState({ code: '', discountType: 'percentage', discountValue: '15', minOrderEgp: '100' });
  const [newZone, setNewZone] = useState({ nameEn: '', nameAr: '', feeEgp: '35', minOrderEgp: '120', estimatedMinutes: '35' });
  const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', roleId: 2 });
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const loadData = useCallback(async () => {
    try {
      if (section === 'customers') {
        const res = await apiFetch<{ customers: any[] }>('/api/admin/customers');
        setCustomers(res.customers);
      } else if (section === 'promotions') {
        const res = await apiFetch<{ coupons: any[] }>('/api/admin/coupons');
        setCoupons(res.coupons);
      } else if (section === 'community') {
        const res = await apiFetch<{ posts: any[]; reports: any[] }>('/api/admin/community');
        setCommunityData(res);
      } else if (section === 'reviews') {
        const res = await apiFetch<{ reviews: any[] }>('/api/admin/reviews');
        setReviews(res.reviews);
      } else if (section === 'cms') {
        const res = await apiFetch<{ sections: any[] }>('/api/admin/cms');
        setCmsSections(res.sections);
      } else if (section === 'delivery') {
        const res = await apiFetch<{ zones: any[] }>('/api/admin/delivery-zones');
        setZones(res.zones);
      } else if (section === 'staff') {
        const res = await apiFetch<{ staff: any[]; roles: any[]; permissions: any[] }>('/api/admin/staff');
        setStaffData(res);
        if (res.roles[1]) setNewStaff((s) => ({ ...s, roleId: res.roles[1].id }));
      } else if (section === 'audit') {
        const res = await apiFetch<{ logs: any[] }>('/api/admin/audit-logs');
        setAuditLogs(res.logs);
      } else if (section === 'settings') {
        const res = await apiFetch<{ general: Record<string, any>; integrations: any }>('/api/admin/settings');
        setSettingsData(res);
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Access restricted or failed to load', 'error');
    }
  }, [section, pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (section === 'customers') {
    return (
      <div className="overflow-x-auto rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-[#E7D7BE] bg-[#FFF3DF]">
            <tr>
              <th className="p-3 font-bold">Customer</th>
              <th className="p-3 font-bold">Orders</th>
              <th className="p-3 font-bold">Lifetime Spend</th>
              <th className="p-3 font-bold">Support Note</th>
              <th className="p-3 font-bold">Account</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-b border-[#E7D7BE]/60">
                <td className="p-3">
                  <div className="font-bold text-[#292522]">{c.name}</div>
                  <div className="text-[#292522]/60">{c.email}</div>
                </td>
                <td className="p-3 font-mono-num font-bold">{c.orderCount}</td>
                <td className="p-3 font-mono-num font-bold">{formatEgp(c.spentMinor, lang)}</td>
                <td className="p-3">
                  <input
                    type="text"
                    defaultValue={c.supportNotes || ''}
                    placeholder="Add note..."
                    onBlur={async (e) => {
                      await apiFetch(`/api/admin/customers/${c.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ supportNotes: e.target.value }),
                      });
                    }}
                    className="h-8 w-44 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2"
                  />
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/customers/${c.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isActive: !c.isActive }),
                      });
                      loadData();
                    }}
                    className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                      c.isActive ? 'bg-[#64856A]/20 text-[#292522]' : 'bg-[#F15A3B]/20 text-[#292522]'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Disabled'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (section === 'promotions') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/coupons', {
                method: 'POST',
                body: JSON.stringify({
                  code: newCoupon.code,
                  discountType: newCoupon.discountType,
                  discountValue:
                    newCoupon.discountType === 'percentage'
                      ? Number(newCoupon.discountValue)
                      : Math.round(Number(newCoupon.discountValue) * 100),
                  minOrderMinor: Math.round(Number(newCoupon.minOrderEgp) * 100),
                  isActive: true,
                }),
              });
              setNewCoupon({ ...newCoupon, code: '' });
              pushToast('Coupon created', 'success');
              loadData();
            } catch (err) {
              pushToast(err instanceof Error ? err.message : 'Failed', 'error');
            }
          }}
          className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 flex flex-wrap gap-3 items-end"
        >
          <input
            required
            placeholder="Code (e.g. CRAFT20)"
            value={newCoupon.code}
            onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs uppercase"
          />
          <select
            value={newCoupon.discountType}
            onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (EGP)</option>
          </select>
          <input
            required
            type="number"
            placeholder="Value"
            value={newCoupon.discountValue}
            onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
            className="h-9 w-24 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          />
          <input
            required
            type="number"
            placeholder="Min EGP"
            value={newCoupon.minOrderEgp}
            onChange={(e) => setNewCoupon({ ...newCoupon, minOrderEgp: e.target.value })}
            className="h-9 w-24 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          />
          <button type="submit" className="h-9 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522]">
            Create Coupon
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((cp) => (
            <div key={cp.id} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-4 flex items-center justify-between">
              <div>
                <div className="font-mono-num text-sm font-bold text-[#292522]">{cp.code}</div>
                <div className="text-xs text-[#292522]/70">
                  {cp.discountType === 'percentage' ? `${cp.discountValue}% off` : formatEgp(cp.discountValue, lang)} · Used {cp.usedCount}x
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/coupons/${cp.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ isActive: !cp.isActive }),
                  });
                  loadData();
                }}
                className={`rounded px-2.5 py-1 text-xs font-bold ${
                  cp.isActive ? 'bg-[#64856A]/20 text-[#292522]' : 'bg-[#E7D7BE] text-[#292522]'
                }`}
              >
                {cp.isActive ? 'Active' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'community') {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#292522]">Community Creations Moderation</h3>
          {communityData.posts.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7D7BE]/60 pb-3 text-xs">
              <div>
                <div className="font-bold text-[#292522]">{p.title}</div>
                <div className="text-[#292522]/65">By {p.authorName} · {p.studioType} · {p.likesCount} likes</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/community/${p.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ isFeatured: !p.isFeatured }),
                    });
                    loadData();
                  }}
                  className={`rounded px-2.5 py-1 font-bold ${p.isFeatured ? 'bg-[#FFC64A] text-[#292522]' : 'border border-[#E7D7BE] bg-[#FFF3DF]'}`}
                >
                  {p.isFeatured ? 'Featured' : 'Feature'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/community/${p.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status: p.status === 'published' ? 'hidden' : 'published' }),
                    });
                    loadData();
                  }}
                  className="rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2.5 py-1 font-bold"
                >
                  {p.status === 'published' ? 'Hide' : 'Restore'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#292522]">Flagged Content Reports</h3>
          {communityData.reports.length === 0 ? (
            <p className="text-xs text-[#292522]/60">No open reports.</p>
          ) : (
            communityData.reports.map((r) => (
              <div key={r.id} className="flex items-center justify-between border-b border-[#E7D7BE]/60 pb-2 text-xs">
                <div>
                  <span className="font-bold">Post #{r.targetId}:</span> {r.reason} ({r.status})
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/reports/${r.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status: 'reviewed' }),
                    });
                    loadData();
                  }}
                  className="rounded bg-[#292522] px-2.5 py-1 font-bold text-[#FFF3DF]"
                >
                  Mark Reviewed
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (section === 'reviews') {
    return (
      <div className="space-y-3">
        {reviews.map((rv) => (
          <div key={rv.id} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3 text-xs">
            <div className="flex justify-between">
              <div>
                <span className="font-bold text-[#292522]">{rv.authorName}</span> on <span className="font-semibold text-[#F15A3B]">{rv.productName}</span> ({rv.rating}/5)
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/reviews/${rv.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ isHidden: !rv.isHidden }),
                  });
                  loadData();
                }}
                className="rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2.5 py-1 font-bold"
              >
                {rv.isHidden ? 'Unhide' : 'Hide'}
              </button>
            </div>
            <p className="text-sm text-[#292522]/85">{rv.comment}</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={replyDrafts[rv.id] ?? rv.adminReply ?? ''}
                onChange={(e) => setReplyDrafts((d) => ({ ...d, [rv.id]: e.target.value }))}
                placeholder="Write official BiteCraft reply..."
                className="h-8 flex-1 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2.5"
              />
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/reviews/${rv.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ adminReply: replyDrafts[rv.id] ?? rv.adminReply ?? '' }),
                  });
                  pushToast('Reply saved', 'success');
                  loadData();
                }}
                className="h-8 rounded bg-[#292522] px-3 font-bold text-[#FFF3DF]"
              >
                Save Reply
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (section === 'cms') {
    return (
      <div className="space-y-4">
        {cmsSections.map((sec) => (
          <CmsSectionEditor key={sec.id} section={sec} onSaved={loadData} pushToast={pushToast} />
        ))}
      </div>
    );
  }

  if (section === 'delivery') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/delivery-zones', {
                method: 'POST',
                body: JSON.stringify({
                  nameEn: newZone.nameEn,
                  nameAr: newZone.nameAr,
                  feeMinor: Math.round(Number(newZone.feeEgp) * 100),
                  minOrderMinor: Math.round(Number(newZone.minOrderEgp) * 100),
                  estimatedMinutes: Number(newZone.estimatedMinutes),
                  isActive: true,
                }),
              });
              setNewZone({ nameEn: '', nameAr: '', feeEgp: '35', minOrderEgp: '120', estimatedMinutes: '35' });
              pushToast('Delivery zone added', 'success');
              loadData();
            } catch (err) {
              pushToast(err instanceof Error ? err.message : 'Failed', 'error');
            }
          }}
          className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 flex flex-wrap gap-3 items-end"
        >
          <input required placeholder="Zone Name (EN)" value={newZone.nameEn} onChange={(e) => setNewZone({ ...newZone, nameEn: e.target.value })} className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
          <input required placeholder="Zone Name (AR)" value={newZone.nameAr} onChange={(e) => setNewZone({ ...newZone, nameAr: e.target.value })} className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
          <input required type="number" placeholder="Fee EGP" value={newZone.feeEgp} onChange={(e) => setNewZone({ ...newZone, feeEgp: e.target.value })} className="h-9 w-24 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
          <input required type="number" placeholder="Min EGP" value={newZone.minOrderEgp} onChange={(e) => setNewZone({ ...newZone, minOrderEgp: e.target.value })} className="h-9 w-24 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
          <button type="submit" className="h-9 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522]">
            Add Zone
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2">
          {zones.map((z) => (
            <div key={z.id} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-4 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-sm text-[#292522]">{z.nameEn} · {z.nameAr}</div>
                <div className="text-[#292522]/70 mt-1">
                  Fee: {formatEgp(z.feeMinor, lang)} · Min: {formatEgp(z.minOrderMinor, lang)} · ~{z.estimatedMinutes} min
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/delivery-zones/${z.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ isActive: !z.isActive }),
                  });
                  loadData();
                }}
                className={`rounded px-2.5 py-1 font-bold ${z.isActive ? 'bg-[#64856A]/20 text-[#292522]' : 'bg-[#E7D7BE]'}`}
              >
                {z.isActive ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'staff') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/staff/invite', {
                method: 'POST',
                body: JSON.stringify({ ...newStaff, roleId: Number(newStaff.roleId) }),
              });
              setNewStaff({ name: '', email: '', password: '', roleId: newStaff.roleId });
              pushToast('Staff account created with RBAC role', 'success');
              loadData();
            } catch (err) {
              pushToast(err instanceof Error ? err.message : 'Invite failed', 'error');
            }
          }}
          className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3"
        >
          <h3 className="font-display text-sm font-bold text-[#292522] flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#F15A3B]" /> Invite Staff / Assign Role
          </h3>
          <div className="grid gap-3 sm:grid-cols-4">
            <input required placeholder="Full Name" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
            <input required type="email" placeholder="Staff Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
            <input required type="password" minLength={8} placeholder="Password (min 8 chars)" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
            <select value={newStaff.roleId} onChange={(e) => setNewStaff({ ...newStaff, roleId: Number(e.target.value) })} className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs">
              {staffData.roles.map((r) => (
                <option key={r.id} value={r.id}>{r.nameEn}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="h-9 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522]">
            Create Staff Account
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-[#E7D7BE] bg-[#FFF3DF]">
              <tr>
                <th className="p-3 font-bold">User</th>
                <th className="p-3 font-bold">Assigned Role</th>
              </tr>
            </thead>
            <tbody>
              {staffData.staff.map((st) => (
                <tr key={st.id} className="border-b border-[#E7D7BE]/60">
                  <td className="p-3">
                    <div className="font-bold text-[#292522]">{st.name}</div>
                    <div className="text-[#292522]/60">{st.email}</div>
                  </td>
                  <td className="p-3">
                    <select
                      value={st.roles?.[0]?.id || ''}
                      onChange={async (e) => {
                        await apiFetch(`/api/admin/staff/${st.id}/role`, {
                          method: 'PATCH',
                          body: JSON.stringify({ roleId: Number(e.target.value) }),
                        });
                        pushToast('Role updated', 'success');
                        loadData();
                      }}
                      className="h-8 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs font-semibold"
                    >
                      {staffData.roles.map((r) => (
                        <option key={r.id} value={r.id}>{r.nameEn}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'audit') {
    return (
      <div className="overflow-x-auto rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-[#E7D7BE] bg-[#FFF3DF]">
            <tr>
              <th className="p-3 font-bold">Timestamp</th>
              <th className="p-3 font-bold">Actor</th>
              <th className="p-3 font-bold">Action</th>
              <th className="p-3 font-bold">Resource</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.map((log) => (
              <tr key={log.id} className="border-b border-[#E7D7BE]/60">
                <td className="p-3 font-mono-num text-[#292522]/70">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="p-3 font-semibold text-[#292522]">{log.actorEmail || 'system'}</td>
                <td className="p-3 font-mono-num font-bold text-[#F15A3B]">{log.action}</td>
                <td className="p-3 text-[#292522]/80">{log.resourceType} {log.resourceId ? `#${log.resourceId}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (section === 'reports') {
    const handleExportCsv = async () => {
      try {
        const token = getMemoryBearerToken();
        const res = await fetch('/api/admin/reports/export', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Export failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bitecraft-orders-report.csv';
        a.click();
        URL.revokeObjectURL(url);
        pushToast('Orders CSV exported', 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Export failed', 'error');
      }
    };

    return (
      <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#292522]">Financial & Orders Export</h3>
        <p className="text-sm text-[#292522]/75">
          Download sanitized CSV reports of all customer orders, EGP subtotals, VAT, delivery fees, and payment statuses.
        </p>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F15A3B] px-5 text-sm font-bold text-[#292522]"
        >
          <Download className="h-4 w-4" />
          Export Orders CSV
        </button>
      </div>
    );
  }

  // Settings
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-[#292522]">External Gateway Configuration Status</h3>
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-sm text-[#292522]">Paymob Online Card Payments</div>
              <div className="text-[#292522]/65 mt-0.5">Requires PAYMOB_API_KEY, PAYMOB_INTEGRATION_ID & PAYMOB_HMAC_SECRET</div>
            </div>
            <span className="inline-flex items-center gap-1 font-bold text-[#292522]">
              <ShieldAlert className="h-4 w-4 text-[#F15A3B]" />
              {settingsData.integrations.paymobConfigured ? 'Configured' : 'Env Required'}
            </span>
          </div>
          <div className="rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-sm text-[#292522]">Transactional SMTP Email</div>
              <div className="text-[#292522]/65 mt-0.5">Requires SMTP_HOST & SMTP_USER environment secrets</div>
            </div>
            <span className="inline-flex items-center gap-1 font-bold text-[#292522]">
              <ShieldAlert className="h-4 w-4 text-[#F15A3B]" />
              {settingsData.integrations.smtpConfigured ? 'Configured' : 'Env Required'}
            </span>
          </div>
        </div>
      </div>

      <SettingsEditor initial={settingsData.general} pushToast={pushToast} />
    </div>
  );
}

function CmsSectionEditor({
  section,
  onSaved,
  pushToast,
}: {
  section: any;
  onSaved: () => void;
  pushToast: (m: string, t?: 'success' | 'error' | 'info') => void;
}) {
  const [titleEn, setTitleEn] = useState(section.titleEn || '');
  const [titleAr, setTitleAr] = useState(section.titleAr || '');
  const [subtitleEn, setSubtitleEn] = useState(section.subtitleEn || '');
  const [subtitleAr, setSubtitleAr] = useState(section.subtitleAr || '');

  return (
    <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono-num text-xs font-bold uppercase text-[#F15A3B]">Section: {section.sectionKey}</span>
        <button
          type="button"
          onClick={async () => {
            await apiFetch(`/api/admin/cms/${section.sectionKey}`, {
              method: 'PUT',
              body: JSON.stringify({ titleEn, titleAr, subtitleEn, subtitleAr, isActive: true }),
            });
            pushToast(`Saved CMS section ${section.sectionKey}`, 'success');
            onSaved();
          }}
          className="h-8 rounded-lg bg-[#292522] px-4 text-xs font-bold text-[#FFF3DF]"
        >
          Save Section
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title (EN)" className="h-9 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
        <input value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder="Title (AR)" className="h-9 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
        <input value={subtitleEn} onChange={(e) => setSubtitleEn(e.target.value)} placeholder="Subtitle (EN)" className="h-9 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
        <input value={subtitleAr} onChange={(e) => setSubtitleAr(e.target.value)} placeholder="Subtitle (AR)" className="h-9 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs" />
      </div>
    </div>
  );
}

function SettingsEditor({
  initial,
  pushToast,
}: {
  initial: Record<string, any>;
  pushToast: (m: string, t?: 'success' | 'error' | 'info') => void;
}) {
  const [brandPhone, setBrandPhone] = useState(String(initial.supportPhone || '+20 2 2517 4400'));
  const [taxRate, setTaxRate] = useState(String(initial.taxRatePercent ?? 14));
  const [defaultDeliveryEgp, setDefaultDeliveryEgp] = useState(String(initial.defaultDeliveryEgp ?? 30));

  useEffect(() => {
    if (initial.supportPhone) setBrandPhone(String(initial.supportPhone));
    if (initial.taxRatePercent !== undefined) setTaxRate(String(initial.taxRatePercent));
    if (initial.defaultDeliveryEgp !== undefined) setDefaultDeliveryEgp(String(initial.defaultDeliveryEgp));
  }, [initial]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await apiFetch('/api/admin/settings', {
          method: 'PUT',
          body: JSON.stringify({
            supportPhone: brandPhone,
            taxRatePercent: Number(taxRate),
            defaultDeliveryEgp: Number(defaultDeliveryEgp),
          }),
        });
        pushToast('System settings saved', 'success');
      }}
      className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-6 space-y-4 max-w-xl"
    >
      <h3 className="font-display text-base font-bold text-[#292522]">Restaurant & Storefront Defaults</h3>
      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div>
          <label className="block font-semibold mb-1">Support Phone</label>
          <input value={brandPhone} onChange={(e) => setBrandPhone(e.target.value)} className="h-9 w-full rounded border border-[#E7D7BE] bg-[#FFF3DF] px-3" />
        </div>
        <div>
          <label className="block font-semibold mb-1">VAT (%)</label>
          <input type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="h-9 w-full rounded border border-[#E7D7BE] bg-[#FFF3DF] px-3" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Base Delivery (EGP)</label>
          <input type="number" value={defaultDeliveryEgp} onChange={(e) => setDefaultDeliveryEgp(e.target.value)} className="h-9 w-full rounded border border-[#E7D7BE] bg-[#FFF3DF] px-3" />
        </div>
      </div>
      <button type="submit" className="h-9 rounded-lg bg-[#F15A3B] px-5 text-xs font-bold text-[#292522]">
        Save Settings
      </button>
    </form>
  );
}
