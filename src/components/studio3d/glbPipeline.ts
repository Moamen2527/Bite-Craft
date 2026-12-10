import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const glbTemplateCache = new Map<string, Promise<THREE.Group>>();
let sharedLoader: GLTFLoader | null = null;
let sharedKtx2: KTX2Loader | null = null;

export function configureGlbDecoders(renderer?: THREE.WebGLRenderer) {
  const loader = getLoader();
  if (renderer && !sharedKtx2) {
    try {
      const ktx2 = new KTX2Loader();
      ktx2.setTranscoderPath('/three-decoders/basis/');
      ktx2.detectSupport(renderer);
      loader.setKTX2Loader(ktx2);
      sharedKtx2 = ktx2;
    } catch {
      // KTX2 optional when WebGL context doesn't support compressed formats
    }
  }
}

function getLoader(): GLTFLoader {
  if (sharedLoader) return sharedLoader;
  const loader = new GLTFLoader();

  const draco = new DRACOLoader();
  draco.setDecoderPath('/three-decoders/draco/');
  draco.preload();
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);

  sharedLoader = loader;
  return loader;
}

export function loadNormalizedGlb(url: string, targetRadius = 0.95, scaleFactor = 1.0): Promise<THREE.Group> {
  const effectiveScale = scaleFactor > 10 ? scaleFactor / 100 : scaleFactor || 1.0;
  const cacheKey = `${url}::${targetRadius.toFixed(2)}::${effectiveScale.toFixed(2)}`;
  let pending = glbTemplateCache.get(cacheKey);
  if (!pending) {
    pending = new Promise<THREE.Group>((resolve, reject) => {
      getLoader().load(
        url,
        (gltf) => {
          const root = gltf.scene || new THREE.Group();
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxHorizontal = Math.max(size.x, size.z, 0.001);
          const normScale = ((targetRadius * 2) / maxHorizontal) * effectiveScale;
          root.scale.setScalar(normScale);

          // Recompute centered bounding box after scaling, seat minY on 0
          root.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(root);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);
          root.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

          root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const mat of mats) {
                if (mat && (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                  (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.05;
                }
              }
            }
          });

          const wrapper = new THREE.Group();
          wrapper.add(root);
          resolve(wrapper);
        },
        undefined,
        (err) => {
          glbTemplateCache.delete(cacheKey);
          reject(err);
        },
      );
    });
    glbTemplateCache.set(cacheKey, pending);
  }
  return pending.then((tpl) => tpl.clone(true));
}

function toExportableTexture(
  tex: THREE.Texture | null | undefined,
  cache: Map<THREE.Texture, THREE.Texture | null>,
): THREE.Texture | null {
  if (!tex) return null;
  if (cache.has(tex)) return cache.get(tex) ?? null;

  const img = tex.image as unknown;
  if (
    img instanceof HTMLCanvasElement ||
    img instanceof HTMLImageElement ||
    (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap)
  ) {
    cache.set(tex, tex);
    return tex;
  }

  if (
    img &&
    typeof img === 'object' &&
    'data' in img &&
    'width' in img &&
    'height' in img
  ) {
    const raw = img as { data: ArrayLike<number>; width: number; height: number };
    if (raw.width > 0 && raw.height > 0 && raw.data && typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = raw.width;
      canvas.height = raw.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const clamped = new Uint8ClampedArray(raw.width * raw.height * 4);
        if (raw.data.length === clamped.length) {
          for (let i = 0; i < clamped.length; i++) clamped[i] = raw.data[i];
        } else {
          // Handle 3-channel RGB data if ever passed
          for (let p = 0, s = 0; p < clamped.length && s + 2 < raw.data.length; p += 4, s += 3) {
            clamped[p] = raw.data[s];
            clamped[p + 1] = raw.data[s + 1];
            clamped[p + 2] = raw.data[s + 2];
            clamped[p + 3] = 255;
          }
        }
        ctx.putImageData(new ImageData(clamped, raw.width, raw.height), 0, 0);
        const converted = new THREE.CanvasTexture(canvas);
        converted.colorSpace = tex.colorSpace;
        converted.wrapS = tex.wrapS;
        converted.wrapT = tex.wrapT;
        converted.repeat.copy(tex.repeat);
        converted.offset.copy(tex.offset);
        converted.needsUpdate = true;
        cache.set(tex, converted);
        return converted;
      }
    }
  }

  cache.set(tex, null);
  return null;
}

function sanitizeExportMaterial(
  mat: THREE.Material,
  texCache: Map<THREE.Texture, THREE.Texture | null>,
): THREE.Material {
  const cloned = mat.clone();
  const std = cloned as THREE.MeshPhysicalMaterial;
  if ('map' in std && std.map) std.map = toExportableTexture(std.map, texCache);
  if ('normalMap' in std && std.normalMap) std.normalMap = toExportableTexture(std.normalMap, texCache);
  if ('roughnessMap' in std && std.roughnessMap) std.roughnessMap = toExportableTexture(std.roughnessMap, texCache);
  if ('metalnessMap' in std && std.metalnessMap) std.metalnessMap = toExportableTexture(std.metalnessMap, texCache);
  if ('aoMap' in std && std.aoMap) std.aoMap = toExportableTexture(std.aoMap, texCache);
  if ('emissiveMap' in std && std.emissiveMap) std.emissiveMap = toExportableTexture(std.emissiveMap, texCache);
  if ('bumpMap' in std && std.bumpMap) std.bumpMap = null;
  return cloned;
}

function buildExportableClone(object: THREE.Object3D): THREE.Group {
  const clone = object.clone(true);
  const root = new THREE.Group();
  root.add(clone);

  const texCache = new Map<THREE.Texture, THREE.Texture | null>();
  const replacements: { parent: THREE.Object3D; oldObj: THREE.InstancedMesh; group: THREE.Group }[] = [];

  clone.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh && obj.parent) {
      const inst = obj as THREE.InstancedMesh;
      const safeMat = Array.isArray(inst.material)
        ? inst.material.map((m) => sanitizeExportMaterial(m, texCache))
        : sanitizeExportMaterial(inst.material, texCache);
      const group = new THREE.Group();
      group.position.copy(inst.position);
      group.rotation.copy(inst.rotation);
      group.scale.copy(inst.scale);
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < inst.count; i++) {
        inst.getMatrixAt(i, m4);
        const m = new THREE.Mesh(inst.geometry, safeMat);
        m.applyMatrix4(m4);
        group.add(m);
      }
      replacements.push({ parent: obj.parent, oldObj: inst, group });
    } else if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => sanitizeExportMaterial(m, texCache));
      } else if (mesh.material) {
        mesh.material = sanitizeExportMaterial(mesh.material, texCache);
      }
    }
  });
  for (const r of replacements) {
    r.parent.remove(r.oldObj);
    r.parent.add(r.group);
  }
  return root;
}

export function exportObjectToGlbBlob(object: THREE.Object3D): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    const exporter = new GLTFExporter();
    const exportRoot = buildExportableClone(object);
    exporter.parse(
      exportRoot,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }));
        } else {
          const json = JSON.stringify(result);
          resolve(new Blob([json], { type: 'model/gltf+json' }));
        }
      },
      (err) => {
        reject(err instanceof Error ? err : new Error('Failed to export 3D model to GLB'));
      },
      { binary: true, onlyVisible: true },
    );
  });
}

export function disposeObjectSubtree(root: THREE.Object3D, keepTextures?: Set<THREE.Texture>) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        const maps = [std.map, std.bumpMap, std.roughnessMap, std.normalMap];
        for (const m of maps) {
          if (m && (!keepTextures || !keepTextures.has(m))) {
            m.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
