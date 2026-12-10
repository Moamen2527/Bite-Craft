import { useCallback, useEffect, useState } from 'react';
import { Box, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { validateUploadFileMeta } from '../../lib/adminAssetHelpers';
import { ApiClientError, apiFetch } from '../../lib/api';

interface AdminStudioAssetsProps {
  mode: 'model-assets' | 'ai-logs';
  pushToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminStudioAssets({ mode, pushToast }: AdminStudioAssetsProps) {
  const { lang, refreshAuth } = useApp();
  const [assets, setAssets] = useState<any[]>([]);
  const [aiLogs, setAiLogs] = useState<any[]>([]);
  const [uploadingFolder, setUploadingFolder] = useState<'models' | 'thumbnails' | null>(null);
  const [saving, setSaving] = useState(false);
  const [newAsset, setNewAsset] = useState({
    slug: '',
    name: '',
    studioType: 'burger' as 'burger' | 'pizza' | 'both',
    category: 'patty',
    glbUrl: '',
    thumbnailUrl: '',
    scaleFactor: '1.0',
  });

  const handleAuthOrError = useCallback(
    async (err: unknown, fallback: string) => {
      if (err instanceof ApiClientError && err.status === 401) {
        pushToast(
          lang === 'ar'
            ? 'انتهت صلاحية جلسة الإدارة. يرجى تسجيل الدخول مجدداً.'
            : 'Admin session expired. Please sign in again.',
          'error',
        );
        await refreshAuth();
        return;
      }
      pushToast(err instanceof Error ? err.message : fallback, 'error');
    },
    [lang, pushToast, refreshAuth],
  );

  const load = useCallback(async () => {
    try {
      if (mode === 'model-assets') {
        const res = await apiFetch<{ assets: any[] }>('/api/admin/model-assets');
        setAssets(res.assets || []);
      } else {
        const res = await apiFetch<{ conversations: any[] }>('/api/admin/ai-logs');
        setAiLogs(res.conversations || []);
      }
    } catch (err) {
      await handleAuthOrError(err, 'Failed to load data');
    }
  }, [mode, handleAuthOrError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFileUpload = async (file: File, folder: 'models' | 'thumbnails') => {
    const check = validateUploadFileMeta(file.name, file.size, folder);
    if (!check.valid) {
      pushToast(lang === 'ar' ? check.errorAr : check.errorEn, 'error');
      return;
    }

    setUploadingFolder(folder);
    try {
      const contentBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ url: string; bytes: number }>('/api/admin/upload', {
        method: 'POST',
        timeoutMs: 120_000,
        body: JSON.stringify({
          filename: file.name,
          folder,
          contentBase64,
        }),
      });
      if (folder === 'models') {
        setNewAsset((prev) => ({
          ...prev,
          glbUrl: res.url,
          name: prev.name.trim() ? prev.name : file.name.replace(/\.(glb|gltf)$/i, ''),
        }));
      } else {
        setNewAsset((prev) => ({ ...prev, thumbnailUrl: res.url }));
      }
      pushToast(
        lang === 'ar' ? `تم رفع ${file.name} بنجاح` : `Uploaded ${file.name}`,
        'success',
      );
    } catch (err) {
      await handleAuthOrError(err, 'Upload failed');
    } finally {
      setUploadingFolder(null);
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsset.name.trim()) {
      pushToast(lang === 'ar' ? 'يرجى إدخال اسم المجسم' : 'Please enter an asset name', 'error');
      return;
    }
    if (!newAsset.glbUrl.trim()) {
      pushToast(
        lang === 'ar'
          ? 'يرجى رفع ملف .glb/.gltf أو إدخال رابط صالح'
          : 'Please upload a .glb/.gltf model or paste a valid model URL',
        'error',
      );
      return;
    }
    setSaving(true);
    try {
      const fileFormat = newAsset.glbUrl.toLowerCase().endsWith('.gltf') ? 'gltf' : 'glb';
      await apiFetch('/api/admin/model-assets', {
        method: 'POST',
        body: JSON.stringify({
          slug: newAsset.slug.trim(),
          name: newAsset.name.trim(),
          studioType: newAsset.studioType,
          category: newAsset.category,
          glbUrl: newAsset.glbUrl.trim(),
          thumbnailUrl: newAsset.thumbnailUrl.trim() || null,
          fileFormat,
          scaleFactor: Math.min(500, Math.max(10, Math.round((Number(newAsset.scaleFactor) || 1.0) * 100))),
        }),
      });
      setNewAsset({
        slug: '',
        name: '',
        studioType: 'burger',
        category: 'patty',
        glbUrl: '',
        thumbnailUrl: '',
        scaleFactor: '1.0',
      });
      pushToast(
        lang === 'ar' ? 'تم تسجيل مجسم 3D في كتالوج بايت كرافت' : '3D Model Asset registered in BiteCraft catalog',
        'success',
      );
      load();
    } catch (err) {
      await handleAuthOrError(err, 'Failed to create 3D asset');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAsset = async (id: number, label: string) => {
    try {
      await apiFetch(`/api/admin/model-assets/${id}`, { method: 'DELETE' });
      pushToast(lang === 'ar' ? `تم حذف ${label}` : `Removed ${label}`, 'info');
      load();
    } catch (err) {
      await handleAuthOrError(err, 'Failed to remove asset');
    }
  };

  if (mode === 'ai-logs') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#292522]">
            <Sparkles className="h-4 w-4 text-[#F15A3B]" />
            <span>BiteCraft AI Chef Telemetry & Conversations</span>
          </div>
          <p className="mt-1 text-xs text-[#292522]/70">
            Recent customer prompts, chef recommendations, and selected studio blueprints persisted in PostgreSQL.
          </p>
        </div>

        <div className="space-y-3">
          {aiLogs.length === 0 ? (
            <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-8 text-center text-xs text-[#292522]/60">
              No AI Chef conversations recorded yet.
            </div>
          ) : (
            aiLogs.map((conv) => (
              <div key={conv.id} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7D7BE] pb-2">
                  <span className="font-bold text-[#292522]">
                    Session #{conv.id} · {conv.studioContext || 'auto'}
                  </span>
                  <span className="font-mono-num text-[11px] text-[#292522]/65">
                    {new Date(conv.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {(conv.messages || []).map((m: any) => (
                    <div key={m.id} className="flex gap-2">
                      <span className="font-bold uppercase text-[#F15A3B] shrink-0">{m.role}:</span>
                      <span className="text-[#292522]/85">{m.content}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreateAsset} className="rounded-xl border border-[#E7D7BE] bg-[#FFF8EC] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Box className="h-4 w-4 text-[#F15A3B]" />
            <h3 className="font-display text-sm font-bold text-[#292522]">
              {lang === 'ar' ? 'تسجيل أو رفع مجسم 3D (GLB)' : 'Register or Upload 3D GLB Asset'}
            </h3>
          </div>
          <span className="text-[11px] text-[#292522]/60">.GLB / .GLTF · max 25 MB</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <input
            required
            placeholder="Asset Name, e.g. Wagyu 3D Model"
            value={newAsset.name}
            onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs sm:col-span-2"
          />
          <select
            aria-label="Studio type"
            value={newAsset.studioType}
            onChange={(e) => setNewAsset({ ...newAsset, studioType: e.target.value as 'burger' | 'pizza' | 'both' })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          >
            <option value="burger">Burger Studio</option>
            <option value="pizza">Pizza Studio</option>
            <option value="both">Both Studios</option>
          </select>
          <select
            aria-label="Asset category"
            value={newAsset.category}
            onChange={(e) => setNewAsset({ ...newAsset, category: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          >
            <option value="bun">Bun</option>
            <option value="patty">Patty / Protein</option>
            <option value="cheese">Cheese</option>
            <option value="vegetable">Vegetable</option>
            <option value="sauce">Sauce</option>
            <option value="extra">Extra</option>
            <option value="crust">Pizza Crust</option>
            <option value="pizza-topping">Pizza Topping</option>
          </select>
          <input
            placeholder="GLB URL (/uploads/models/... or https://...)"
            value={newAsset.glbUrl}
            onChange={(e) => setNewAsset({ ...newAsset, glbUrl: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs sm:col-span-2"
          />
          <input
            placeholder="Slug (optional, auto-generated)"
            value={newAsset.slug}
            onChange={(e) => setNewAsset({ ...newAsset, slug: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          />
          <input
            type="number"
            step="0.05"
            min="0.1"
            max="5"
            aria-label="Scale Factor"
            placeholder="Scale Factor (1.0)"
            value={newAsset.scaleFactor}
            onChange={(e) => setNewAsset({ ...newAsset, scaleFactor: e.target.value })}
            className="h-9 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs font-semibold text-[#292522] hover:border-[#292522]">
            <Upload className="h-3.5 w-3.5 text-[#F15A3B]" />
            <span>{uploadingFolder === 'models' ? 'Uploading GLB...' : 'Upload .GLB / .GLTF'}</span>
            <input
              type="file"
              accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
              disabled={uploadingFolder !== null}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) handleFileUpload(f, 'models');
              }}
            />
          </label>
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs font-semibold text-[#292522] hover:border-[#292522]">
            <Upload className="h-3.5 w-3.5 text-[#64856A]" />
            <span>{uploadingFolder === 'thumbnails' ? 'Uploading Image...' : 'Upload Thumbnail'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploadingFolder !== null}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) handleFileUpload(f, 'thumbnails');
              }}
            />
          </label>
          {newAsset.thumbnailUrl && (
            <img
              src={newAsset.thumbnailUrl}
              alt="Uploaded thumbnail preview"
              className="h-9 w-9 rounded-lg border border-[#E7D7BE] object-cover"
            />
          )}
          <button
            type="submit"
            disabled={uploadingFolder !== null || saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save 3D Asset'}</span>
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#E7D7BE] bg-[#FFF8EC]">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-[#E7D7BE] bg-[#FFF3DF]">
            <tr>
              <th className="p-3 font-bold">Asset</th>
              <th className="p-3 font-bold">Studio / Category</th>
              <th className="p-3 font-bold">Format / GLB Source</th>
              <th className="p-3 font-bold">Scale</th>
              <th className="p-3 font-bold text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {assets.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[#292522]/60">
                  No external GLB models uploaded yet. Studio ingredients use the photorealistic PBR procedural geometry engine until a GLB asset is linked.
                </td>
              </tr>
            ) : (
              assets.map((a) => (
                <tr key={a.id} className="border-b border-[#E7D7BE]/60">
                  <td className="p-3 font-semibold text-[#292522]">
                    {a.name || a.slug} <span className="text-[#292522]/55">({a.slug})</span>
                  </td>
                  <td className="p-3 uppercase font-semibold text-[#64856A]">
                    {a.studioType} · {a.category}
                  </td>
                  <td className="p-3 font-mono-num text-[11px] text-[#292522]/80">
                    {a.glbUrl || 'Procedural PBR (Built-in)'}
                  </td>
                  <td className="p-3 font-mono-num">{(Number(a.scaleFactor || 100) / 100).toFixed(2)}x</td>
                  <td className="p-3 text-end">
                    {a.glbUrl ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteAsset(a.id, a.name || a.slug)}
                        aria-label={`Delete ${a.name || a.slug}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E7D7BE] text-[#292522]/70 hover:border-[#F15A3B] hover:text-[#F15A3B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="text-[10px] text-[#292522]/45">Built-in</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
