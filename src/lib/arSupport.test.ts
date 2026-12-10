import assert from 'node:assert/strict';
import test from 'node:test';
import { detectArSupport } from './arSupport.ts';

test('returns false on unsupported desktop browser environment', async () => {
  const supported = await detectArSupport({
    xrIsSessionSupported: async () => false,
    supportsQuickLook: () => false,
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
  });
  assert.equal(supported, false);
});

test('returns true when WebXR immersive-ar is supported', async () => {
  const supported = await detectArSupport({
    xrIsSessionSupported: async (mode) => mode === 'immersive-ar',
    supportsQuickLook: () => false,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
  });
  assert.equal(supported, true);
});

test('returns true when iOS Safari Quick Look rel="ar" is supported', async () => {
  const supported = await detectArSupport({
    xrIsSessionSupported: async () => false,
    supportsQuickLook: () => true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
  });
  assert.equal(supported, true);
});

test('handles WebXR rejection gracefully without throwing', async () => {
  const supported = await detectArSupport({
    xrIsSessionSupported: async () => {
      throw new Error('XR blocked by permissions policy');
    },
    supportsQuickLook: () => false,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',
  });
  assert.equal(supported, false);
});
