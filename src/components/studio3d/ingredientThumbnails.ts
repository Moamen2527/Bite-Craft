const PHOTO_BY_SLUG: Record<string, string> = {
  // Generated Step 1 Hero Macro Photos
  'brioche-bun': '/src/assets/images/ing_brioche_bun_1796853628240.jpg',
  'sesame-bun': '/src/assets/images/ing_brioche_bun_1796853628240.jpg',
  'beef-patty': '/src/assets/images/ing_seared_beef_patty_1796853628716.jpg',
  'classic-beef-patty': '/src/assets/images/ing_seared_beef_patty_1796853628716.jpg',
  'dry-aged-beef-patty': '/src/assets/images/ing_seared_beef_patty_1796853628716.jpg',
  'smoked-beef-patty': '/src/assets/images/ing_seared_beef_patty_1796853628716.jpg',
  'extra-patty': '/src/assets/images/ing_seared_beef_patty_1796853628716.jpg',
  cheddar: '/src/assets/images/ing_melted_cheddar_1796853629142.jpg',
  'american-cheddar': '/src/assets/images/ing_melted_cheddar_1796853629142.jpg',
  'extra-cheese-slice': '/src/assets/images/ing_melted_cheddar_1796853629142.jpg',
  lettuce: '/src/assets/images/ing_crisp_lettuce_1796853628877.jpg',
  romaine: '/src/assets/images/ing_crisp_lettuce_1796853628877.jpg',
  tomato: '/src/assets/images/ing_juicy_tomato_1796853629777.jpg',
  'beef-bacon': '/src/assets/images/ing_crispy_bacon_1796853629880.jpg',
  'crispy-beef': '/src/assets/images/ing_crispy_bacon_1796853629880.jpg',
  // Existing bundled studio/menu photographs
  'wagyu-patty': '/src/assets/images/product_wagyu_truffle_burger_1796764855804.jpg',
  'crispy-chicken-patty': '/src/assets/images/product_crispy_chicken_burger_1796764855383.jpg',
  'spicy-chicken-patty': '/src/assets/images/product_crispy_chicken_burger_1796764855383.jpg',
  'fried-mozzarella': '/src/assets/images/product_mozzarella_sticks_1796732724913.jpg',
};

const generatedThumbCache = new Map<string, string>();

function renderMacroFoodCanvasThumb(slug: string, groupSlug: string, colorHex: string): string {
  const key = `${slug}:${groupSlug}:${colorHex}`;
  const cached = generatedThumbCache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') {
    return PHOTO_BY_SLUG['beef-patty'];
  }

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // Warm dark espresso studio vignette background
  const bg = ctx.createRadialGradient(64, 58, 8, 64, 64, 82);
  bg.addColorStop(0, '#362116');
  bg.addColorStop(0.7, '#1B100B');
  bg.addColorStop(1, '#100805');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);

  // Soft studio rim halo
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(64, 98, 42, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (slug.includes('onion') && !slug.includes('caramelized') && !slug.includes('crispy') && !slug.includes('rings-topping')) {
    const isRed = slug.includes('red');
    const outer = isRed ? '#7E2450' : '#E7DEC9';
    const mid = isRed ? '#E6C2D6' : '#FBF8F0';
    for (let r = 0; r < 3; r++) {
      const rx = 38 - r * 9;
      ctx.strokeStyle = outer;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.ellipse(64 + (r - 1) * 4, 62 + (r === 1 ? -4 : 3), rx, rx * 0.72, 0.12 * r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = mid;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
  } else if (slug === 'pickles' || slug === 'jalapenos') {
    const rim = slug === 'jalapenos' ? '#2A6924' : '#4C6E42';
    const center = slug === 'jalapenos' ? '#C4DE8A' : '#8CAE6F';
    for (let k = 0; k < 2; k++) {
      const cx = k === 0 ? 52 : 76;
      const cy = k === 0 ? 68 : 56;
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 26, 20, k * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = center;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 20, 14, k * 0.3, 0, Math.PI * 2);
      ctx.fill();
      if (slug === 'jalapenos') {
        ctx.fillStyle = '#1B100B';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (groupSlug === 'sauces' || slug.includes('sauce') || slug.includes('aioli') || slug.includes('mayo') || slug.includes('sriracha') || slug.includes('bbq') || slug.includes('mustard') || slug.includes('ranch') || slug.includes('island')) {
    // Ramekin ceramic bowl + glossy sculpted sauce swirl & sheen highlight
    ctx.fillStyle = '#382E29';
    ctx.beginPath();
    ctx.ellipse(64, 68, 44, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6A564A';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const sGrad = ctx.createRadialGradient(54, 58, 6, 64, 66, 38);
    sGrad.addColorStop(0, '#FFFFFF');
    sGrad.addColorStop(0.18, colorHex);
    sGrad.addColorStop(1, colorHex);
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.ellipse(64, 66, 37, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular glossy ribbon swirl
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(62, 65, 19, 0.2, Math.PI * 1.15);
    ctx.stroke();
  } else if (groupSlug === 'buns') {
    const grad = ctx.createRadialGradient(54, 48, 8, 64, 64, 46);
    grad.addColorStop(0, '#FFE4A8');
    grad.addColorStop(0.45, colorHex);
    grad.addColorStop(1, '#2D170A');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(64, 66, 44, 34, 0, Math.PI, 0);
    ctx.ellipse(64, 72, 44, 14, 0, 0, Math.PI);
    ctx.fill();
  } else if (groupSlug === 'cheeses') {
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.moveTo(26, 46);
    ctx.lineTo(94, 36);
    ctx.lineTo(106, 76);
    ctx.lineTo(36, 94);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(62, 56, 22, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rich shaded food medallion with specular gloss
    const grad = ctx.createRadialGradient(52, 50, 6, 64, 64, 42);
    grad.addColorStop(0, '#FFE4BE');
    grad.addColorStop(0.28, colorHex);
    grad.addColorStop(1, '#1B0D07');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(64, 64, 38, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const dataUrl = c.toDataURL('image/png');
  generatedThumbCache.set(key, dataUrl);
  return dataUrl;
}

export function getIngredientPhotoThumbnail(
  slug: string,
  groupSlug: string,
  colorHex: string,
  explicitUrl?: string | null,
): string {
  if (explicitUrl) return explicitUrl;
  if (PHOTO_BY_SLUG[slug]) return PHOTO_BY_SLUG[slug];
  return renderMacroFoodCanvasThumb(slug, groupSlug, colorHex);
}
