export interface ArEnvironmentProbe {
  xrIsSessionSupported?: (mode: string) => Promise<boolean>;
  supportsQuickLook?: () => boolean;
  userAgent?: string;
}

export async function detectArSupport(probe?: ArEnvironmentProbe): Promise<boolean> {
  if (typeof window === 'undefined' && !probe) {
    return false;
  }

  // 1. Standard WebXR 'immersive-ar' check (Android Chrome / AR headsets / WebXR devices)
  try {
    const checkXr =
      probe?.xrIsSessionSupported ??
      (typeof navigator !== 'undefined' &&
      'xr' in navigator &&
      typeof (navigator as Navigator & { xr?: { isSessionSupported?: (mode: string) => Promise<boolean> } }).xr
        ?.isSessionSupported === 'function'
        ? (mode: string) =>
            (navigator as Navigator & { xr: { isSessionSupported: (mode: string) => Promise<boolean> } }).xr.isSessionSupported(
              mode,
            )
        : null);

    if (checkXr) {
      const supported = await checkXr('immersive-ar');
      if (supported) return true;
    }
  } catch {
    // Ignore permission/security errors on restricted iframes
  }

  // 2. Apple iOS Safari Quick Look (<a rel="ar"> support)
  try {
    const checkQuickLook =
      probe?.supportsQuickLook ??
      (() => {
        if (typeof document === 'undefined') return false;
        const a = document.createElement('a');
        return Boolean(a.relList && typeof a.relList.supports === 'function' && a.relList.supports('ar'));
      });
    if (checkQuickLook()) return true;
  } catch {
    // Ignore
  }

  // 3. Android mobile Scene Viewer Intent capability (only genuine Android phones/tablets)
  const ua = probe?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/Android/i.test(ua) && /Mobile|Tablet|SM-|Pixel/i.test(ua)) {
    return true;
  }

  return false;
}
