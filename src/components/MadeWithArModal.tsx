import '@google/model-viewer';
import { createElement, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Box, Smartphone, X, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { formatEgp } from '../lib/pricing';

interface MadeWithArModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  studioType: 'burger' | 'pizza';
  config: unknown;
  priceMinor: number;
  calories: number;
  allergens: string[];
  exportGlb: () => Promise<Blob>;
}

export function MadeWithArModal({
  isOpen,
  onClose,
  title,
  studioType,
  config,
  priceMinor,
  calories,
  allergens,
  exportGlb,
}: MadeWithArModalProps) {
  const { lang, pushToast } = useApp();
  const [glbUrl, setGlbUrl] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const exportGlbRef = useRef(exportGlb);
  exportGlbRef.current = exportGlb;
  const configRef = useRef(config);
  configRef.current = config;
  const titleRef = useRef(title);
  titleRef.current = title;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    let objectUrl: string | null = null;

    async function prepareAr() {
      setExporting(true);
      setError(null);
      setShareToken(null);
      try {
        const blob = await exportGlbRef.current();
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setGlbUrl(objectUrl);

        // Register persistent AR snapshot token in PostgreSQL
        try {
          const res = await apiFetch<{ model: { shareToken: string } }>('/api/ar-models', {
            method: 'POST',
            body: JSON.stringify({
              studioType,
              title: titleRef.current || (studioType === 'burger' ? 'Custom 3D Burger' : 'Custom 3D Pizza'),
              config: configRef.current,
            }),
          });
          if (active && res.model?.shareToken) {
            setShareToken(res.model.shareToken);
          }
        } catch {
          // Non-blocking: local GLB AR preview still works even offline
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to prepare 3D AR model');
        }
      } finally {
        if (active) setExporting(false);
      }
    }

    prepareAr();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setGlbUrl(null);
    };
  }, [isOpen, studioType]);

  if (!isOpen) return null;

  const shareUrl =
    typeof window !== 'undefined' && shareToken
      ? `${window.location.origin}/studio/${studioType}?ar=${shareToken}`
      : typeof window !== 'undefined'
        ? window.location.href
        : '';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      pushToast(lang === 'ar' ? 'تم نسخ رابط الواقع المعزز' : 'AR link copied to clipboard', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('Copy failed', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ar-modal-title"
      data-testid="made-with-ar-modal"
    >
      <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-[#6E492D] bg-[#21140E] text-[#FFF3DF] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#FFF3DF]/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F15A3B] text-[#292522]">
              <Box className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#FFC64A]">AR · WebXR</p>
              <h2 id="ar-modal-title" className="font-display text-lg font-bold text-[#FFF3DF]">
                {title || (studioType === 'burger' ? 'Custom Craft Burger' : 'Custom Craft Pizza')}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AR modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#FFF3DF]/15 bg-[#2E1C13] text-[#FFF3DF] hover:border-[#F15A3B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {exporting ? (
            <div className="flex h-[360px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#FFF3DF]/10 bg-[#170D09]">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#F15A3B] border-t-transparent" />
              <p className="text-xs font-semibold text-[#FFF3DF]/80">
                {lang === 'ar' ? 'جاري تجهيز مجسم الواقع المعزز (.GLB)...' : 'Packaging real-time 3D creation (.GLB) for AR...'}
              </p>
            </div>
          ) : error ? (
            <div className="flex h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#F15A3B]/40 bg-[#170D09] p-6 text-center">
              <AlertTriangle className="h-8 w-8 text-[#F15A3B]" />
              <p className="text-sm font-semibold">{error}</p>
            </div>
          ) : glbUrl ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#FFF3DF]/15 bg-[#170D09]">
              {createElement('model-viewer', {
                src: glbUrl,
                alt: title || 'BiteCraft 3D Creation',
                ar: true,
                'ar-modes': 'webxr scene-viewer quick-look',
                'ar-scale': 'auto',
                'camera-controls': true,
                'auto-rotate': true,
                'shadow-intensity': '1.1',
                exposure: '1.08',
                'data-testid': 'ar-model-viewer',
                style: { width: '100%', height: '360px', display: 'block', backgroundColor: '#170D09' },
              })}
            </div>
          ) : null}

          {/* Stats + Allergens */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FFF3DF]/10 bg-[#2A1911] px-4 py-3 text-xs">
            <div className="flex items-center gap-5">
              <div>
                <span className="text-[#FFF3DF]/60">{lang === 'ar' ? 'السعر:' : 'Total:'} </span>
                <span className="font-mono-num font-bold text-[#FFC64A]">{formatEgp(priceMinor, lang)}</span>
              </div>
              <div>
                <span className="text-[#FFF3DF]/60">{lang === 'ar' ? 'السعرات:' : 'Energy:'} </span>
                <span className="font-mono-num font-bold text-[#88C08D]">{calories} kcal</span>
              </div>
            </div>
            {allergens.length > 0 && (
              <div className="text-[#FFF3DF]/80">
                <span className="font-semibold text-[#F15A3B]">{lang === 'ar' ? 'الحساسية:' : 'Allergens:'} </span>
                <span>{allergens.join(', ')}</span>
              </div>
            )}
          </div>

          {/* AR Instructions & Export Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#FFF3DF]/75">
              <Smartphone className="h-4 w-4 text-[#FFC64A] shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'انقر على أيقونة المكعب داخل المعاينة على هاتفك لوضع الطبق على طاولتك بالواقع المعزز.'
                  : 'Tap the AR cube icon on iOS (Quick Look) or Android (Scene Viewer / WebXR) to place on your table at true scale.'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {shareUrl && (
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#FFF3DF]/20 bg-[#2A1911] px-3.5 text-xs font-semibold text-[#FFF3DF] hover:border-[#FFC64A]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#88C08D]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{lang === 'ar' ? 'نسخ الرابط' : 'Copy AR Link'}</span>
                </button>
              )}
              {glbUrl && (
                <a
                  href={glbUrl}
                  download={`${(title || `bitecraft-${studioType}`).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.glb`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#F15A3B] px-4 text-xs font-bold text-[#292522] hover:brightness-95"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{lang === 'ar' ? 'تحميل ملف 3D (.GLB)' : 'Download .GLB'}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
