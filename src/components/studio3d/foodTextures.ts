import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

const cachedSets = new Map<string, PbrTextureSet>();
const cachedSingleTextures = new Map<string, THREE.Texture>();
const sharedTextureSet = new Set<THREE.Texture>();

export function getSharedTexturesKeepSet(): Set<THREE.Texture> {
  return sharedTextureSet;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  repeat: number | [number, number] = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const [rx, ry] = Array.isArray(repeat) ? repeat : [repeat, repeat];
  if (rx !== 1 || ry !== 1) tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sharedTextureSet.add(tex);
  return tex;
}

/**
 * Generates an OpenGL tangent-space Normal Map (DataTexture) via Sobel gradient convolution
 * over the grayscale height canvas. Wrap-aware so tiled UV surfaces remain seamless.
 */
function createNormalMapFromHeightCanvas(
  bumpCanvas: HTMLCanvasElement,
  strength = 2.6,
  repeat: number | [number, number] = 1,
): THREE.DataTexture {
  const w = bumpCanvas.width;
  const h = bumpCanvas.height;
  const ctx = bumpCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const [rx, ry] = Array.isArray(repeat) ? repeat : [repeat, repeat];
  if (rx !== 1 || ry !== 1) tex.repeat.set(rx, ry);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sharedTextureSet.add(tex);
  return tex;
}

function finalizePbrSet(
  key: string,
  color: HTMLCanvasElement,
  bump: HTMLCanvasElement,
  rough: HTMLCanvasElement,
  normalStrength = 2.6,
  repeat: number | [number, number] = 1,
): PbrTextureSet {
  const set: PbrTextureSet = {
    map: configureTexture(color, true, repeat),
    bumpMap: configureTexture(bump, false, repeat),
    normalMap: createNormalMapFromHeightCanvas(bump, normalStrength, repeat),
    roughnessMap: configureTexture(rough, false, repeat),
  };
  cachedSets.set(key, set);
  return set;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function makeCanvasPair(size = 512) {
  const color = document.createElement('canvas');
  const bump = document.createElement('canvas');
  const rough = document.createElement('canvas');
  color.width = bump.width = rough.width = size;
  color.height = bump.height = rough.height = size;
  return {
    color,
    bump,
    rough,
    cCtx: color.getContext('2d')!,
    bCtx: bump.getContext('2d')!,
    rCtx: rough.getContext('2d')!,
    size,
  };
}

export function getContactShadowTexture(): THREE.Texture {
  const key = 'contact-shadow';
  const existing = cachedSingleTextures.get(key);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(12, 6, 3, 0.84)');
  grad.addColorStop(0.42, 'rgba(16, 8, 4, 0.46)');
  grad.addColorStop(0.78, 'rgba(20, 10, 5, 0.14)');
  grad.addColorStop(1, 'rgba(20, 10, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  sharedTextureSet.add(tex);
  cachedSingleTextures.set(key, tex);
  return tex;
}

let polyHavenDarkWoodPromise: Promise<PbrTextureSet> | null = null;

/**
 * Loads CC0 1.0 Poly Haven dark_wood 1K PBR textures (Diffuse, nor_gl Normal, Roughness).
 * Source: https://polyhaven.com/a/dark_wood
 */
export function loadPolyHavenDarkWoodTextures(): Promise<PbrTextureSet> {
  if (polyHavenDarkWoodPromise) return polyHavenDarkWoodPromise;
  const key = 'wood:polyhaven:dark_wood_1k';
  const existing = cachedSets.get(key);
  if (existing) return Promise.resolve(existing);

  const loader = new THREE.TextureLoader();
  const loadTex = (url: string, srgb: boolean) =>
    new Promise<THREE.Texture>((resolve, reject) => {
      loader.load(
        url,
        (tex) => {
          tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = 4;
          tex.needsUpdate = true;
          sharedTextureSet.add(tex);
          resolve(tex);
        },
        undefined,
        reject,
      );
    });

  polyHavenDarkWoodPromise = Promise.all([
    loadTex('/assets/textures/dark_wood_diff_1k.jpg', true),
    loadTex('/assets/textures/dark_wood_nor_gl_1k.jpg', false),
    loadTex('/assets/textures/dark_wood_rough_1k.jpg', false),
  ]).then(([map, normalMap, roughnessMap]) => {
    const set: PbrTextureSet = {
      map,
      bumpMap: roughnessMap,
      normalMap,
      roughnessMap,
    };
    cachedSets.set(key, set);
    return set;
  });

  return polyHavenDarkWoodPromise;
}

export function getWoodBoardTextures(tone: 'darkOak' | 'pizzaPeel' = 'darkOak'): PbrTextureSet {
  const key = `wood:${tone}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const rand = mulberry32(tone === 'darkOak' ? 104729 : 224737);

  cCtx.fillStyle = tone === 'darkOak' ? '#3B2011' : '#6F4526';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(165,165,165)';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.13) * 6;
    const band = Math.sin((y + wave) * 0.22) * 0.5 + 0.5;
    const dark = tone === 'darkOak' ? 24 + band * 24 : 55 + band * 35;
    cCtx.fillStyle = `rgba(${Math.round(dark + 24)}, ${Math.round(dark + 5)}, ${Math.round(dark - 10)}, 0.42)`;
    cCtx.fillRect(0, y, size, 1.5);

    const bVal = Math.round(112 + band * 36);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 1.5);

    const rVal = Math.round(135 + (1 - band) * 55);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, y, size, 1.5);
  }

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 30 + rand() * 140;
    cCtx.strokeStyle = rand() > 0.5 ? 'rgba(22, 10, 4, 0.28)' : 'rgba(138, 86, 48, 0.16)';
    cCtx.lineWidth = 0.8 + rand() * 1.6;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.bezierCurveTo(x + len * 0.35, y + (rand() - 0.5) * 6, x + len * 0.7, y + (rand() - 0.5) * 6, x + len, y);
    cCtx.stroke();
  }

  for (const py of [170, 342]) {
    cCtx.fillStyle = 'rgba(14, 7, 3, 0.56)';
    cCtx.fillRect(0, py, size, 2.5);
    bCtx.fillStyle = 'rgb(52,52,52)';
    bCtx.fillRect(0, py, size, 2.5);
  }

  return finalizePbrSet(key, color, bump, rough, 2.4);
}

export function getBunTextures(slug: string, baseHex: string): PbrTextureSet {
  const key = `bun:v2:${slug}:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);
  const isCharcoal = slug.includes('charcoal');
  const isPretzel = slug.includes('pretzel');
  const isWheat = slug.includes('wheat');

  // Vertical UV dome gradient: deep glossy mahogany crown -> warm golden shoulder -> pale toasted skirt band
  const vert = cCtx.createLinearGradient(0, 0, 0, size);
  if (isCharcoal) {
    vert.addColorStop(0, '#363230');
    vert.addColorStop(0.55, '#252220');
    vert.addColorStop(0.88, '#1E1B1A');
    vert.addColorStop(1, '#3D3834');
  } else if (isPretzel) {
    vert.addColorStop(0, '#5E290F');
    vert.addColorStop(0.55, '#7A3818');
    vert.addColorStop(0.84, '#A8642D');
    vert.addColorStop(1, '#D69A56');
  } else {
    // Rich golden-amber bakery brioche gradient (deep honey-brown crown -> golden shoulder -> pale toasted skirt)
    const warmR = Math.round(r * 0.92);
    const warmG = Math.round(g * 0.98);
    const warmB = Math.min(255, Math.round(b * 1.06));
    vert.addColorStop(0, `rgb(${Math.max(0, warmR - 46)}, ${Math.max(0, warmG - 38)}, ${Math.max(0, warmB - 24)})`);
    vert.addColorStop(0.45, `rgb(${Math.min(255, warmR)}, ${Math.min(255, warmG)}, ${Math.max(0, warmB)})`);
    vert.addColorStop(0.8, `rgb(${Math.min(255, warmR + 26)}, ${Math.min(255, warmG + 28)}, ${Math.min(255, warmB + 22)})`);
    vert.addColorStop(0.94, '#F0CA88');
    vert.addColorStop(1, '#E6BA72');
  }
  cCtx.fillStyle = vert;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(132,132,132)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = isPretzel ? 'rgb(74,74,74)' : isCharcoal ? 'rgb(156,156,156)' : 'rgb(96,96,96)';
  rCtx.fillRect(0, 0, size, size);

  // Soft isotropic oven-browning mottling (no horizontal lines that streak around Lathe UVs)
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size * 0.85;
    const rad = 12 + rand() * 28;
    const gMottle = cCtx.createRadialGradient(x, y, 1, x, y, rad);
    gMottle.addColorStop(
      0,
      isCharcoal
        ? 'rgba(48, 44, 42, 0.08)'
        : rand() > 0.45
          ? 'rgba(138, 72, 22, 0.07)'
          : 'rgba(255, 224, 160, 0.06)',
    );
    gMottle.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = gMottle;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine baked crust micro-pores & blisters
  for (let i = 0; i < 2100; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.7 + rand() * 2.6;
    const isPore = rand() > 0.58;
    cCtx.fillStyle = isCharcoal
      ? isPore
        ? 'rgba(18, 16, 15, 0.28)'
        : 'rgba(68, 63, 60, 0.16)'
      : isPore
        ? `rgba(${Math.max(0, r - 70)}, ${Math.max(0, g - 58)}, ${Math.max(0, b - 38)}, 0.16)`
        : `rgba(${Math.min(255, r + 32)}, ${Math.min(255, g + 28)}, ${Math.min(255, b + 16)}, 0.11)`;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const bv = isPore ? Math.round(92 + rand() * 24) : Math.round(145 + rand() * 34);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.34)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
    bCtx.fill();

    const rv = Math.round((isPretzel ? 62 : 84) + rand() * 68);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  if (isWheat) {
    for (let i = 0; i < 240; i++) {
      cCtx.fillStyle = rand() > 0.45 ? 'rgba(84, 48, 22, 0.45)' : 'rgba(235, 210, 165, 0.5)';
      cCtx.fillRect(rand() * size, rand() * size, 2 + rand() * 3.5, 1.5);
    }
  }

  return finalizePbrSet(key, color, bump, rough, 2.0);
}

export function getToastedCrumbTextures(isCharcoal: boolean): PbrTextureSet {
  const key = `crumb:v2:${isCharcoal ? 'charcoal' : 'warm'}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const rand = mulberry32(isCharcoal ? 991 : 443);

  cCtx.fillStyle = isCharcoal ? '#3B3633' : '#F0C57D';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(155,155,155)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(195,195,195)';
  rCtx.fillRect(0, 0, size, size);

  const ring = cCtx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size * 0.5);
  ring.addColorStop(0, 'rgba(255, 240, 200, 0.14)');
  ring.addColorStop(0.72, isCharcoal ? 'rgba(20,18,16,0.45)' : 'rgba(168, 92, 26, 0.45)');
  ring.addColorStop(1, isCharcoal ? 'rgba(14,12,10,0.75)' : 'rgba(104, 48, 14, 0.72)');
  cCtx.fillStyle = ring;
  cCtx.fillRect(0, 0, size, size);

  // Open airy butter-toasted crumb alveoles
  for (let i = 0; i < 820; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 1.2 + rand() * 5.2;
    cCtx.fillStyle = isCharcoal ? 'rgba(20,18,17,0.48)' : 'rgba(154, 90, 32, 0.34)';
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = 'rgb(52,52,52)';
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  return finalizePbrSet(key, color, bump, rough, 3.0);
}

export function getPattyTextures(slug: string, baseHex: string): PbrTextureSet {
  const key = `patty:v2:${slug}:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);
  const isCrispyChicken = slug.includes('crispy') || slug.includes('spicy-chicken');
  const isGrilledChicken = slug.includes('grilled-chicken');

  cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(120,120,120)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = isCrispyChicken ? 'rgb(155,155,155)' : 'rgb(108,108,108)';
  rCtx.fillRect(0, 0, size, size);

  if (isCrispyChicken) {
    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 4 + rand() * 14;
      const h = 3 + rand() * 8;
      const bright = rand() > 0.44;
      cCtx.fillStyle = bright
        ? `rgba(${Math.min(255, r + 48)}, ${Math.min(255, g + 36)}, ${Math.min(255, b + 16)}, 0.45)`
        : `rgba(${Math.max(0, r - 52)}, ${Math.max(0, g - 38)}, ${Math.max(0, b - 22)}, 0.45)`;
      cCtx.save();
      cCtx.translate(x, y);
      cCtx.rotate(rand() * Math.PI);
      cCtx.fillRect(-w / 2, -h / 2, w, h);
      cCtx.restore();

      const bv = bright ? 225 : 58;
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.48)`;
      bCtx.fillRect(x, y, w * 0.75, h * 0.75);
    }
  } else {
    // High-contrast coarse ground beef Maillard crust, charred edges, and wet juice pockets
    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 1.4 + rand() * 6.8;
      const toneRoll = rand();
      if (toneRoll < 0.34) {
        cCtx.fillStyle = isGrilledChicken ? 'rgba(135, 76, 30, 0.36)' : 'rgba(32, 13, 7, 0.5)';
        rCtx.fillStyle = 'rgba(182,182,182,0.34)';
      } else if (toneRoll < 0.7) {
        cCtx.fillStyle = `rgba(${Math.min(255, r + 36)}, ${Math.min(255, g + 22)}, ${Math.min(255, b + 14)}, 0.44)`;
        rCtx.fillStyle = 'rgba(110,110,110,0.34)';
      } else {
        cCtx.fillStyle = isGrilledChicken
          ? 'rgba(232, 188, 128, 0.42)'
          : slug.includes('wagyu')
            ? 'rgba(222, 145, 96, 0.46)'
            : 'rgba(178, 98, 60, 0.42)';
        rCtx.fillStyle = 'rgba(28,28,28,0.68)'; // Glistening wet specular pockets
      }
      cCtx.beginPath();
      cCtx.arc(x, y, rad, 0, Math.PI * 2);
      cCtx.fill();
      rCtx.beginPath();
      rCtx.arc(x, y, rad, 0, Math.PI * 2);
      rCtx.fill();

      const bv = Math.round(45 + rand() * 205);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.46)`;
      bCtx.beginPath();
      bCtx.arc(x, y, rad * 0.85, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Subtle dark caramelization crust fissures + open-flame char marks
    for (let i = 0; i < 220; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 10 + rand() * 34;
      const a = rand() * Math.PI * 2;
      cCtx.strokeStyle = 'rgba(20, 8, 4, 0.48)';
      cCtx.lineWidth = 1.4 + rand() * 2.2;
      cCtx.beginPath();
      cCtx.moveTo(x, y);
      cCtx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      cCtx.stroke();

      bCtx.strokeStyle = 'rgba(30,30,30,0.65)';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      bCtx.stroke();
    }

    // Cracked black pepper & sea-salt sear flecks
    for (let i = 0; i < 110; i++) {
      const x = rand() * size;
      const y = rand() * size;
      cCtx.fillStyle = rand() > 0.4 ? 'rgba(18,12,8,0.72)' : 'rgba(245,235,220,0.45)';
      cCtx.fillRect(x, y, 2.2, 2.2);
    }
  }

  return finalizePbrSet(key, color, bump, rough, 3.6, [5, 1]);
}

export function getCheeseTextures(slug: string, baseHex: string): PbrTextureSet {
  const key = `cheese:v2:${slug}:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);

  const isMozz = slug.includes('mozzarella') || slug.includes('four-cheese') || slug.includes('provolone') || slug.includes('fior');
  const warmR = isMozz ? Math.min(255, Math.round(r * 0.96)) : r;
  const warmG = isMozz ? Math.min(255, Math.round(g * 0.9)) : g;
  const warmB = isMozz ? Math.min(255, Math.round(b * 0.74)) : b;

  cCtx.fillStyle = `rgb(${warmR}, ${warmG}, ${warmB})`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(48,48,48)'; // Soft glossy melted butterfat sheen
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 5 + rand() * 22;
    const isBlister = isMozz && rand() > 0.72;
    cCtx.fillStyle = isBlister
      ? 'rgba(188, 102, 20, 0.42)'
      : rand() > 0.5
        ? `rgba(${Math.min(255, warmR + 24)}, ${Math.min(255, warmG + 18)}, ${Math.min(255, warmB + 10)}, 0.25)`
        : `rgba(${Math.max(0, warmR - 22)}, ${Math.max(0, warmG - 22)}, ${Math.max(0, warmB - 14)}, 0.18)`;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const bv = isBlister ? 176 : rand() > 0.5 ? 142 : 116;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.32)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  if (slug.includes('pepper-jack')) {
    for (let i = 0; i < 140; i++) {
      cCtx.fillStyle = rand() > 0.4 ? '#2F6E2A' : '#BA2E1E';
      cCtx.fillRect(rand() * size, rand() * size, 3 + rand() * 5, 2 + rand() * 3.5);
    }
  } else if (slug.includes('blue') || slug.includes('gorgonzola')) {
    for (let i = 0; i < 95; i++) {
      cCtx.fillStyle = 'rgba(64, 92, 98, 0.52)';
      cCtx.beginPath();
      cCtx.ellipse(rand() * size, rand() * size, 2 + rand() * 9, 1 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  return finalizePbrSet(key, color, bump, rough, 1.5);
}

export function getLettuceTextures(baseHex: string): PbrTextureSet {
  const key = `lettuce:v3:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);

  const grad = cCtx.createRadialGradient(size * 0.5, size * 0.5, 16, size * 0.5, size * 0.5, size * 0.55);
  grad.addColorStop(0, `rgb(${Math.min(255, r + 52)}, ${Math.min(255, g + 46)}, ${Math.min(255, b + 34)})`);
  grad.addColorStop(0.6, `rgb(${r}, ${g}, ${b})`);
  grad.addColorStop(1, `rgb(${Math.max(0, r - 30)}, ${Math.max(0, g - 18)}, ${Math.max(0, b - 14)})`);
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(122,122,122)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(88,88,88)';
  rCtx.fillRect(0, 0, size, size);

  // Soft natural organic chlorophyll mottling & ruffled leaf pockets (no rigid geometric grid lines)
  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 4 + rand() * 16;
    cCtx.fillStyle = rand() > 0.48 ? 'rgba(176, 224, 126, 0.12)' : 'rgba(34, 86, 24, 0.13)';
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const bv = rand() > 0.5 ? 148 : 98;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle curved organic leaf veins radiating outward cleanly
  for (let i = 0; i < 14; i++) {
    const startX = size * 0.5 + (rand() - 0.5) * 40;
    const ang = -Math.PI * 0.85 + (i / 13) * Math.PI * 0.7;
    const len = 140 + rand() * 140;
    cCtx.strokeStyle = 'rgba(218, 242, 184, 0.22)';
    cCtx.lineWidth = 2.2 + rand() * 2.2;
    cCtx.beginPath();
    cCtx.moveTo(startX, size * 0.92);
    cCtx.quadraticCurveTo(
      startX + Math.cos(ang) * len * 0.5,
      size * 0.92 + Math.sin(ang) * len * 0.5,
      startX + Math.cos(ang + (rand() - 0.5) * 0.2) * len,
      size * 0.92 + Math.sin(ang) * len,
    );
    cCtx.stroke();

    bCtx.strokeStyle = 'rgba(182,182,182,0.34)';
    bCtx.lineWidth = 3;
    bCtx.stroke();
  }

  return finalizePbrSet(key, color, bump, rough, 2.2);
}

export function getTomatoTextures(): PbrTextureSet {
  const key = 'tomato:heirloom:v2';
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const cx = size / 2;
  const cy = size / 2;

  cCtx.fillStyle = '#C92014';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(156,156,156)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(34,34,34)'; // Wet heirloom tomato sheen
  rCtx.fillRect(0, 0, size, size);

  const inner = cCtx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.48);
  inner.addColorStop(0, '#F59B82');
  inner.addColorStop(0.18, '#DF3824');
  inner.addColorStop(0.82, '#C41F13');
  inner.addColorStop(0.95, '#9A140B');
  inner.addColorStop(1, '#7D0E07');
  cCtx.fillStyle = inner;
  cCtx.fillRect(0, 0, size, size);

  // 5 radial seed gel locules with recessed heightfield + golden seeds + glossy low-roughness gel
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 + 0.35;
    const lx = cx + Math.cos(a) * 96;
    const ly = cy + Math.sin(a) * 96;
    cCtx.fillStyle = 'rgba(128, 14, 10, 0.78)';
    cCtx.beginPath();
    cCtx.ellipse(lx, ly, 58, 38, a, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = 'rgb(70,70,70)';
    bCtx.beginPath();
    bCtx.ellipse(lx, ly, 54, 34, a, 0, Math.PI * 2);
    bCtx.fill();

    rCtx.fillStyle = 'rgb(16,16,16)';
    rCtx.beginPath();
    rCtx.ellipse(lx, ly, 52, 32, a, 0, Math.PI * 2);
    rCtx.fill();

    for (let s = 0; s < 6; s++) {
      const sx = lx + Math.cos(a + (s - 2.5) * 0.24) * 30;
      const sy = ly + Math.sin(a + (s - 2.5) * 0.24) * 30;
      cCtx.fillStyle = '#F7D27A';
      cCtx.beginPath();
      cCtx.ellipse(sx, sy, 6.2, 3.8, a, 0, Math.PI * 2);
      cCtx.fill();

      bCtx.fillStyle = 'rgb(198,198,198)';
      bCtx.beginPath();
      bCtx.ellipse(sx, sy, 5.8, 3.4, a, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  return finalizePbrSet(key, color, bump, rough, 2.8);
}

export function getOnionTextures(baseHex: string): PbrTextureSet {
  const key = `onion:v2:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(256);
  const [r, g, b] = hexToRgb(baseHex);
  const vert = cCtx.createLinearGradient(0, 0, 0, size);
  vert.addColorStop(0, `rgb(${Math.max(0, r - 25)}, ${Math.max(0, g - 18)}, ${Math.max(0, b - 10)})`);
  vert.addColorStop(0.28, '#F7EFF4');
  vert.addColorStop(0.75, '#EAD5E2');
  vert.addColorStop(1, `rgb(${r}, ${g}, ${b})`);
  cCtx.fillStyle = vert;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(54,54,54)'; // Crisp glossy moisture
  rCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 6) {
    cCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    cCtx.fillRect(x, 0, 2, size);
    bCtx.fillStyle = 'rgb(146,146,146)';
    bCtx.fillRect(x, 0, 2, size);
  }

  return finalizePbrSet(key, color, bump, rough, 1.4);
}

export function getPickleTextures(baseHex: string): PbrTextureSet {
  const key = `pickle:v2:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(256);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);

  const grad = cCtx.createRadialGradient(128, 128, 12, 128, 128, 126);
  grad.addColorStop(0, '#96B579');
  grad.addColorStop(0.78, `rgb(${r}, ${g}, ${b})`);
  grad.addColorStop(1, '#314D26');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(64,64,64)';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rad = 118 + (i % 2) * 8;
    bCtx.fillStyle = i % 2 === 0 ? 'rgb(190,190,190)' : 'rgb(80,80,80)';
    bCtx.beginPath();
    bCtx.arc(128 + Math.cos(a) * rad, 128 + Math.sin(a) * rad, 8, 0, Math.PI * 2);
    bCtx.fill();
  }
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2;
    const d = 14 + rand() * 48;
    cCtx.fillStyle = 'rgba(232, 236, 174, 0.7)';
    cCtx.beginPath();
    cCtx.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 4, 2.4, a, 0, Math.PI * 2);
    cCtx.fill();
  }

  return finalizePbrSet(key, color, bump, rough, 2.4);
}

export function getBaconTextures(): PbrTextureSet {
  const key = 'bacon:beef:v2';
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(512);
  const rand = mulberry32(4111);

  cCtx.fillStyle = '#6A2115';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(62,62,62)';
  rCtx.fillRect(0, 0, size, size);

  // Smoky mahogany lean ribbons & crisp golden rendered fat marbling
  for (let y = 0; y < size; y += 8) {
    const wave = Math.sin(y * 0.08);
    const isFat = (y + Math.round(wave * 10)) % 44 < 14;
    cCtx.fillStyle = isFat
      ? 'rgba(240, 200, 148, 0.85)'
      : rand() > 0.35
        ? 'rgba(84, 24, 15, 0.88)'
        : 'rgba(130, 42, 24, 0.85)';
    cCtx.fillRect(0, y, size, 8);
    const bv = isFat ? 182 : 102;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 8);
    const rv = isFat ? 34 : 92;
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, size, 8);
  }

  // Charred dark caramelized edges & peppercorn flecks
  for (let i = 0; i < 400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    cCtx.fillStyle = rand() > 0.45 ? 'rgba(26, 8, 5, 0.46)' : 'rgba(255, 224, 175, 0.2)';
    cCtx.fillRect(x, y, 2 + rand() * 5, 2 + rand() * 3);
  }

  return finalizePbrSet(key, color, bump, rough, 2.8);
}

export function getSauceTextures(slug: string, baseHex: string): PbrTextureSet {
  const key = `burgerSauce:${slug}:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(256);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);

  cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(34,34,34)';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 1 + rand() * 3.5;
    cCtx.fillStyle = rand() > 0.65 ? 'rgba(42, 72, 26, 0.45)' : 'rgba(182, 48, 22, 0.35)';
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
    bCtx.fillStyle = 'rgb(156,156,156)';
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  return finalizePbrSet(key, color, bump, rough, 1.4);
}

export function getPizzaCrustTextures(slug: string, baseHex: string): PbrTextureSet {
  const key = `pizzaCrust:${slug}:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(256);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);

  cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(185,185,185)';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 360; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 1.5 + rand() * 5.5;
    const char = rand() > 0.82;
    cCtx.fillStyle = char
      ? 'rgba(34, 18, 10, 0.56)'
      : rand() > 0.5
        ? 'rgba(246, 234, 206, 0.25)'
        : `rgba(${Math.max(0, r - 36)}, ${Math.max(0, g - 32)}, ${Math.max(0, b - 24)}, 0.25)`;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const bv = char ? 185 : Math.round(105 + rand() * 50);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.4)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  return finalizePbrSet(key, color, bump, rough, 2.2, 2);
}

export function getPizzaSauceTextures(slug: string, baseHex: string): PbrTextureSet {
  const key = `pizzaSauce:${slug}:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(256);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);

  cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(56,56,56)';
  rCtx.fillRect(0, 0, size, size);

  const isCream = slug.includes('cream') || slug.includes('alfredo') || slug.includes('bianca') || slug.includes('no-sauce');
  for (let i = 0; i < 400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 1.2 + rand() * 4.5;
    cCtx.fillStyle = isCream
      ? rand() > 0.88
        ? 'rgba(42, 34, 24, 0.35)'
        : 'rgba(255, 250, 236, 0.28)'
      : rand() > 0.85
        ? 'rgba(42, 82, 32, 0.42)'
        : `rgba(${Math.max(0, r - 35)}, ${Math.max(0, g - 15)}, ${Math.max(0, b - 12)}, 0.36)`;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const bv = Math.round(105 + rand() * 58);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  return finalizePbrSet(key, color, bump, rough, 2.0);
}

export function getPepperoniTextures(baseHex: string): PbrTextureSet {
  const key = `pepperoni:${baseHex}`;
  const found = cachedSets.get(key);
  if (found) return found;

  const { color, bump, rough, cCtx, bCtx, rCtx, size } = makeCanvasPair(128);
  const rand = mulberry32(hashKey(key));
  const [r, g, b] = hexToRgb(baseHex);

  const grad = cCtx.createRadialGradient(64, 64, 10, 64, 64, 64);
  grad.addColorStop(0, `rgb(${r}, ${g}, ${b})`);
  grad.addColorStop(0.8, `rgb(${Math.max(0, r - 25)}, ${Math.max(0, g - 12)}, ${Math.max(0, b - 10)})`);
  grad.addColorStop(1, '#3B100C');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 128, 128);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, 128, 128);
  rCtx.fillStyle = 'rgb(52,52,52)';
  rCtx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 85; i++) {
    const x = 14 + rand() * 100;
    const y = 14 + rand() * 100;
    const rad = 1 + rand() * 2.8;
    cCtx.fillStyle = rand() > 0.3 ? 'rgba(246, 206, 178, 0.6)' : 'rgba(92, 18, 12, 0.5)';
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  return finalizePbrSet(key, color, bump, rough, 2.0);
}
