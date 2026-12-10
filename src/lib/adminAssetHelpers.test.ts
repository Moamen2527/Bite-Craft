import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateUniqueAssetSlug,
  MAX_MODEL_UPLOAD_BYTES,
  stripBase64DataUrlPrefix,
  validateModelBinaryContent,
  validateUploadFileMeta,
} from './adminAssetHelpers.ts';

test('validateUploadFileMeta enforces extension and size limits', () => {
  assert.deepEqual(validateUploadFileMeta('burger-patty.GLB', 1024 * 500, 'models'), {
    valid: true,
    ext: '.glb',
  });

  const badExt = validateUploadFileMeta('virus.exe', 1024, 'models');
  assert.equal(badExt.valid, false);

  const tooBig = validateUploadFileMeta('huge.glb', MAX_MODEL_UPLOAD_BYTES + 1, 'models');
  assert.equal(tooBig.valid, false);

  const okThumb = validateUploadFileMeta('thumb.webp', 50_000, 'thumbnails');
  assert.deepEqual(okThumb, { valid: true, ext: '.webp' });
});

test('stripBase64DataUrlPrefix removes data URL header only when present', () => {
  assert.equal(stripBase64DataUrlPrefix('data:model/gltf-binary;base64,Z2xURg=='), 'Z2xURg==');
  assert.equal(stripBase64DataUrlPrefix('Z2xURg=='), 'Z2xURg==');
});

test('validateModelBinaryContent checks glTF binary header and gltf JSON', () => {
  const validGlb = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0, 12, 0, 0, 0]);
  assert.deepEqual(validateModelBinaryContent('.glb', validGlb), { valid: true });

  const invalidGlb = new Uint8Array([0x00, 0x01, 0x02, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(validateModelBinaryContent('.glb', invalidGlb).valid, false);

  const validGltf = new TextEncoder().encode('{"asset":{"version":"2.0"}}');
  assert.deepEqual(validateModelBinaryContent('.gltf', validGltf), { valid: true });

  const invalidGltf = new TextEncoder().encode('{not-json');
  assert.equal(validateModelBinaryContent('.gltf', invalidGltf).valid, false);
});

test('generateUniqueAssetSlug handles Arabic names and existing seeded slug collisions', () => {
  const existing = ['brioche-bun', 'wagyu-patty', 'wagyu-patty-2'];
  assert.equal(generateUniqueAssetSlug('', 'Wagyu Patty', existing, 12345), 'wagyu-patty-3');
  assert.equal(generateUniqueAssetSlug('', 'برجر لحم', existing, 99999), 'asset-99999');
  assert.equal(generateUniqueAssetSlug('custom-model-1', 'Anything', existing, 12345), 'custom-model-1');
});
