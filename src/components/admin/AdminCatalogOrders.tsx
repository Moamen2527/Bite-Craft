import { useCallback, useEffect, useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatEgp, ORDER_STATUS_TRANSITIONS } from '../../lib/pricing';

interface AdminCatalogOrdersProps {
  section: 'products' | 'categories' | 'ingredients' | 'orders' | 'inventory';
  lang: 'en' | 'ar';
  pushToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminCatalogOrders({ section, lang, pushToast }: AdminCatalogOrdersProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [ingGroups, setIngGroups] = useState<any[]>([]);
  const [modelAssets, setModelAssets] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);

  const [newIng, setNewIng] = useState({
    nameEn: '',
    nameAr: '',
    studioType: 'burger' as 'burger' | 'pizza',
    groupId: 0,
    extraPriceEgp: '15',
    calories: '60',
    colorHex: '#F15A3B',
    layerType: 'topping',
  });

  const [newProd, setNewProd] = useState({
    slug: '',
    categoryId: 1,
    nameEn: '',
    nameAr: '',
    descriptionEn: '',
    descriptionAr: '',
    priceEgp: '150',
    imageUrl: '/src/assets/images/product_signature_burger_1796732724394.jpg',
  });
  const [newCat, setNewCat] = useState({ slug: '', nameEn: '', nameAr: '' });
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [adjustQty, setAdjustQty] = useState<Record<number, string>>({});
  const [adjustReason, setAdjustReason] = useState<Record<number, string>>({});

  const loadData = useCallback(async () => {
    try {
      if (section === 'products') {
        const [pRes, cRes] = await Promise.all([
          apiFetch<{ products: any[] }>('/api/admin/products'),
          apiFetch<{ categories: any[] }>('/api/categories'),
        ]);
        setProducts(pRes.products);
        setCategories(cRes.categories);
        if (cRes.categories[0]) {
          setNewProd((prev) => ({ ...prev, categoryId: prev.categoryId || cRes.categories[0].id }));
        }
      } else if (section === 'categories') {
        const res = await apiFetch<{ categories: any[] }>('/api/admin/categories');
        setCategories(res.categories);
      } else if (section === 'ingredients') {
        const [res, assetRes] = await Promise.all([
          apiFetch<{ groups: any[]; ingredients: any[] }>('/api/ingredients'),
          apiFetch<{ assets: any[] }>('/api/admin/model-assets').catch(() => ({ assets: [] })),
        ]);
        setIngredients(res.ingredients);
        setIngGroups(res.groups || []);
        setModelAssets(assetRes.assets || []);
        if (res.groups?.[0]) {
          setNewIng((prev) => ({ ...prev, groupId: prev.groupId || res.groups[0].id }));
        }
      } else if (section === 'orders') {
        const res = await apiFetch<{ orders: any[] }>(`/api/admin/orders?status=${orderStatusFilter}`);
        setOrders(res.orders);
      } else if (section === 'inventory') {
        const [iRes, mRes] = await Promise.all([
          apiFetch<{ ingredients: any[] }>('/api/ingredients'),
          apiFetch<{ movements: any[] }>('/api/admin/inventory/movements'),
        ]);
        setIngredients(iRes.ingredients);
        setMovements(mRes.movements);
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to load data', 'error');
    }
  }, [section, orderStatusFilter, pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Products handlers
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          slug: newProd.slug || newProd.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          categoryId: Number(newProd.categoryId),
          nameEn: newProd.nameEn,
          nameAr: newProd.nameAr || newProd.nameEn,
          descriptionEn: newProd.descriptionEn || 'Crafted fresh in the BiteCraft kitchen.',
          descriptionAr: newProd.descriptionAr || 'محضر طازجاً في مطبخ بايت كرافت.',
          priceMinor: Math.max(100, Math.round(Number(newProd.priceEgp) * 100)),
          imageUrl: newProd.imageUrl,
          isAvailable: true,
        }),
      });
      setNewProd({ ...newProd, slug: '', nameEn: '', nameAr: '', descriptionEn: '', descriptionAr: '' });
      pushToast('Product created', 'success');
      loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to create product', 'error');
    }
  };

  const toggleProductAvail = async (p: any) => {
    try {
      await apiFetch(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !p.isAvailable }),
      });
      loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to update product', 'error');
    }
  };

  const archiveProduct = async (id: number) => {
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      pushToast('Product archived', 'info');
      loadData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to archive', 'error');
    }
  };

  if (section === 'products') {
    return (
      <div className="space-y-6">
        <form onSubmit={handleCreateProduct} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#292522]">Add New Menu Product</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Name (EN)"
              value={newProd.nameEn}
              onChange={(e) => setNewProd({ ...newProd, nameEn: e.target.value })}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
            />
            <input
              required
              placeholder="Name (AR)"
              value={newProd.nameAr}
              onChange={(e) => setNewProd({ ...newProd, nameAr: e.target.value })}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Price (EGP)"
              value={newProd.priceEgp}
              onChange={(e) => setNewProd({ ...newProd, priceEgp: e.target.value })}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
            />
            <select
              value={newProd.categoryId}
              onChange={(e) => setNewProd({ ...newProd, categoryId: Number(e.target.value) })}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameEn}
                </option>
              ))}
            </select>
            <input
              placeholder="Short Description (EN)"
              value={newProd.descriptionEn}
              onChange={(e) => setNewProd({ ...newProd, descriptionEn: e.target.value })}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs sm:col-span-2"
            />
          </div>
          <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522]">
            <Plus className="h-3.5 w-3.5" /> Create Product
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-[#E7D7BE] bg-[#FFF3DF]">
              <tr>
                <th className="p-3 font-bold">Product</th>
                <th className="p-3 font-bold">Price</th>
                <th className="p-3 font-bold">Availability</th>
                <th className="p-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-[#E7D7BE]/60">
                  <td className="p-3 font-semibold text-[#292522]">
                    {p.nameEn} <span className="text-[#292522]/55">({p.nameAr})</span>
                  </td>
                  <td className="p-3 font-mono-num font-bold">{formatEgp(p.salePriceMinor ?? p.priceMinor, lang)}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => toggleProductAvail(p)}
                      className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                        p.isAvailable ? 'bg-[#64856A]/20 text-[#292522]' : 'bg-[#F15A3B]/20 text-[#292522]'
                      }`}
                    >
                      {p.isAvailable ? 'Available' : 'Out of Stock'}
                    </button>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => archiveProduct(p.id)}
                      aria-label={`Archive ${p.nameEn}`}
                      className="text-[#292522]/60 hover:text-[#F15A3B]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'categories') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/categories', {
                method: 'POST',
                body: JSON.stringify({
                  slug: newCat.slug || newCat.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  nameEn: newCat.nameEn,
                  nameAr: newCat.nameAr,
                  displayOrder: categories.length + 1,
                  isActive: true,
                }),
              });
              setNewCat({ slug: '', nameEn: '', nameAr: '' });
              pushToast('Category added', 'success');
              loadData();
            } catch (err) {
              pushToast(err instanceof Error ? err.message : 'Failed', 'error');
            }
          }}
          className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 flex flex-wrap gap-3 items-end"
        >
          <input
            required
            placeholder="Name (EN)"
            value={newCat.nameEn}
            onChange={(e) => setNewCat({ ...newCat, nameEn: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          />
          <input
            required
            placeholder="Name (AR)"
            value={newCat.nameAr}
            onChange={(e) => setNewCat({ ...newCat, nameAr: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          />
          <button type="submit" className="h-9 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522]">
            Add Category
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <div key={c.id} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-sm text-[#292522]">{c.nameEn}</div>
                <div className="text-xs text-[#292522]/65">{c.nameAr} · /{c.slug}</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/admin/categories/${c.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ isActive: !c.isActive }),
                  });
                  loadData();
                }}
                className={`rounded px-2.5 py-1 text-xs font-bold ${
                  c.isActive ? 'bg-[#64856A]/20 text-[#292522]' : 'bg-[#E7D7BE] text-[#292522]'
                }`}
              >
                {c.isActive ? 'Active' : 'Hidden'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'ingredients') {
    return (
      <div className="space-y-5">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/ingredients', {
                method: 'POST',
                body: JSON.stringify({
                  groupId: Number(newIng.groupId),
                  studioType: newIng.studioType,
                  slug: newIng.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  nameEn: newIng.nameEn,
                  nameAr: newIng.nameAr || newIng.nameEn,
                  extraPriceMinor: Math.max(0, Math.round(Number(newIng.extraPriceEgp) * 100)),
                  calories: Math.max(0, Number(newIng.calories) || 0),
                  colorHex: newIng.colorHex,
                  layerType: newIng.layerType,
                }),
              });
              setNewIng((p) => ({ ...p, nameEn: '', nameAr: '' }));
              pushToast('Studio ingredient added', 'success');
              loadData();
            } catch (err) {
              pushToast(err instanceof Error ? err.message : 'Failed to create ingredient', 'error');
            }
          }}
          className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3"
        >
          <h3 className="font-display text-sm font-bold text-[#292522]">Add New Studio Ingredient</h3>
          <div className="grid gap-2.5 sm:grid-cols-4">
            <input
              required
              placeholder="Name (EN)"
              value={newIng.nameEn}
              onChange={(e) => setNewIng({ ...newIng, nameEn: e.target.value })}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
            />
            <input
              required
              placeholder="Name (AR)"
              value={newIng.nameAr}
              onChange={(e) => setNewIng({ ...newIng, nameAr: e.target.value })}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
            />
            <select
              aria-label="Ingredient Group"
              value={newIng.groupId}
              onChange={(e) => {
                const gid = Number(e.target.value);
                const g = ingGroups.find((x) => x.id === gid);
                setNewIng({
                  ...newIng,
                  groupId: gid,
                  studioType: g?.studioType === 'pizza' ? 'pizza' : 'burger',
                });
              }}
              className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs"
            >
              {ingGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.studioType.toUpperCase()} · {g.nameEn}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                placeholder="EGP"
                value={newIng.extraPriceEgp}
                onChange={(e) => setNewIng({ ...newIng, extraPriceEgp: e.target.value })}
                className="h-9 w-24 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs"
              />
              <input
                type="number"
                min="0"
                placeholder="kcal"
                value={newIng.calories}
                onChange={(e) => setNewIng({ ...newIng, calories: e.target.value })}
                className="h-9 flex-1 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs"
              />
              <input
                type="color"
                aria-label="Color swatch"
                value={newIng.colorHex}
                onChange={(e) => setNewIng({ ...newIng, colorHex: e.target.value })}
                className="h-9 w-10 rounded border border-[#E7D7BE] bg-[#FFF3DF] p-0.5"
              />
            </div>
          </div>
          <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522]">
            <Plus className="h-3.5 w-3.5" /> Add Ingredient to 3D Studio
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-[#E7D7BE] bg-[#FFF3DF]">
              <tr>
                <th className="p-3 font-bold">Ingredient</th>
                <th className="p-3 font-bold">Studio</th>
                <th className="p-3 font-bold">Price (EGP)</th>
                <th className="p-3 font-bold">3D GLB Asset</th>
                <th className="p-3 font-bold">Stock</th>
                <th className="p-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {ingredients.map((ing) => (
                <tr key={ing.id} className="border-b border-[#E7D7BE]/60">
                  <td className="p-3 font-semibold text-[#292522]">
                    <div className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded-full border border-[#292522]/20" style={{ backgroundColor: ing.colorHex }} />
                      <span>
                        {ing.nameEn} <span className="text-[#292522]/55">({ing.nameAr})</span>
                      </span>
                    </div>
                  </td>
                  <td className="p-3 uppercase font-semibold text-[#64856A]">{ing.studioType}</td>
                  <td className="p-3">
                    <input
                      type="number"
                      aria-label={`Price for ${ing.nameEn}`}
                      defaultValue={(ing.extraPriceMinor / 100).toFixed(0)}
                      onBlur={async (e) => {
                        const minor = Math.max(0, Math.round(Number(e.target.value) * 100));
                        if (minor !== ing.extraPriceMinor) {
                          await apiFetch(`/api/admin/ingredients/${ing.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ extraPriceMinor: minor }),
                          });
                          pushToast(`Updated price for ${ing.nameEn}`, 'success');
                          loadData();
                        }
                      }}
                      className="h-8 w-20 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2 font-mono-num"
                    />
                  </td>
                  <td className="p-3">
                    <select
                      aria-label={`3D model for ${ing.nameEn}`}
                      value={ing.modelAssetId ?? ''}
                      onChange={async (e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        await apiFetch(`/api/admin/ingredients/${ing.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ modelAssetId: val }),
                        });
                        pushToast(`Updated 3D asset for ${ing.nameEn}`, 'success');
                        loadData();
                      }}
                      className="h-8 max-w-[170px] rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-[11px]"
                    >
                      <option value="">Procedural PBR (Built-in)</option>
                      {modelAssets.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name || a.slug}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 font-mono-num font-bold">{ing.stockQty}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/ingredients/${ing.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isAvailable: !ing.isAvailable }),
                        });
                        loadData();
                      }}
                      className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                        ing.isAvailable ? 'bg-[#64856A]/20 text-[#292522]' : 'bg-[#F15A3B]/20 text-[#292522]'
                      }`}
                    >
                      {ing.isAvailable ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'orders') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setOrderStatusFilter(st)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold capitalize ${
                orderStatusFilter === st ? 'bg-[#292522] text-[#FFF3DF]' : 'border border-[#E7D7BE] bg-[#FFF8EC] text-[#292522]'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {orders.map((ord) => {
            const nextStatuses = ORDER_STATUS_TRANSITIONS[ord.status] || [];
            return (
              <div key={ord.id} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7D7BE] pb-3">
                  <div>
                    <span className="font-mono-num text-sm font-bold text-[#292522]">{ord.orderNumber}</span>
                    <span className="mx-2 text-[#292522]/40">·</span>
                    <span className="text-xs font-semibold text-[#292522]">{ord.customerName}</span>
                    <span className="mx-2 text-[#292522]/40">·</span>
                    <span className="font-mono-num text-xs text-[#292522]/70">{ord.customerPhone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-sm font-bold text-[#F15A3B]">
                      {formatEgp(ord.totalMinor, lang)}
                    </span>
                    <select
                      aria-label={`Change status for ${ord.orderNumber}`}
                      value={ord.status}
                      onChange={async (e) => {
                        try {
                          await apiFetch(`/api/admin/orders/${ord.id}/status`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          pushToast(`Order ${ord.orderNumber} updated`, 'success');
                          loadData();
                        } catch (err) {
                          pushToast(err instanceof Error ? err.message : 'Status update failed', 'error');
                        }
                      }}
                      className="h-8 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs font-bold capitalize"
                    >
                      <option value={ord.status}>{ord.status.replace(/_/g, ' ')}</option>
                      {nextStatuses.map((ns) => (
                        <option key={ns} value={ns}>
                          {ns.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      aria-label={`Print ${ord.orderNumber}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7D7BE] bg-[#FFF3DF]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-[#292522]/80">
                  {ord.items?.map((it: any) => `${it.quantity}x ${it.titleSnapshotEn}`).join(' · ')}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    defaultValue={ord.internalNotes || ''}
                    placeholder="Internal kitchen / dispatch note..."
                    onBlur={async (e) => {
                      if (e.target.value !== (ord.internalNotes || '')) {
                        await apiFetch(`/api/admin/orders/${ord.id}/notes`, {
                          method: 'PATCH',
                          body: JSON.stringify({ internalNotes: e.target.value }),
                        });
                        pushToast('Internal note saved', 'success');
                      }
                    }}
                    className="h-8 flex-1 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Inventory section
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-[#E7D7BE] bg-[#FFF3DF]">
            <tr>
              <th className="p-3 font-bold">Ingredient</th>
              <th className="p-3 font-bold">Stock</th>
              <th className="p-3 font-bold">Adjust Qty (+/-)</th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map((ing) => (
              <tr key={ing.id} className="border-b border-[#E7D7BE]/60">
                <td className="p-3 font-semibold text-[#292522]">{ing.nameEn}</td>
                <td className="p-3 font-mono-num font-bold">
                  <span className={ing.stockQty <= ing.lowStockThreshold ? 'text-[#F15A3B]' : 'text-[#64856A]'}>
                    {ing.stockQty}
                  </span>
                </td>
                <td className="p-3 flex items-center gap-1.5">
                  <input
                    type="number"
                    placeholder="+20 or -5"
                    value={adjustQty[ing.id] || ''}
                    onChange={(e) => setAdjustQty((prev) => ({ ...prev, [ing.id]: e.target.value }))}
                    className="h-8 w-20 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Reason"
                    value={adjustReason[ing.id] || ''}
                    onChange={(e) => setAdjustReason((prev) => ({ ...prev, [ing.id]: e.target.value }))}
                    className="h-8 w-28 rounded border border-[#E7D7BE] bg-[#FFF3DF] px-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const delta = Number(adjustQty[ing.id]);
                      if (!delta) return;
                      await apiFetch('/api/admin/inventory/adjust', {
                        method: 'POST',
                        body: JSON.stringify({
                          ingredientId: ing.id,
                          deltaQty: delta,
                          reason: adjustReason[ing.id] || 'Manual stock adjustment',
                        }),
                      });
                      setAdjustQty((p) => ({ ...p, [ing.id]: '' }));
                      pushToast('Stock adjusted', 'success');
                      loadData();
                    }}
                    className="h-8 rounded bg-[#292522] px-2.5 text-[11px] font-bold text-[#FFF3DF]"
                  >
                    Apply
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="lg:col-span-5 rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-[#292522]">Recent Stock Movements</h3>
        {movements.length === 0 ? (
          <p className="text-xs text-[#292522]/60">No stock adjustments logged yet.</p>
        ) : (
          movements.map((m) => (
            <div key={m.id} className="border-b border-[#E7D7BE]/60 pb-2 text-xs flex justify-between">
              <div>
                <div className="font-semibold text-[#292522]">{m.ingredientName}</div>
                <div className="text-[11px] text-[#292522]/65">{m.reason}</div>
              </div>
              <div className="text-end font-mono-num">
                <div className={`font-bold ${m.deltaQty > 0 ? 'text-[#64856A]' : 'text-[#F15A3B]'}`}>
                  {m.deltaQty > 0 ? `+${m.deltaQty}` : m.deltaQty}
                </div>
                <div className="text-[10px] text-[#292522]/60">
                  {m.previousQty} → {m.newQty}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
