export const MAX_MODEL_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB binary GLB/GLTF
export const MAX_THUMBNAIL_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB image

export const ALLOWED_MODEL_EXTS = ['.glb', '.gltf'] as const;
export const ALLOWED_THUMBNAIL_EXTS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function validateUploadFileMeta(
  filename: string,
  sizeBytes: number,
  folder: 'models' | 'thumbnails',
): { valid: true; ext: string } | { valid: false; errorEn: string; errorAr: string } {
  const ext = getFileExtension(filename.trim());
  const allowed: readonly string[] = folder === 'models' ? ALLOWED_MODEL_EXTS : ALLOWED_THUMBNAIL_EXTS;
  if (!allowed.includes(ext)) {
    return {
      valid: false,
      errorEn: `Unsupported file type "${ext || 'unknown'}". Allowed: ${allowed.join(', ')}`,
      errorAr: `صيغة الملف غير مدعومة (${ext || 'غير معروف'}). الصيغ المسموحة: ${allowed.join('، ')}`,
    };
  }

  const maxBytes = folder === 'models' ? MAX_MODEL_UPLOAD_BYTES : MAX_THUMBNAIL_UPLOAD_BYTES;
  if (sizeBytes <= 0 || sizeBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      errorEn: `File size must be between 1 byte and ${maxMb} MB.`,
      errorAr: `يجب أن يكون حجم الملف بين 1 بايت و ${maxMb} ميجابايت.`,
    };
  }

  return { valid: true, ext };
}

export function stripBase64DataUrlPrefix(input: string): string {
  const commaIdx = input.indexOf(',');
  if (input.startsWith('data:') && commaIdx !== -1) {
    return input.slice(commaIdx + 1);
  }
  return input;
}

export function validateModelBinaryContent(
  ext: string,
  bytes: Uint8Array,
): { valid: true } | { valid: false; error: string } {
  const lower = ext.toLowerCase();
  if (lower === '.glb') {
    if (
      bytes.length < 12 ||
      bytes[0] !== 0x67 || // 'g'
      bytes[1] !== 0x6c || // 'l'
      bytes[2] !== 0x54 || // 'T'
      bytes[3] !== 0x46 // 'F'
    ) {
      return {
        valid: false,
        error: 'Invalid .glb file: missing binary glTF header.',
      };
    }
    return { valid: true };
  }

  if (lower === '.gltf') {
    try {
      const text = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { valid: false, error: 'Invalid .gltf file: expected JSON scene object.' };
      }
      return { valid: true };
    } catch {
      return { valid: false, error: 'Invalid .gltf file: malformed JSON.' };
    }
  }

  return { valid: true };
}

export function normalizeAssetSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 88);
}

export function generateUniqueAssetSlug(
  preferredSlug: string,
  name: string,
  existingSlugs: Iterable<string>,
  nowMs: number = Date.now(),
): string {
  const existing = new Set(Array.from(existingSlugs, (s) => s.toLowerCase()));
  const base = normalizeAssetSlug(preferredSlug) || normalizeAssetSlug(name) || `asset-${nowMs}`;
  const clampedBase = base.length >= 2 ? base : `asset-${base || nowMs}`;

  if (!existing.has(clampedBase)) {
    return clampedBase;
  }

  let counter = 2;
  while (counter < 10_000) {
    const candidate = `${clampedBase.slice(0, 92)}-${counter}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
    counter += 1;
  }

  return `${clampedBase.slice(0, 80)}-${nowMs}`;
}
