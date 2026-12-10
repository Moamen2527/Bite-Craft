import * as THREE from 'three';
import type { BurgerConfig } from '../../lib/pricing';
import {
  getBaconTextures,
  getBunTextures,
  getCheeseTextures,
  getLettuceTextures,
  getOnionTextures,
  getPattyTextures,
  getPickleTextures,
  getSauceTextures,
  getToastedCrumbTextures,
  getTomatoTextures,
  type PbrTextureSet,
} from './foodTextures';
import { loadNormalizedGlb } from './glbPipeline';
import type { StudioIngredientMeta } from './types';

export interface LayerAnimationItem {
  group: THREE.Object3D;
  layerKey: string;
  baseY: number;
  explodedY: number;
  dropOffset: number;
}

function seededValue(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function createFoodPbrMaterial(
  options: {
    color?: string;
    textures?: PbrTextureSet;
    normalScale?: number;
    roughness: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    sheen?: number;
    sheenColor?: string;
    side?: THREE.Side;
  },
  isSoftwareGl: boolean,
): THREE.Material {
  const {
    color = '#FFFFFF',
    textures,
    normalScale = 1.0,
    roughness,
    metalness = 0.02,
    clearcoat = 0,
    clearcoatRoughness = 0.2,
    sheen = 0,
    sheenColor = '#FFF3DF',
    side = THREE.FrontSide,
  } = options;

  if (isSoftwareGl || clearcoat === 0) {
    const params: THREE.MeshStandardMaterialParameters = {
      color,
      roughness,
      metalness,
      side,
    };
    if (textures?.map) params.map = textures.map;
    if (textures?.normalMap) {
      params.normalMap = textures.normalMap;
      params.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
    if (textures?.roughnessMap) params.roughnessMap = textures.roughnessMap;
    return new THREE.MeshStandardMaterial(params);
  }

  const physParams: THREE.MeshPhysicalMaterialParameters = {
    color,
    roughness,
    metalness,
    clearcoat,
    clearcoatRoughness,
    sheen,
    sheenColor: new THREE.Color(sheenColor),
    sheenRoughness: 0.55,
    side,
  };
  if (textures?.map) physParams.map = textures.map;
  if (textures?.normalMap) {
    physParams.normalMap = textures.normalMap;
    physParams.normalScale = new THREE.Vector2(normalScale, normalScale);
  }
  if (textures?.roughnessMap) physParams.roughnessMap = textures.roughnessMap;
  return new THREE.MeshPhysicalMaterial(physParams);
}

function displaceGeometryOrganic(
  geo: THREE.BufferGeometry,
  radialAmp: number,
  yAmp: number,
  seedOffset: number,
) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    if (r > 0.001) {
      const wave =
        Math.sin(ang * 5 + seedOffset) * 0.48 +
        Math.cos(ang * 9 - seedOffset * 1.3) * 0.34 +
        Math.sin(ang * 14 + y * 7) * 0.18;
      const scale = 1 + (wave * radialAmp) / Math.max(0.4, r);
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
    const yWave = Math.sin(x * 4.6 + z * 3.9 + seedOffset) * Math.cos(z * 5.3 - seedOffset);
    pos.setY(i, y + yWave * yAmp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function createBunCrownLathe(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0.004)];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (t <= 0.18) {
      const local = t / 0.18;
      const r = THREE.MathUtils.lerp(radius * 0.94, radius * 1.025, local);
      const y = THREE.MathUtils.lerp(0.004, height * 0.25, local);
      pts.push(new THREE.Vector2(r, y));
    } else {
      const local = (t - 0.18) / 0.82;
      const angle = local * (Math.PI / 2);
      const r = Math.max(0.001, Math.cos(angle) * radius * 1.025);
      const y = height * 0.25 + Math.sin(angle) * (height * 0.75);
      pts.push(new THREE.Vector2(r, y));
    }
  }
  const geo = new THREE.LatheGeometry(pts, 64);
  displaceGeometryOrganic(geo, 0.009, 0.005, 1.7);
  return geo;
}

function createBottomBunLathe(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.87, 0),
    new THREE.Vector2(radius * 0.96, height * 0.35),
    new THREE.Vector2(radius * 0.99, height * 0.84),
    new THREE.Vector2(radius * 0.96, height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 52);
  displaceGeometryOrganic(geo, 0.01, 0.004, 0.5);
  return geo;
}

function createTeardropSesameGeometry(): THREE.LatheGeometry {
  // Natural teardrop sesame profile rotated flat onto bun surface
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0005, -0.02),
    new THREE.Vector2(0.007, -0.015),
    new THREE.Vector2(0.013, -0.004),
    new THREE.Vector2(0.012, 0.008),
    new THREE.Vector2(0.006, 0.018),
    new THREE.Vector2(0.0005, 0.023),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function createPattyLathe(radius: number, height: number, seedOffset: number, isCrispy: boolean): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.91, 0),
    new THREE.Vector2(radius * 1.01, height * 0.22),
    new THREE.Vector2(radius * 1.04, height * 0.52),
    new THREE.Vector2(radius * 1.0, height * 0.84),
    new THREE.Vector2(radius * 0.9, height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 56);
  displaceGeometryOrganic(geo, isCrispy ? 0.048 : 0.036, isCrispy ? 0.016 : 0.011, seedOffset);
  return geo;
}

/**
 * True solid 3D melted cheese drape with rounded corners hugging the patty perimeter
 * so golden cheddar lobes curl warmly down the front/side walls without pointed triangle overhangs.
 */
function createSolidMeltedCheeseDrape(
  halfWidth: number,
  pattyRadius: number,
  mat: THREE.Material,
  rotY: number,
): THREE.Mesh {
  const thickness = 0.028;
  const geo = new THREE.BoxGeometry(halfWidth * 2, thickness, halfWidth * 2, 28, 2, 28);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    // Keep melted square lobes extending slightly past patty shoulder with soft rounded corners
    const rRaw = Math.hypot(x, z);
    if (rRaw > halfWidth * 1.15) {
      const ratio = THREE.MathUtils.lerp(rRaw, pattyRadius * 1.07, 0.35) / rRaw;
      x *= ratio;
      z *= ratio;
    }

    const r = Math.hypot(x, z);
    const cornerPull = (Math.abs(x) * Math.abs(z)) / (halfWidth * halfWidth);
    const meltRipple = Math.sin(x * 6.0 + z * 4.8) * 0.004;

    if (r > pattyRadius * 0.85) {
      const span = Math.max(0.14, halfWidth * 1.38 - pattyRadius * 0.85);
      const clamped = Math.max(0, Math.min(1, (r - pattyRadius * 0.85) / span));
      const droop = Math.pow(clamped, 1.35) * (0.155 + cornerPull * 0.055);
      pos.setY(i, y + thickness * 0.5 + 0.012 - droop + meltRipple);
      // Drape cleanly OUTSIDE the patty edge (no inward tuck inside patty wall)
      const targetR = Math.min(r, pattyRadius * (1.035 - clamped * 0.015));
      const scale = r > 0.001 ? targetR / r : 1;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    } else {
      pos.setY(i, y + thickness * 0.5 + 0.012 + meltRipple);
      pos.setX(i, x);
      pos.setZ(i, z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createRuffledLettuceCluster(radius: number, mat: THREE.Material, seedOffset: number): THREE.Group {
  const g = new THREE.Group();
  const bladeCount = 8;
  for (let l = 0; l < bladeCount; l++) {
    // Organic sculpted fan-blade sector extending cleanly from near center outward
    const geo = new THREE.CircleGeometry(radius * (0.86 + (l % 2) * 0.06), 22, -Math.PI * 0.44, Math.PI * 0.88);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const a = Math.atan2(z, x);
      const t = Math.min(1, r / (radius * 0.86));
      const arch = Math.sin(t * Math.PI * 0.92) * 0.024;
      const edgeRuffle = Math.sin(a * 9 + l * 1.7 + seedOffset) * 0.03 * Math.pow(t, 1.45);
      const microFrill = Math.cos(a * 17 - l * 1.1) * 0.013 * Math.pow(t, 2.0);
      pos.setY(i, arch + edgeRuffle + microFrill + (l % 3) * 0.007);
      const rStretch = 1 + (Math.sin(a * 5 + l) * 0.07 + 0.03) * t;
      pos.setX(i, x * rStretch);
      pos.setZ(i, z * rStretch);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    const blade = new THREE.Mesh(geo, mat);
    const yaw = (l / bladeCount) * Math.PI * 2 + seedOffset * 0.5;
    blade.rotation.y = yaw;
    blade.position.set(Math.cos(yaw) * radius * 0.16, 0.005 + (l % 2) * 0.003, -Math.sin(yaw) * radius * 0.16);
    blade.castShadow = true;
    blade.receiveShadow = true;
    g.add(blade);
  }
  return g;
}

function createFlatOnionRingGeometry(outerR: number, innerR: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 36,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createMushroomSliceGeometry(scale = 1): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.14 * scale, 0.04 * scale);
  shape.quadraticCurveTo(-0.18 * scale, 0.16 * scale, 0, 0.18 * scale);
  shape.quadraticCurveTo(0.18 * scale, 0.16 * scale, 0.14 * scale, 0.04 * scale);
  shape.lineTo(0.05 * scale, 0.03 * scale);
  shape.lineTo(0.045 * scale, -0.09 * scale);
  shape.quadraticCurveTo(0, -0.11 * scale, -0.045 * scale, -0.09 * scale);
  shape.lineTo(-0.05 * scale, 0.03 * scale);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036 * scale,
    bevelEnabled: true,
    bevelThickness: 0.008 * scale,
    bevelSize: 0.008 * scale,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createWavyBaconStrip(length: number, width: number, mat: THREE.Material, seed: number): THREE.Mesh {
  const geo = new THREE.BoxGeometry(length, 0.022, width, 28, 1, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = pos.getY(i);
    const u = x / length;
    const v = z / width;
    // Crispy curled bacon wave + pinched waist + edge curl
    const longWave = Math.sin(u * Math.PI * 3.8 + seed) * 0.032;
    const edgeCurl = Math.pow(Math.abs(v) * 2, 1.5) * Math.cos(u * Math.PI * 5.2 + seed) * 0.012;
    pos.setY(i, y + longWave + edgeCurl);
    const scallopZ = z * (1 + Math.sin(u * Math.PI * 4.5 + seed) * 0.16);
    pos.setZ(i, scallopZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createDrippingSauceLayer(
  radius: number,
  mat: THREE.Material,
  seed: number,
): THREE.Group {
  const g = new THREE.Group();

  // Thick central sauce pool hugging top surface
  const poolGeo = new THREE.CylinderGeometry(radius * 0.88, radius * 0.91, 0.022, 40);
  displaceGeometryOrganic(poolGeo, 0.035, 0.005, seed);
  const pool = new THREE.Mesh(poolGeo, mat);
  pool.position.y = 0.014;
  pool.castShadow = true;
  pool.receiveShadow = true;
  g.add(pool);

  // Sculpted perimeter ribbon wave
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2 + seed;
    const r = radius * (0.78 + Math.sin(i * 1.4 + seed) * 0.12);
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0.022 + Math.cos(i * 1.8) * 0.004, Math.sin(a) * r));
  }
  const swirl = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 0.028, 10, true),
    mat,
  );
  swirl.castShadow = true;
  g.add(swirl);

  // 7 teardrop drips hanging visibly down the lip so sauce reads at side & 3/4 angles
  const dropGeo = new THREE.SphereGeometry(0.036, 12, 12);
  for (let d = 0; d < 7; d++) {
    const angle = (d / 7) * Math.PI * 2 + seed * 1.3 + (seededValue(`drip:${seed}:${d}`) - 0.5) * 0.35;
    const dropLen = 1.45 + seededValue(`len:${seed}:${d}`) * 1.25;
    const drop = new THREE.Mesh(dropGeo, mat);
    const rPos = radius * 0.91;
    drop.scale.set(0.85, dropLen, 0.72);
    drop.position.set(Math.cos(angle) * rPos, 0.01 - dropLen * 0.026, Math.sin(angle) * rPos);
    drop.rotation.y = -angle;
    drop.castShadow = true;
    g.add(drop);
  }

  return g;
}

export interface BuildBurgerResult {
  layerItems: LayerAnimationItem[];
  pendingAssets: Promise<void>[];
}

export function buildBurgerStack(options: {
  root: THREE.Group;
  config: BurgerConfig;
  ingredientBySlug: Map<string, StudioIngredientMeta>;
  currentExplode: number;
  isSoftwareGl: boolean;
  onAsyncAssetLoaded: () => void;
}): BuildBurgerResult {
  const { root, config, ingredientBySlug, currentExplode, isSoftwareGl, onAsyncAssetLoaded } = options;

  const sizeScaleMap = {
    regular: 1.0,
    large: 1.12,
    double: 1.04,
    triple: 1.06,
  } as const;
  const scaleXZ = sizeScaleMap[config.size] ?? 1.0;

  const layerItems: LayerAnimationItem[] = [];
  const pendingAssets: Promise<void>[] = [];
  let cursorY = 0.008;
  let explodeStep = 0;

  const pushLayer = (
    group: THREE.Group,
    layerKey: string,
    thickness: number,
    extraGap = 0.145,
    jitterScale = 1,
  ) => {
    const baseY = cursorY;
    const explodedY = cursorY + explodeStep * extraGap;
    if (jitterScale > 0) {
      const jx = (seededValue(`${layerKey}:x`) - 0.5) * 0.032 * jitterScale;
      const jz = (seededValue(`${layerKey}:z`) - 0.5) * 0.032 * jitterScale;
      const jRot = (seededValue(`${layerKey}:r`) - 0.5) * 0.35 * jitterScale;
      group.position.x = jx;
      group.position.z = jz;
      group.rotation.y = jRot;
    }
    group.position.y = THREE.MathUtils.lerp(baseY, explodedY, currentExplode);
    root.add(group);
    layerItems.push({ group, layerKey, baseY, explodedY, dropOffset: 0 });
    cursorY += thickness;
    explodeStep += 1;
  };

  const attachGlbIfConfigured = (slug: string, slotGroup: THREE.Group, radius: number, fallbackBuilder: () => void) => {
    const meta = ingredientBySlug.get(slug);
    const glbUrl = meta?.modelAsset?.glbUrl;
    if (!glbUrl) {
      fallbackBuilder();
      return;
    }
    const fallbackContainer = new THREE.Group();
    slotGroup.add(fallbackContainer);
    const savedAdd = slotGroup.add.bind(slotGroup);
    slotGroup.add = (...objs: THREE.Object3D[]) => fallbackContainer.add(...objs);
    fallbackBuilder();
    slotGroup.add = savedAdd;

    const p = loadNormalizedGlb(glbUrl, radius, meta?.modelAsset?.scaleFactor ?? 1)
      .then((model) => {
        slotGroup.remove(fallbackContainer);
        slotGroup.add(model);
        onAsyncAssetLoaded();
      })
      .catch(() => {
        // Keep high-res procedural PBR fallback if GLB fails to load
      });
    pendingAssets.push(p);
  };

  const bunMeta = ingredientBySlug.get(config.bunSlug);
  const bunColor = bunMeta?.colorHex || '#D88A38';
  const isCharcoal = config.bunSlug.includes('charcoal');
  const isPretzel = config.bunSlug.includes('pretzel');
  const bunTex = getBunTextures(config.bunSlug, bunColor);
  const crumbTex = getToastedCrumbTextures(isCharcoal);

  const bunMat = createFoodPbrMaterial(
    {
      textures: bunTex,
      normalScale: 0.85,
      roughness: isPretzel ? 0.36 : isCharcoal ? 0.68 : 0.44,
      clearcoat: isPretzel ? 0.52 : isCharcoal ? 0.08 : 0.34,
      clearcoatRoughness: 0.26,
      sheen: isCharcoal ? 0 : 0.12,
      sheenColor: '#FFD699',
    },
    isSoftwareGl,
  );

  const crumbMat = createFoodPbrMaterial(
    {
      textures: crumbTex,
      normalScale: 1.1,
      roughness: 0.86,
    },
    isSoftwareGl,
  );

  // 1. Bottom Bun (Heel)
  {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(createBottomBunLathe(0.95 * scaleXZ, 0.22), bunMat);
    outer.castShadow = true;
    outer.receiveShadow = true;
    const crumb = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * scaleXZ, 0.9 * scaleXZ, 0.02, 40), crumbMat);
    crumb.position.y = 0.224;
    crumb.receiveShadow = true;
    g.add(outer, crumb);
    pushLayer(g, `bottom-bun:${config.bunSlug}`, 0.23, 0.145, 0);
  }

  // 2. Base Dripping Sauce (first sauce)
  if (config.sauces.length > 0) {
    const sSlug = config.sauces[0];
    const sMeta = ingredientBySlug.get(sSlug);
    const sTex = getSauceTextures(sSlug, sMeta?.colorHex || '#F15A3B');
    const g = new THREE.Group();
    const sauceMat = createFoodPbrMaterial(
      {
        textures: sTex,
        normalScale: 0.65,
        roughness: 0.16,
        clearcoat: 0.86,
        clearcoatRoughness: 0.08,
      },
      isSoftwareGl,
    );
    g.add(createDrippingSauceLayer(0.92 * scaleXZ, sauceMat, 1.1));
    pushLayer(g, `sauce:0:${sSlug}`, 0.032, 0.12, 0.35);
  }

  // 3. Seared Patties + Solid Melted Cheeses
  config.patties.forEach((patty, idx) => {
    const pMeta = ingredientBySlug.get(patty.slug);
    const g = new THREE.Group();
    const isThick = patty.slug.includes('classic') || patty.slug.includes('dry-aged') || patty.slug.includes('wagyu');
    const isCrispy = patty.slug.includes('crispy') || patty.slug.includes('spicy-chicken');
    const height = isThick ? 0.28 : 0.245;

    attachGlbIfConfigured(patty.slug, g, 0.98 * scaleXZ, () => {
      const tex = getPattyTextures(patty.slug, pMeta?.colorHex || '#6E3820');
      const pattyGeo = createPattyLathe(0.98 * scaleXZ, height, idx * 3.1 + 1.2, isCrispy);
      const pattyMat = createFoodPbrMaterial(
        {
          color: '#FFF6EE',
          textures: tex,
          normalScale: isCrispy ? 1.45 : 1.25,
          roughness: isCrispy ? 0.65 : 0.42,
          clearcoat: isCrispy ? 0.12 : 0.34,
          clearcoatRoughness: 0.26,
        },
        isSoftwareGl,
      );
      const core = new THREE.Mesh(pattyGeo, pattyMat);
      core.castShadow = true;
      core.receiveShadow = true;
      g.add(core);
    });
    pushLayer(g, `patty:${idx}:${patty.slug}`, height - 0.012, 0.15, 0.6);

    const cheeseSlug = config.cheeses[idx];
    if (cheeseSlug) {
      const cMeta = ingredientBySlug.get(cheeseSlug);
      const cg = new THREE.Group();
      const cTex = getCheeseTextures(cheeseSlug, cMeta?.colorHex || '#FFC64A');
      const cMat = createFoodPbrMaterial(
        {
          textures: cTex,
          normalScale: 0.55,
          roughness: 0.18,
          clearcoat: 0.62,
          clearcoatRoughness: 0.16,
          sheen: 0.22,
          sheenColor: '#FFE29A',
        },
        isSoftwareGl,
      );
      cg.add(createSolidMeltedCheeseDrape(0.84 * scaleXZ, 0.98 * scaleXZ, cMat, Math.PI / 4 + 0.3 + idx * 0.55));
      pushLayer(cg, `cheese:${idx}:${cheeseSlug}`, 0.028, 0.13, 0.3);
    }
  });

  // Extra cheese slices beyond patty count
  for (let i = config.patties.length; i < config.cheeses.length; i++) {
    const cheeseSlug = config.cheeses[i];
    const cMeta = ingredientBySlug.get(cheeseSlug);
    const cg = new THREE.Group();
    const cTex = getCheeseTextures(cheeseSlug, cMeta?.colorHex || '#FFC64A');
    const cMat = createFoodPbrMaterial(
      {
        textures: cTex,
        normalScale: 0.55,
        roughness: 0.18,
        clearcoat: 0.6,
        clearcoatRoughness: 0.16,
      },
      isSoftwareGl,
    );
    cg.add(createSolidMeltedCheeseDrape(0.82 * scaleXZ, 0.98 * scaleXZ, cMat, i * 0.65));
    pushLayer(cg, `cheese:${i}:${cheeseSlug}`, 0.028, 0.12, 0.3);
  }

  // 4. Gourmet Extras (Crispy Bacon, Fried Egg, Onion Rings, Fried Mozz, Extra Patty)
  for (const extra of config.extras ?? []) {
    const eMeta = ingredientBySlug.get(extra.slug);
    for (let q = 0; q < extra.qty; q++) {
      const eg = new THREE.Group();
      if (extra.slug === 'beef-bacon' || extra.slug === 'crispy-beef') {
        const bTex = getBaconTextures();
        const bMat = createFoodPbrMaterial(
          {
            textures: bTex,
            normalScale: 1.2,
            roughness: 0.34,
            clearcoat: 0.42,
            clearcoatRoughness: 0.22,
          },
          isSoftwareGl,
        );
        for (let s = 0; s < 3; s++) {
          const strip = createWavyBaconStrip(1.66 * scaleXZ, 0.29 * scaleXZ, bMat, s * 1.4 + q);
          strip.position.set((s - 1) * 0.09 * scaleXZ, 0.022 + (s === 1 ? 0.012 : 0), (s - 1) * 0.3 * scaleXZ);
          strip.rotation.y = (s - 1) * 0.46 + q * 0.35;
          eg.add(strip);
        }
        pushLayer(eg, `extra:${extra.slug}:${q}`, 0.048, 0.135, 0.7);
      } else if (extra.slug === 'fried-egg') {
        const whiteGeo = new THREE.CylinderGeometry(0.84 * scaleXZ, 0.88 * scaleXZ, 0.032, 36);
        displaceGeometryOrganic(whiteGeo, 0.14, 0.008, q * 2.1 + 4);
        const whiteMat = createFoodPbrMaterial({ color: '#F9F5EA', roughness: 0.34, clearcoat: 0.35 }, isSoftwareGl);
        const whiteMesh = new THREE.Mesh(whiteGeo, whiteMat);
        whiteMesh.position.y = 0.016;
        whiteMesh.castShadow = true;

        const yolkGeo = new THREE.SphereGeometry(0.27 * scaleXZ, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
        const yolkMat = createFoodPbrMaterial(
          { color: '#F59F1A', roughness: 0.12, clearcoat: 0.85, clearcoatRoughness: 0.06 },
          isSoftwareGl,
        );
        const yolk = new THREE.Mesh(yolkGeo, yolkMat);
        yolk.scale.set(1, 0.46, 1);
        yolk.position.set(0.08 * scaleXZ, 0.028, -0.05 * scaleXZ);
        eg.add(whiteMesh, yolk);
        pushLayer(eg, `extra:${extra.slug}:${q}`, 0.085, 0.14, 0.6);
      } else if (extra.slug === 'onion-rings-topping') {
        const batterTex = getPattyTextures('crispy-chicken', eMeta?.colorHex || '#C78A3E');
        const batterMat = createFoodPbrMaterial(
          {
            color: '#FFEBD0',
            textures: batterTex,
            normalScale: 1.25,
            roughness: 0.72,
          },
          isSoftwareGl,
        );
        for (let k = 0; k < 2; k++) {
          const torus = new THREE.Mesh(new THREE.TorusGeometry(0.42 * scaleXZ, 0.088 * scaleXZ, 16, 32), batterMat);
          torus.rotation.x = Math.PI / 2;
          torus.position.set((k === 0 ? -0.32 : 0.32) * scaleXZ, 0.06, (k === 0 ? 0.15 : -0.15) * scaleXZ);
          torus.castShadow = true;
          eg.add(torus);
        }
        pushLayer(eg, `extra:${extra.slug}:${q}`, 0.105, 0.14, 0.7);
      } else if (extra.slug === 'fried-mozzarella') {
        const pattyGeo = new THREE.CylinderGeometry(0.84 * scaleXZ, 0.84 * scaleXZ, 0.13, 36);
        displaceGeometryOrganic(pattyGeo, 0.025, 0.008, 2.5);
        const mozzMat = createFoodPbrMaterial(
          {
            color: '#FFF0D0',
            textures: getPattyTextures('crispy-chicken', '#DDA54B'),
            normalScale: 1.15,
            roughness: 0.65,
          },
          isSoftwareGl,
        );
        const disc = new THREE.Mesh(pattyGeo, mozzMat);
        disc.position.y = 0.065;
        disc.castShadow = true;
        eg.add(disc);
        pushLayer(eg, `extra:${extra.slug}:${q}`, 0.125, 0.14, 0.6);
      } else if (extra.slug === 'extra-patty') {
        const pTex = getPattyTextures('beef-patty', '#592E1C');
        const pGeo = createPattyLathe(0.95 * scaleXZ, 0.19, q + 8.3, false);
        const mesh = new THREE.Mesh(
          pGeo,
          createFoodPbrMaterial(
            {
              color: '#FFF6EE',
              textures: pTex,
              normalScale: 1.25,
              roughness: 0.44,
              clearcoat: 0.3,
            },
            isSoftwareGl,
          ),
        );
        mesh.castShadow = true;
        eg.add(mesh);
        pushLayer(eg, `extra:${extra.slug}:${q}`, 0.185, 0.14, 0.6);
      } else {
        const cTex = getCheeseTextures('cheddar', eMeta?.colorHex || '#FFB938');
        const cMat = createFoodPbrMaterial({ textures: cTex, roughness: 0.2, clearcoat: 0.58 }, isSoftwareGl);
        eg.add(createSolidMeltedCheeseDrape(0.8 * scaleXZ, 0.88 * scaleXZ, cMat, q * 0.7));
        pushLayer(eg, `extra:${extra.slug}:${q}`, 0.04, 0.12, 0.6);
      }
    }
  }

  // 5. Crisp Vegetables (Lettuce, Heirloom Tomatoes, Flat-Walled Red Onion Rings, Crinkle Pickles, etc.)
  for (const topping of config.toppings) {
    const tMeta = ingredientBySlug.get(topping.slug);
    const tColor = tMeta?.colorHex || '#5EA24A';
    for (let q = 0; q < topping.qty; q++) {
      const tg = new THREE.Group();
      attachGlbIfConfigured(topping.slug, tg, 0.9 * scaleXZ, () => {
        if (topping.slug === 'lettuce' || topping.slug === 'romaine') {
          const lTex = getLettuceTextures(tColor);
          const lMat = createFoodPbrMaterial(
            {
              textures: lTex,
              normalScale: 1.15,
              roughness: 0.4,
              clearcoat: 0.28,
              clearcoatRoughness: 0.3,
              side: THREE.DoubleSide,
            },
            isSoftwareGl,
          );
          tg.add(createRuffledLettuceCluster(1.04 * scaleXZ, lMat, q * 1.4));
        } else if (topping.slug === 'tomato') {
          const tomTex = getTomatoTextures();
          const topFleshMat = createFoodPbrMaterial(
            {
              textures: tomTex,
              normalScale: 1.2,
              roughness: 0.16,
              clearcoat: 0.88,
              clearcoatRoughness: 0.07,
            },
            isSoftwareGl,
          );
          const skinRimMat = createFoodPbrMaterial(
            {
              color: '#9C170D',
              roughness: 0.24,
              clearcoat: 0.55,
              clearcoatRoughness: 0.18,
            },
            isSoftwareGl,
          );
          for (let s = 0; s < 2; s++) {
            const sliceGroup = new THREE.Group();
            const discGeo = new THREE.CylinderGeometry(0.52 * scaleXZ, 0.53 * scaleXZ, 0.072, 36);
            displaceGeometryOrganic(discGeo, 0.015, 0.004, s + q);
            const disc = new THREE.Mesh(discGeo, [skinRimMat, topFleshMat, topFleshMat]);
            disc.castShadow = true;
            disc.receiveShadow = true;
            sliceGroup.add(disc);
            sliceGroup.position.set(
              (s === 0 ? -0.37 : 0.37) * scaleXZ,
              0.036 + s * 0.008,
              (s === 0 ? 0.19 : -0.15) * scaleXZ,
            );
            sliceGroup.rotation.y = s * 1.2;
            sliceGroup.rotation.z = s === 0 ? 0.045 : -0.05;
            tg.add(sliceGroup);
          }
        } else if (topping.slug === 'red-onion' || topping.slug === 'white-onion') {
          const oTex = getOnionTextures(tColor);
          const onionMat = createFoodPbrMaterial(
            {
              textures: oTex,
              normalScale: 0.75,
              roughness: 0.24,
              clearcoat: 0.54,
              clearcoatRoughness: 0.18,
            },
            isSoftwareGl,
          );
          for (let r = 0; r < 3; r++) {
            const outerR = (0.4 - r * 0.055) * scaleXZ;
            const innerR = outerR - 0.055 * scaleXZ;
            const ring = new THREE.Mesh(createFlatOnionRingGeometry(outerR, innerR, 0.042), onionMat);
            ring.position.set((r - 1) * 0.27 * scaleXZ, 0.006 + r * 0.009, (r % 2 === 0 ? 0.18 : -0.18) * scaleXZ);
            ring.rotation.x = r === 1 ? 0.045 : -0.035;
            ring.rotation.z = (r - 1) * 0.04;
            ring.castShadow = true;
            ring.receiveShadow = true;
            tg.add(ring);
          }
        } else if (topping.slug === 'caramelized-onion' || topping.slug === 'crispy-onion') {
          const isCrispy = topping.slug === 'crispy-onion';
          const mat = createFoodPbrMaterial(
            {
              color: tColor,
              roughness: isCrispy ? 0.72 : 0.2,
              clearcoat: isCrispy ? 0 : 0.58,
            },
            isSoftwareGl,
          );
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + q;
            const pts = [
              new THREE.Vector3(Math.cos(a) * 0.2 * scaleXZ, 0.02, Math.sin(a) * 0.2 * scaleXZ),
              new THREE.Vector3(Math.cos(a + 0.5) * 0.58 * scaleXZ, 0.045, Math.sin(a + 0.5) * 0.58 * scaleXZ),
              new THREE.Vector3(Math.cos(a + 1.1) * 0.78 * scaleXZ, 0.025, Math.sin(a + 1.1) * 0.78 * scaleXZ),
            ];
            const strand = new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, isCrispy ? 0.018 : 0.026, 6, false),
              mat,
            );
            tg.add(strand);
          }
        } else if (topping.slug === 'pickles' || topping.slug === 'jalapenos') {
          const isJal = topping.slug === 'jalapenos';
          const pkTex = getPickleTextures(tColor);
          const pMat = createFoodPbrMaterial(
            {
              textures: isJal ? undefined : pkTex,
              color: isJal ? tColor : '#FFFFFF',
              normalScale: 1.05,
              roughness: 0.28,
              clearcoat: 0.45,
              clearcoatRoughness: 0.2,
            },
            isSoftwareGl,
          );
          const innerMat = new THREE.MeshStandardMaterial({ color: '#CBE29B', roughness: 0.3 });
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + q * 0.5;
            const px = Math.cos(a) * 0.43 * scaleXZ;
            const pz = Math.sin(a) * 0.43 * scaleXZ;
            if (isJal) {
              const ring = new THREE.Mesh(createFlatOnionRingGeometry(0.2 * scaleXZ, 0.11 * scaleXZ, 0.036), pMat);
              ring.position.set(px, 0.008, pz);
              const pith = new THREE.Mesh(new THREE.TorusGeometry(0.105 * scaleXZ, 0.014, 6, 16), innerMat);
              pith.rotation.x = Math.PI / 2;
              pith.position.set(px, 0.026, pz);
              ring.castShadow = true;
              tg.add(ring, pith);
            } else {
              const chipGeo = new THREE.CylinderGeometry(0.24 * scaleXZ, 0.245 * scaleXZ, 0.042, 28);
              displaceGeometryOrganic(chipGeo, 0.018, 0.005, k + q);
              const chip = new THREE.Mesh(chipGeo, pMat);
              chip.position.set(px, 0.022, pz);
              chip.rotation.y = k * 0.9;
              chip.castShadow = true;
              chip.receiveShadow = true;
              tg.add(chip);
            }
          }
        } else if (topping.slug.includes('mushroom')) {
          const mGeo = createMushroomSliceGeometry(scaleXZ * 1.15);
          const mMat = createFoodPbrMaterial({ color: tColor, roughness: 0.54 }, isSoftwareGl);
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + q * 0.4;
            const slice = new THREE.Mesh(mGeo, mMat);
            slice.position.set(Math.cos(a) * 0.45 * scaleXZ, 0.02 + (k % 2) * 0.015, Math.sin(a) * 0.45 * scaleXZ);
            slice.rotation.y = a + k * 0.7;
            slice.castShadow = true;
            tg.add(slice);
          }
        } else if (topping.slug === 'avocado') {
          const avoMat = createFoodPbrMaterial({ color: '#8BB34A', roughness: 0.34 }, isSoftwareGl);
          const rindMat = new THREE.MeshStandardMaterial({ color: '#3F5D22', roughness: 0.65 });
          for (let k = 0; k < 4; k++) {
            const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.55 * scaleXZ, 0.048, 0.22 * scaleXZ), avoMat);
            wedge.position.set((k - 1.5) * 0.28 * scaleXZ, 0.026, (k % 2 === 0 ? 0.14 : -0.14) * scaleXZ);
            wedge.rotation.y = 0.25 + k * 0.18;
            const rim = new THREE.Mesh(new THREE.BoxGeometry(0.56 * scaleXZ, 0.048, 0.03), rindMat);
            rim.position.copy(wedge.position);
            rim.position.z += 0.1 * scaleXZ;
            rim.rotation.copy(wedge.rotation);
            tg.add(wedge, rim);
          }
        } else {
          const mat = createFoodPbrMaterial({ color: tColor, roughness: 0.48 }, isSoftwareGl);
          const moundGeo = new THREE.CylinderGeometry(0.82 * scaleXZ, 0.88 * scaleXZ, 0.075, 28);
          displaceGeometryOrganic(moundGeo, 0.05, 0.02, q + 3.1);
          const mound = new THREE.Mesh(moundGeo, mat);
          mound.position.y = 0.038;
          tg.add(mound);
        }
      });

      const thickness =
        topping.slug === 'lettuce' || topping.slug === 'romaine'
          ? 0.058
          : topping.slug === 'tomato'
            ? 0.068
            : topping.slug === 'red-onion' || topping.slug === 'white-onion'
              ? 0.048
              : 0.044;
      pushLayer(tg, `topping:${topping.slug}:${q}`, thickness, 0.125, 0.7);
    }
  }

  // 6. Additional Sauces on top (with drips clinging to stack)
  for (let sIdx = 1; sIdx < config.sauces.length; sIdx++) {
    const sSlug = config.sauces[sIdx];
    const sMeta = ingredientBySlug.get(sSlug);
    const sTex = getSauceTextures(sSlug, sMeta?.colorHex || '#EADDC6');
    const sg = new THREE.Group();
    const sMat = createFoodPbrMaterial(
      {
        textures: sTex,
        normalScale: 0.65,
        roughness: 0.15,
        clearcoat: 0.86,
        clearcoatRoughness: 0.08,
      },
      isSoftwareGl,
    );
    sg.add(createDrippingSauceLayer(0.89 * scaleXZ, sMat, 2.7 + sIdx));
    pushLayer(sg, `sauce:${sIdx}:${sSlug}`, 0.032, 0.12, 0.35);
  }

  // 7. Top Crown Bun + Teardrop Sesame Seeds / Sea Salt
  {
    const g = new THREE.Group();
    const crownRadius = 0.96 * scaleXZ;
    const crownHeight = 0.5;
    attachGlbIfConfigured(config.bunSlug, g, crownRadius, () => {
      const dome = new THREE.Mesh(createBunCrownLathe(crownRadius, crownHeight), bunMat);
      dome.castShadow = true;
      dome.receiveShadow = true;

      const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * scaleXZ, 0.89 * scaleXZ, 0.016, 40), crumbMat);
      capBase.position.y = 0.002;
      g.add(dome, capBase);

      if (!config.bunSlug.includes('potato') && !config.bunSlug.includes('milk') && !config.bunSlug.includes('gluten-free')) {
        const seedCount = isPretzel ? 28 : 48;
        const seedGeo = isPretzel
          ? new THREE.BoxGeometry(0.025, 0.015, 0.025)
          : createTeardropSesameGeometry();
        const seedMat = new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          roughness: isPretzel ? 0.3 : 0.44,
        });
        const seeds = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
        const dummy = new THREE.Object3D();
        const tone = new THREE.Color();

        for (let i = 0; i < seedCount; i++) {
          const elev = 0.34 + ((i * 7 + 3) % 19) * 0.056;
          const theta = i * 2.39996;
          const rRing = Math.cos(elev) * crownRadius * 1.016;
          const ySurf = crownHeight * 0.25 + Math.sin(elev) * (crownHeight * 0.75);
          const x = Math.cos(theta) * rRing;
          const z = Math.sin(theta) * rRing;
          dummy.position.set(x, ySurf, z);
          const normal = new THREE.Vector3(Math.cos(theta) * Math.cos(elev), Math.sin(elev) * 1.25, Math.sin(theta) * Math.cos(elev)).normalize();
          dummy.lookAt(x + normal.x, ySurf + normal.y, z + normal.z);
          dummy.rotateX(Math.PI / 2);
          dummy.rotateZ(i * 0.92);
          const s = 0.82 + (i % 4) * 0.1;
          dummy.scale.set(s, s * 0.7, s);
          dummy.updateMatrix();
          seeds.setMatrixAt(i, dummy.matrix);

          if (isPretzel) {
            tone.set('#F9F7F1');
          } else if (isCharcoal) {
            tone.set(i % 3 === 0 ? '#E8D2A4' : '#F6E7C8');
          } else {
            tone.set(i % 4 === 0 ? '#E6BF7D' : i % 2 === 0 ? '#F9E7C4' : '#FCEFD8');
          }
          seeds.setColorAt(i, tone);
        }
        seeds.instanceMatrix.needsUpdate = true;
        if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
        g.add(seeds);
      }
    });
    pushLayer(g, `crown-bun:${config.bunSlug}`, crownHeight, 0.16, 0.15);
  }

  return { layerItems, pendingAssets };
}
