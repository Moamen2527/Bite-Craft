import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import type { BurgerConfig } from '../lib/pricing';
import { buildBurgerStack, type LayerAnimationItem } from './studio3d/burgerBuilder';
import {
  getContactShadowTexture,
  getSharedTexturesKeepSet,
  getWoodBoardTextures,
  loadPolyHavenDarkWoodTextures,
} from './studio3d/foodTextures';
import { configureGlbDecoders, disposeObjectSubtree, exportObjectToGlbBlob } from './studio3d/glbPipeline';
import type {
  CameraPreset,
  LightingPreset,
  StudioIngredientMeta,
  StudioViewerHandle,
} from './studio3d/types';

interface ThreeBurgerViewerProps {
  config: BurgerConfig;
  ingredientBySlug: Map<string, StudioIngredientMeta>;
  exploded: boolean;
  lightingPreset?: LightingPreset;
  onWebglError?: () => void;
}

const BURGER_CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [2.75, 1.95, 3.25], target: [0, 0.72, 0] },
  angle: { pos: [-2.6, 2.25, 2.95], target: [0, 0.72, 0] },
  top: { pos: [0.05, 4.15, 1.05], target: [0, 0.65, 0] },
  closeup: { pos: [1.85, 1.15, 2.05], target: [0, 0.65, 0] },
  side: { pos: [3.2, 0.85, 0.15], target: [0, 0.68, 0] },
};

export const ThreeBurgerViewer = forwardRef<StudioViewerHandle, ThreeBurgerViewerProps>(
  function ThreeBurgerViewer({ config, ingredientBySlug, exploded, lightingPreset = 'warmOven', onWebglError }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);
    const seenLayerKeysRef = useRef<Set<string>>(new Set());

    const sceneRefs = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      burgerRoot: THREE.Group;
      hemi: THREE.HemisphereLight;
      keyLight: THREE.DirectionalLight;
      rimLight: THREE.DirectionalLight;
      fillLight: THREE.PointLight;
      isSoftwareGl: boolean;
      requestRender: () => void;
      layerItems: LayerAnimationItem[];
      pendingAssets: Promise<void>[];
      targetExplode: number;
      currentExplode: number;
      cameraTargetGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
    } | null>(null);

    const onErrorRef = useRef(onWebglError);
    onErrorRef.current = onWebglError;

    useImperativeHandle(ref, () => ({
      resetCamera: () => {
        const refs = sceneRefs.current;
        if (!refs) return;
        const p = BURGER_CAMERA_PRESETS.hero;
        refs.cameraTargetGoal = {
          pos: new THREE.Vector3(...p.pos),
          target: new THREE.Vector3(...p.target),
        };
        refs.requestRender();
      },
      zoomIn: () => {
        const refs = sceneRefs.current;
        if (!refs) return;
        const offset = refs.camera.position.clone().sub(refs.controls.target);
        const len = offset.length();
        const nextLen = Math.max(refs.controls.minDistance, len * 0.82);
        offset.setLength(nextLen);
        refs.camera.position.copy(refs.controls.target).add(offset);
        refs.controls.update();
        refs.requestRender();
      },
      zoomOut: () => {
        const refs = sceneRefs.current;
        if (!refs) return;
        const offset = refs.camera.position.clone().sub(refs.controls.target);
        const len = offset.length();
        const nextLen = Math.min(refs.controls.maxDistance, len * 1.22);
        offset.setLength(nextLen);
        refs.camera.position.copy(refs.controls.target).add(offset);
        refs.controls.update();
        refs.requestRender();
      },
      setCameraPreset: (preset: CameraPreset) => {
        const refs = sceneRefs.current;
        if (!refs) return;
        const p = BURGER_CAMERA_PRESETS[preset] || BURGER_CAMERA_PRESETS.hero;
        refs.cameraTargetGoal = {
          pos: new THREE.Vector3(...p.pos),
          target: new THREE.Vector3(...p.target),
        };
        refs.requestRender();
      },
      captureSnapshotDataUrl: () => {
        const refs = sceneRefs.current;
        if (!refs) return null;
        refs.renderer.render(refs.scene, refs.camera);
        return refs.renderer.domElement.toDataURL('image/png');
      },
      exportGlbBlob: async () => {
        const refs = sceneRefs.current;
        if (!refs) throw new Error('3D scene unavailable');
        if (refs.pendingAssets.length > 0) {
          await Promise.allSettled(refs.pendingAssets);
        }
        return exportObjectToGlbBlob(refs.burgerRoot);
      },
    }));

    // Mount WebGLRenderer once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        const probeCanvas = document.createElement('canvas');
        const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        let isSoftwareGl = false;
        if (probeGl) {
          const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
          const rendererStr = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
          isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
        }

        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
        });
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(container.clientWidth || 640, container.clientHeight || 560, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.shadowMap.enabled = !isSoftwareGl;
        if (!isSoftwareGl) {
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }

        configureGlbDecoders(renderer);

        renderer.domElement.setAttribute('data-testid', 'burger-3d-canvas');
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        container.appendChild(renderer.domElement);

        const handleLost = (e: Event) => {
          e.preventDefault();
          setContextLost(true);
          onErrorRef.current?.();
        };
        renderer.domElement.addEventListener('webglcontextlost', handleLost);

        const scene = new THREE.Scene();

        const pmrem = new THREE.PMREMGenerator(renderer);
        let activeEnvTex: THREE.Texture | null = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = activeEnvTex;

        const camera = new THREE.PerspectiveCamera(
          34,
          (container.clientWidth || 640) / (container.clientHeight || 560),
          0.1,
          45,
        );
        camera.position.set(...BURGER_CAMERA_PRESETS.hero.pos);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(...BURGER_CAMERA_PRESETS.hero.target);
        controls.enableDamping = !isSoftwareGl;
        controls.dampingFactor = 0.08;
        controls.minDistance = 2.0;
        controls.maxDistance = 6.8;
        controls.maxPolarAngle = Math.PI * 0.49;
        controls.minPolarAngle = 0.18;
        controls.update();

        // Warm culinary lighting rig
        const hemi = new THREE.HemisphereLight('#FFF5E4', '#3D2719', 0.62);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight('#FFE4C2', 2.05);
        keyLight.position.set(3.8, 6.4, 3.2);
        if (!isSoftwareGl) {
          keyLight.castShadow = true;
          keyLight.shadow.mapSize.set(1024, 1024);
          keyLight.shadow.camera.near = 1;
          keyLight.shadow.camera.far = 16;
          keyLight.shadow.camera.left = -2.4;
          keyLight.shadow.camera.right = 2.4;
          keyLight.shadow.camera.top = 2.4;
          keyLight.shadow.camera.bottom = -2.4;
          keyLight.shadow.bias = -0.0004;
        }
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight('#FF9E4A', 1.0);
        rimLight.position.set(-4.0, 3.1, -3.4);
        scene.add(rimLight);

        const fillLight = new THREE.PointLight('#FFD7A8', 1.2, 11, 1.4);
        fillLight.position.set(-2.3, 1.45, 2.9);
        scene.add(fillLight);

        const frontFill = new THREE.PointLight('#FFE7C4', 0.85, 10, 1.5);
        frontFill.position.set(2.2, 1.15, 2.8);
        scene.add(frontFill);

        const woodTex = getWoodBoardTextures('darkOak');
        const shadowTex = getContactShadowTexture();

        // Artisan Wooden Serving Board (starts with procedural dark oak, upgrades to CC0 Poly Haven 1K PBR)
        const boardGroup = new THREE.Group();
        const boardMat = new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          map: woodTex.map,
          normalMap: woodTex.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughnessMap: woodTex.roughnessMap,
          roughness: 0.68,
          metalness: 0.04,
        });
        const boardMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.62, 0.15, 56), boardMat);
        boardMesh.position.y = -0.075;
        boardMesh.receiveShadow = !isSoftwareGl;
        boardGroup.add(boardMesh);

        const grooveMesh = new THREE.Mesh(
          new THREE.TorusGeometry(1.58, 0.015, 8, 56),
          new THREE.MeshStandardMaterial({ color: '#2B170C', roughness: 0.85 }),
        );
        grooveMesh.rotation.x = Math.PI / 2;
        grooveMesh.position.y = 0.002;
        boardGroup.add(grooveMesh);

        const contactShadow = new THREE.Mesh(
          new THREE.CircleGeometry(1.42, 40),
          new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.9, depthWrite: false }),
        );
        contactShadow.rotation.x = -Math.PI / 2;
        contactShadow.position.y = 0.004;
        boardGroup.add(contactShadow);
        scene.add(boardGroup);

        const burgerRoot = new THREE.Group();
        scene.add(burgerRoot);

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }

        let rafId = 0;
        let disposed = false;
        let lastTime = performance.now();

        const drawFrame = () => {
          if (disposed) return;
          rafId = 0;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          const refs = sceneRefs.current;
          let needsMore = false;

          if (refs) {
            const diff = refs.targetExplode - refs.currentExplode;
            let explodeChanged = false;
            if (Math.abs(diff) > 0.002) {
              refs.currentExplode += diff * (isSoftwareGl ? 0.5 : 0.16);
              explodeChanged = true;
              needsMore = true;
            } else if (refs.currentExplode !== refs.targetExplode) {
              refs.currentExplode = refs.targetExplode;
              explodeChanged = true;
            }

            for (const item of refs.layerItems) {
              let moved = explodeChanged;
              if (item.dropOffset > 0.002) {
                item.dropOffset = THREE.MathUtils.damp(item.dropOffset, 0, isSoftwareGl ? 22 : 11, dt);
                moved = true;
                needsMore = true;
              } else if (item.dropOffset !== 0) {
                item.dropOffset = 0;
                moved = true;
              }
              if (moved) {
                item.group.position.y =
                  THREE.MathUtils.lerp(item.baseY, item.explodedY, refs.currentExplode) + item.dropOffset;
              }
            }

            if (refs.cameraTargetGoal) {
              const alpha = isSoftwareGl ? 0.65 : 0.14;
              camera.position.lerp(refs.cameraTargetGoal.pos, alpha);
              controls.target.lerp(refs.cameraTargetGoal.target, alpha);
              if (
                camera.position.distanceTo(refs.cameraTargetGoal.pos) < 0.015 &&
                controls.target.distanceTo(refs.cameraTargetGoal.target) < 0.015
              ) {
                camera.position.copy(refs.cameraTargetGoal.pos);
                controls.target.copy(refs.cameraTargetGoal.target);
                refs.cameraTargetGoal = null;
              } else {
                needsMore = true;
              }
            }
          }

          controls.update();
          renderer.render(scene, camera);

          if (needsMore) {
            requestRender();
          }
        };

        const requestRender = () => {
          if (disposed || rafId) return;
          rafId = requestAnimationFrame(drawFrame);
        };

        // Load Poly Haven CC0 1K warm studio HDRI asynchronously
        new HDRLoader().load(
          '/assets/hdri/brown_photostudio_02_1k.hdr',
          (hdrTex) => {
            if (disposed) {
              hdrTex.dispose();
              return;
            }
            const hdrEnv = pmrem.fromEquirectangular(hdrTex).texture;
            hdrTex.dispose();
            const prevEnv = activeEnvTex;
            activeEnvTex = hdrEnv;
            scene.environment = hdrEnv;
            prevEnv?.dispose();
            requestRender();
          },
          undefined,
          () => {
            // Keep RoomEnvironment cleanly on HDR fetch failure
          },
        );

        // Load Poly Haven CC0 Dark Wood 1K board PBR textures asynchronously
        loadPolyHavenDarkWoodTextures()
          .then((phWood) => {
            if (disposed) return;
            boardMat.map = phWood.map;
            boardMat.normalMap = phWood.normalMap;
            boardMat.roughnessMap = phWood.roughnessMap;
            boardMat.needsUpdate = true;
            requestRender();
          })
          .catch(() => null);

        const cancelGoal = () => {
          if (sceneRefs.current) {
            sceneRefs.current.cameraTargetGoal = null;
          }
          requestRender();
        };

        controls.addEventListener('start', cancelGoal);
        controls.addEventListener('change', requestRender);

        sceneRefs.current = {
          renderer,
          scene,
          camera,
          controls,
          burgerRoot,
          hemi,
          keyLight,
          rimLight,
          fillLight,
          isSoftwareGl,
          requestRender,
          layerItems: [],
          pendingAssets: [],
          targetExplode: exploded ? 1 : 0,
          currentExplode: exploded ? 1 : 0,
          cameraTargetGoal: null,
        };

        const ro = new ResizeObserver(() => {
          if (!container || disposed) return;
          const w = container.clientWidth || 640;
          const h = container.clientHeight || 560;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
          requestRender();
        });
        ro.observe(container);
        requestRender();

        return () => {
          disposed = true;
          ro.disconnect();
          if (rafId) cancelAnimationFrame(rafId);
          controls.removeEventListener('start', cancelGoal);
          controls.removeEventListener('change', requestRender);
          controls.dispose();
          renderer.domElement.removeEventListener('webglcontextlost', handleLost);
          disposeObjectSubtree(scene, getSharedTexturesKeepSet());
          activeEnvTex?.dispose();
          pmrem.dispose();
          renderer.dispose();
          if (renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
          sceneRefs.current = null;
        };
      } catch {
        setContextLost(true);
        onErrorRef.current?.();
      }
    }, []);

    // Update lighting mood preset
    useEffect(() => {
      const refs = sceneRefs.current;
      if (!refs) return;
      if (lightingPreset === 'studioDaylight') {
        refs.hemi.color.set('#FFFFFF');
        refs.hemi.intensity = 0.85;
        refs.keyLight.color.set('#FFF8F0');
        refs.keyLight.intensity = 2.25;
        refs.rimLight.color.set('#CBE4FF');
        refs.rimLight.intensity = 0.78;
      } else if (lightingPreset === 'dramatic') {
        refs.hemi.color.set('#FFE4C2');
        refs.hemi.intensity = 0.4;
        refs.keyLight.color.set('#FFD4A3');
        refs.keyLight.intensity = 2.4;
        refs.rimLight.color.set('#F15A3B');
        refs.rimLight.intensity = 1.25;
      } else {
        refs.hemi.color.set('#FFF5E4');
        refs.hemi.intensity = 0.62;
        refs.keyLight.color.set('#FFE4C2');
        refs.keyLight.intensity = 2.05;
        refs.rimLight.color.set('#FF9E4A');
        refs.rimLight.intensity = 1.0;
      }
      refs.requestRender();
    }, [lightingPreset]);

    // Rebuild burger layers + animate newly added ingredient drop physics
    useEffect(() => {
      const refs = sceneRefs.current;
      if (!refs) return;

      const { burgerRoot, isSoftwareGl, requestRender } = refs;
      disposeObjectSubtree(burgerRoot, getSharedTexturesKeepSet());
      while (burgerRoot.children.length > 0) {
        burgerRoot.remove(burgerRoot.children[0]);
      }

      const built = buildBurgerStack({
        root: burgerRoot,
        config,
        ingredientBySlug,
        currentExplode: refs.currentExplode,
        isSoftwareGl,
        onAsyncAssetLoaded: requestRender,
      });

      const prevKeys = seenLayerKeysRef.current;
      let addedNewLayer = false;
      if (prevKeys.size > 0) {
        for (const item of built.layerItems) {
          if (!prevKeys.has(item.layerKey)) {
            item.dropOffset = 1.25;
            item.group.position.y =
              THREE.MathUtils.lerp(item.baseY, item.explodedY, refs.currentExplode) + item.dropOffset;
            addedNewLayer = true;
          }
        }
        if (addedNewLayer && built.layerItems.length > 1) {
          const crown = built.layerItems[built.layerItems.length - 1];
          if (crown.dropOffset === 0) {
            crown.dropOffset = 0.32;
            crown.group.position.y =
              THREE.MathUtils.lerp(crown.baseY, crown.explodedY, refs.currentExplode) + crown.dropOffset;
          }
        }
      }
      seenLayerKeysRef.current = new Set(built.layerItems.map((l) => l.layerKey));

      refs.layerItems = built.layerItems;
      refs.pendingAssets = built.pendingAssets;
      refs.targetExplode = exploded ? 1 : 0;
      requestRender();
    }, [config, ingredientBySlug, exploded]);

    if (contextLost) {
      return (
        <div className="flex h-full w-full items-center justify-center rounded-xl border border-[#5D4533] bg-[#21140E] p-6 text-center text-sm text-[#FFF3DF]/80">
          WebGL context unavailable on this device. Switch to 2D Preview above.
        </div>
      );
    }

    return <div ref={mountRef} className="h-full w-full min-w-0 max-w-full overflow-hidden cursor-grab active:cursor-grabbing" />;
  },
);
