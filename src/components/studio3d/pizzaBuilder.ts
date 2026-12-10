import * as THREE from 'three';
import type { PizzaConfig, PizzaQuarterKey, PizzaToppingSpec } from '../../lib/pricing';
import {
  getCheeseTextures,
  getPepperoniTextures,
  getPizzaCrustTextures,
  getPizzaSauceTextures,
} from './foodTextures';
import { loadNormalizedGlb } from './glbPipeline';
import type { StudioIngredientMeta } from './types';
import type { LayerAnimationItem } from './burgerBuilder';

function createCrustLatheGeometry(radius: number, style: 'thin' | 'standard' | 'neapolitan' | 'deep' | 'stuffed'): THREE.LatheGeometry {
  const rimWidth = style === 'thin' ? 0.08 : style === 'stuffed' ? 0.19 : style === 'deep' ? 0.16 : 0.145;
  const rimHeight = style === 'thin' ? 0.055 : style === 'stuffed' ? 0.185 : style === 'deep' ? 0.21 : style === 'neapolitan' ? 0.155 : 0.125;
  const centerHeight = style === 'thin' ? 0.032 : style === 'deep' ? 0.08 : 0.052;
  const innerR = radius - rimWidth;

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.96, 0),
    new THREE.Vector2(radius, 0.025),
    new THREE.Vector2(radius * 0.99, rimHeight * 0.68),
    new THREE.Vector2(radius - rimWidth * 0.42, rimHeight),
    new THREE.Vector2(innerR + rimWidth * 0.15, rimHeight * 0.85),
    new THREE.Vector2(innerR, centerHeight),
    new THREE.Vector2(0.001, centerHeight),
  ];

  // Profile already runs bottom-outer-top-inner-center so LatheGeometry outward normals point out/up
  const geo = new THREE.LatheGeometry(pts, 56);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const a = Math.atan2(z, x);
    if (r > radius * 0.65 && y > 0.015) {
      const bubble = Math.sin(a * 11) * 0.014 + Math.cos(a * 17) * 0.009;
      pos.setY(i, y + bubble);
      const radialWobble = 1 + Math.sin(a * 9) * 0.012;
      pos.setX(i, x * radialWobble);
      pos.setZ(i, z * radialWobble);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createCuppedPepperoniGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.004),
    new THREE.Vector2(0.09, 0.002),
    new THREE.Vector2(0.145, 0.018),
    new THREE.Vector2(0.155, 0.034),
    new THREE.Vector2(0.142, 0.036),
    new THREE.Vector2(0.09, 0.018),
    new THREE.Vector2(0.001, 0.016),
  ];
  return new THREE.LatheGeometry(pts, 22);
}

export interface BuildPizzaResult {
  layerItems: LayerAnimationItem[];
  pendingAssets: Promise<void>[];
}

export function buildPizzaStack(options: {
  root: THREE.Group;
  config: PizzaConfig;
  ingredientBySlug: Map<string, StudioIngredientMeta>;
  currentExplode: number;
  isSoftwareGl: boolean;
  onAsyncAssetLoaded: () => void;
}): BuildPizzaResult {
  const { root, config, ingredientBySlug, currentExplode, isSoftwareGl, onAsyncAssetLoaded } = options;

  const radiusBySize = {
    small: 1.24,
    medium: 1.42,
    large: 1.58,
    xlarge: 1.72,
    family: 1.86,
  } as const;
  const radius = radiusBySize[config.size] ?? 1.42;

  const crustStyle =
    config.crustSlug === 'thin-crispy'
      ? 'thin'
      : config.crustSlug === 'stuffed-crust' || config.crustFinishSlug === 'finish-cheese-stuffed'
        ? 'stuffed'
        : config.crustSlug === 'deep-dish-crust' || config.crustSlug === 'pan-crust'
          ? 'deep'
          : config.crustSlug === 'neapolitan-crust' || config.crustSlug === 'sourdough-crust'
            ? 'neapolitan'
            : 'standard';

  const crustMeta = ingredientBySlug.get(config.crustSlug);
  const sauceMeta = ingredientBySlug.get(config.sauceSlug);
  const cheeseMeta = ingredientBySlug.get(config.cheeseSlug);

  const layerItems: LayerAnimationItem[] = [];
  const pendingAssets: Promise<void>[] = [];
  const pushLayer = (group: THREE.Group, baseY: number, explodedY: number) => {
    group.position.y = THREE.MathUtils.lerp(baseY, explodedY, currentExplode);
    root.add(group);
    layerItems.push({ group, layerKey: `pizza-layer-${layerItems.length}`, baseY, explodedY, dropOffset: 0 });
  };

  // 1. Crust Base + Cornicione + Crust Finish
  {
    const g = new THREE.Group();
    const crustTex = getPizzaCrustTextures(config.crustSlug, crustMeta?.colorHex || '#D89B56');
    const isGarlicButter = config.crustFinishSlug === 'finish-garlic-butter';
    const doughMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: crustTex.map,
      bumpMap: crustTex.bumpMap,
      bumpScale: 0.024,
      roughnessMap: crustTex.roughnessMap,
      roughness: isGarlicButter ? 0.34 : 0.72,
    });
    const crustMesh = new THREE.Mesh(createCrustLatheGeometry(radius, crustStyle), doughMat);
    crustMesh.castShadow = true;
    crustMesh.receiveShadow = true;
    g.add(crustMesh);

    // Crust finish visual accent (sesame, parmesan, herb, garlic butter sheen)
    if (config.crustFinishSlug && config.crustFinishSlug !== 'finish-classic') {
      const rimR = radius - 0.08;
      const rimTopY = crustStyle === 'stuffed' ? 0.182 : crustStyle === 'thin' ? 0.052 : 0.128;
      if (config.crustFinishSlug === 'finish-sesame') {
        const seeds = new THREE.InstancedMesh(
          new THREE.CapsuleGeometry(0.013, 0.028, 4, 5),
          new THREE.MeshStandardMaterial({ color: '#FFF1D4', roughness: 0.5 }),
          48,
        );
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 48; i++) {
          const a = (i / 48) * Math.PI * 2 + (i % 3) * 0.04;
          const r = rimR + ((i % 3) - 1) * 0.025;
          dummy.position.set(Math.cos(a) * r, rimTopY + 0.008, Math.sin(a) * r);
          dummy.rotation.set(Math.PI / 2, a, i * 0.7);
          dummy.updateMatrix();
          seeds.setMatrixAt(i, dummy.matrix);
        }
        seeds.instanceMatrix.needsUpdate = true;
        g.add(seeds);
      } else if (config.crustFinishSlug === 'finish-parmesan' || config.crustFinishSlug === 'finish-herb' || isGarlicButter) {
        const color =
          config.crustFinishSlug === 'finish-parmesan'
            ? '#F3DB92'
            : '#4D7D3A';
        const flakes = new THREE.InstancedMesh(
          new THREE.BoxGeometry(0.032, 0.008, 0.022),
          new THREE.MeshStandardMaterial({ color, roughness: 0.55 }),
          44,
        );
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 44; i++) {
          const a = (i / 44) * Math.PI * 2;
          const r = rimR + ((i % 3) - 1) * 0.028;
          dummy.position.set(Math.cos(a) * r, rimTopY + 0.008, Math.sin(a) * r);
          dummy.rotation.set(0.1, a + i, 0.1);
          dummy.updateMatrix();
          flakes.setMatrixAt(i, dummy.matrix);
        }
        flakes.instanceMatrix.needsUpdate = true;
        g.add(flakes);
      }
    }

    pushLayer(g, 0.008, 0.008);
  }

  const deckY = crustStyle === 'thin' ? 0.034 : crustStyle === 'deep' ? 0.082 : 0.054;
  const innerRadius = radius - (crustStyle === 'thin' ? 0.11 : 0.19);

  // 2. Sauce Layer (crimson San Marzano ring peeks cleanly around melted cheese)
  {
    const g = new THREE.Group();
    const sTex = getPizzaSauceTextures(config.sauceSlug, sauceMeta?.colorHex || '#C92B1E');
    const sLevel = config.sauceLevel ?? 'regular';
    const sauceRadius = innerRadius * (sLevel === 'light' ? 0.94 : sLevel === 'extra' ? 1.01 : 0.985);
    const thickness = sLevel === 'extra' ? 0.028 : sLevel === 'light' ? 0.016 : 0.022;
    const sauceGeo = new THREE.CylinderGeometry(sauceRadius, sauceRadius, thickness, 48);
    const sauceMesh = new THREE.Mesh(
      sauceGeo,
      isSoftwareGl
        ? new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: sTex.map, bumpMap: sTex.bumpMap, bumpScale: 0.016, roughness: 0.22 })
        : new THREE.MeshPhysicalMaterial({
            color: '#FFFFFF',
            map: sTex.map,
            bumpMap: sTex.bumpMap,
            bumpScale: 0.016,
            roughnessMap: sTex.roughnessMap,
            roughness: 0.18,
            clearcoat: 0.5,
            clearcoatRoughness: 0.16,
          }),
    );
    sauceMesh.position.y = thickness / 2;
    sauceMesh.receiveShadow = true;
    g.add(sauceMesh);
    pushLayer(g, deckY, 0.24);
  }

  // 3. Cheese Layer (organic melted mozzarella coverage + caramelized oven blisters)
  const cheeseThickness = config.cheeseLevel === 'double' ? 0.056 : config.cheeseLevel === 'extra' || config.extraCheese ? 0.044 : 0.032;
  {
    const g = new THREE.Group();
    const cTex = getCheeseTextures(config.cheeseSlug, cheeseMeta?.colorHex || '#F5D68E');
    const cMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: cTex.map, bumpMap: cTex.bumpMap, bumpScale: 0.018, roughness: 0.3 })
      : new THREE.MeshPhysicalMaterial({
          color: '#FFFFFF',
          map: cTex.map,
          bumpMap: cTex.bumpMap,
          bumpScale: 0.018,
          roughnessMap: cTex.roughnessMap,
          roughness: 0.28,
          clearcoat: 0.35,
          clearcoatRoughness: 0.22,
        });

    const coverageFactor = config.cheeseLevel === 'double' ? 0.93 : config.cheeseLevel === 'extra' || config.extraCheese ? 0.9 : 0.87;
    const cheeseGeo = new THREE.CylinderGeometry(innerRadius * coverageFactor, innerRadius * (coverageFactor + 0.015), cheeseThickness, 48, 2);
    // Scallop outer cheese edge organically so red San Marzano sauce rim shows around edge
    const cPos = cheeseGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const x = cPos.getX(i);
      const z = cPos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > innerRadius * 0.65) {
        const a = Math.atan2(z, x);
        const w = 1 + Math.sin(a * 9) * 0.042 + Math.cos(a * 14) * 0.025;
        cPos.setX(i, x * w);
        cPos.setZ(i, z * w);
      }
    }
    cPos.needsUpdate = true;
    cheeseGeo.computeVertexNormals();
    const cheeseDisc = new THREE.Mesh(cheeseGeo, cMat);
    cheeseDisc.position.y = cheeseThickness / 2;
    cheeseDisc.receiveShadow = true;
    g.add(cheeseDisc);

    // Melted golden-browned mozzarella blisters across surface
    const bubbleCount = config.cheeseLevel === 'double' ? 22 : config.extraCheese ? 16 : 12;
    const bubbleMat = new THREE.MeshStandardMaterial({ color: '#D88B2A', roughness: 0.32 });
    for (let i = 0; i < bubbleCount; i++) {
      const a = i * 2.39996;
      const r = (0.16 + ((i % 6) / 6) * 0.68) * (innerRadius - 0.16);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), i % 3 === 0 ? bubbleMat : cMat);
      puff.scale.set(1.4, 0.16, 1.15);
      puff.position.set(Math.cos(a) * r, cheeseThickness * 0.96, Math.sin(a) * r);
      g.add(puff);
    }

    pushLayer(g, deckY + 0.022, 0.48);
  }

  // 4. Toppings (Whole / Half & Half / Quarter) + Drizzle & Seasonings
  const toppingGroup = new THREE.Group();
  const pepGeo = createCuppedPepperoniGeometry();

  const spawnToppingMesh = (spec: PizzaToppingSpec, x: number, z: number, seed: number) => {
    const slug = spec.slug;
    const meta = ingredientBySlug.get(slug);
    const color = meta?.colorHex || '#B92922';

    const glbUrl = meta?.modelAsset?.glbUrl;
    if (glbUrl) {
      const slot = new THREE.Group();
      slot.position.set(x, 0, z);
      slot.rotation.y = seed;
      toppingGroup.add(slot);
      pendingAssets.push(
        loadNormalizedGlb(glbUrl, 0.14, meta?.modelAsset?.scaleFactor ?? 1)
          .then((m) => {
            slot.add(m);
            onAsyncAssetLoaded();
          })
          .catch(() => {}),
      );
      return;
    }

    if (slug === 'pepperoni' || slug === 'salami') {
      const pepTex = getPepperoniTextures(color);
      const disc = new THREE.Mesh(
        pepGeo,
        new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          map: pepTex.map,
          bumpMap: pepTex.bumpMap,
          bumpScale: 0.015,
          roughnessMap: pepTex.roughnessMap,
          roughness: 0.36,
        }),
      );
      disc.position.set(x, 0.004, z);
      disc.rotation.set(((seed % 3) - 1) * 0.05, seed, ((seed % 5) - 2) * 0.04);
      disc.castShadow = true;
      toppingGroup.add(disc);
    } else if (slug === 'olives' || slug === 'green-olives') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.026, 10, 18),
        new THREE.MeshStandardMaterial({ color, roughness: 0.28 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 0.025, z);
      toppingGroup.add(ring);
    } else if (slug === 'mushroom' || slug === 'portobello') {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.08, 0.032, 14),
        new THREE.MeshStandardMaterial({ color, roughness: 0.62 }),
      );
      cap.position.set(x, 0.018, z);
      cap.rotation.y = seed;
      const stem = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.026, 0.08),
        new THREE.MeshStandardMaterial({ color: '#D9CBB5', roughness: 0.7 }),
      );
      stem.position.set(x + Math.cos(seed) * 0.07, 0.014, z + Math.sin(seed) * 0.07);
      stem.rotation.y = seed;
      toppingGroup.add(cap, stem);
    } else if (slug.includes('pepper') && !slug.includes('pepperoni')) {
      const strip = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.024, 8, 14, Math.PI * 0.85),
        new THREE.MeshStandardMaterial({ color, roughness: 0.32 }),
      );
      strip.rotation.x = Math.PI / 2;
      strip.rotation.z = seed * 1.4;
      strip.position.set(x, 0.024, z);
      toppingGroup.add(strip);
    } else if (slug === 'cherry-tomatoes' || slug === 'sun-dried-tomatoes') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color, roughness: 0.24 }),
      );
      dome.position.set(x, 0.008, z);
      dome.rotation.z = ((seed % 3) - 1) * 0.15;
      toppingGroup.add(dome);
    } else if (slug.includes('onion')) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.018, 8, 18, Math.PI * 1.35),
        new THREE.MeshStandardMaterial({ color, roughness: 0.34 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = seed;
      ring.position.set(x, 0.02, z);
      toppingGroup.add(ring);
    } else if (slug === 'italian-sausage' || slug === 'ground-beef') {
      const nugget = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.072, 1),
        new THREE.MeshStandardMaterial({ color, roughness: 0.62 }),
      );
      nugget.scale.set(1.2, 0.65, 0.9);
      nugget.position.set(x, 0.032, z);
      nugget.rotation.set(seed, seed * 0.7, 0);
      nugget.castShadow = true;
      toppingGroup.add(nugget);
    } else if (slug === 'shrimp') {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.088, 0.032, 10, 14, Math.PI * 1.25),
        new THREE.MeshStandardMaterial({ color: '#EB8258', roughness: 0.28 }),
      );
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = seed;
      arc.position.set(x, 0.028, z);
      toppingGroup.add(arc);
    } else if (slug === 'burrata') {
      const burrata = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 18),
        new THREE.MeshStandardMaterial({ color: '#FCF9EE', roughness: 0.25 }),
      );
      burrata.scale.set(1.05, 0.68, 1.05);
      burrata.position.set(0, 0.11, 0);
      burrata.castShadow = true;
      toppingGroup.add(burrata);
    } else if (slug === 'pineapple' || slug === 'sweet-corn' || slug.includes('chicken') || slug.includes('bacon')) {
      const chunk = new THREE.Mesh(
        new THREE.BoxGeometry(slug === 'sweet-corn' ? 0.048 : 0.13, 0.034, slug === 'sweet-corn' ? 0.048 : 0.095),
        new THREE.MeshStandardMaterial({ color, roughness: 0.45 }),
      );
      chunk.position.set(x, 0.02, z);
      chunk.rotation.y = seed;
      chunk.castShadow = true;
      toppingGroup.add(chunk);
    } else if (meta?.layerType === 'drizzle') {
      // Spiral glaze drizzle handled once per drizzle slug below
    } else {
      // Fresh curved basil / arugula / spinach / oregano leaves
      const leafColor = slug.includes('basil') ? '#2D6D22' : color;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 12, 8),
        new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.42 }),
      );
      leaf.scale.set(1.5, 0.14, 0.72);
      leaf.position.set(x, 0.026, z);
      leaf.rotation.set(0.1, seed, 0.14);
      leaf.castShadow = true;
      toppingGroup.add(leaf);
    }
  };

  const placeToppingsInSector = (list: PizzaToppingSpec[], minAngle: number, maxAngle: number, seedBase: number) => {
    const span = maxAngle - minAngle;
    const isFull = Math.abs(span - Math.PI * 2) < 0.01;
    list.forEach((t, tIdx) => {
      const meta = ingredientBySlug.get(t.slug);
      if (meta?.layerType === 'drizzle') {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 36; k++) {
          const frac = k / 36;
          const a = minAngle + frac * span * (isFull ? 2.6 : 1);
          const r = (0.18 + frac * 0.72) * (innerRadius - 0.12);
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0.036, Math.sin(a) * r));
        }
        const drizzle = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 42, 0.018, 6, false),
          new THREE.MeshStandardMaterial({ color: meta.colorHex || '#E09222', roughness: 0.16 }),
        );
        toppingGroup.add(drizzle);
        return;
      }
      if (t.slug === 'burrata') {
        spawnToppingMesh(t, 0, 0, tIdx);
        return;
      }
      const baseCount = isFull ? 11 : span < Math.PI ? 5 : 7;
      const count = t.intensity === 'extra' ? Math.round(baseCount * 1.55) : baseCount;
      for (let i = 0; i < count; i++) {
        const idx = seedBase + tIdx * 23 + i;
        const golden = ((idx * 0.6180339887) % 1);
        const angle = minAngle + (0.08 + golden * 0.84) * span;
        const r = (0.2 + ((i + 0.35) / count) * 0.72) * (innerRadius - 0.18);
        spawnToppingMesh(t, Math.cos(angle) * r, Math.sin(angle) * r, idx * 1.3);
      }
    });
  };

  const mode = config.distributionMode ?? (config.halfAndHalf ? 'half' : 'whole');
  if (mode === 'quarter') {
    const lineMat = new THREE.MeshBasicMaterial({ color: '#FFF3DF', transparent: true, opacity: 0.25 });
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, innerRadius * 1.9), lineMat);
    const l2 = new THREE.Mesh(new THREE.BoxGeometry(innerRadius * 1.9, 0.008, 0.012), lineMat);
    l1.position.y = l2.position.y = 0.012;
    toppingGroup.add(l1, l2);

    const qs = config.quarters ?? { q1: [], q2: [], q3: [], q4: [] };
    placeToppingsInSector(qs.q1 ?? [], -Math.PI, -Math.PI / 2, 100);
    placeToppingsInSector(qs.q2 ?? [], -Math.PI / 2, 0, 200);
    placeToppingsInSector(qs.q3 ?? [], Math.PI / 2, Math.PI, 300);
    placeToppingsInSector(qs.q4 ?? [], 0, Math.PI / 2, 400);
  } else if (mode === 'half') {
    const lineMat = new THREE.MeshBasicMaterial({ color: '#FFF3DF', transparent: true, opacity: 0.28 });
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, innerRadius * 1.9), lineMat);
    div.position.y = 0.012;
    toppingGroup.add(div);
    placeToppingsInSector(config.leftToppings, Math.PI / 2, (3 * Math.PI) / 2, 100);
    placeToppingsInSector(config.rightToppings, -Math.PI / 2, Math.PI / 2, 300);
  } else {
    placeToppingsInSector(config.leftToppings, 0, Math.PI * 2, 100);
  }

  // Final Seasonings scatter (InstancedMesh)
  for (const sSlug of config.seasonings ?? []) {
    const sMeta = ingredientBySlug.get(sSlug);
    const inst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.028, 0.01, 0.02),
      new THREE.MeshStandardMaterial({ color: sMeta?.colorHex || '#5B7444', roughness: 0.65 }),
      70,
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 70; i++) {
      const a = i * 2.39996 + sSlug.length;
      const r = Math.sqrt((i + 0.5) / 70) * (innerRadius - 0.1);
      dummy.position.set(Math.cos(a) * r, 0.044, Math.sin(a) * r);
      dummy.rotation.set(0.1, i * 0.8, 0.1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    toppingGroup.add(inst);
  }

  const baseTopY = deckY + 0.022 + cheeseThickness + 0.012;
  pushLayer(toppingGroup, baseTopY, 0.78);

  return { layerItems, pendingAssets };
}
