import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PizzaConfig } from '../lib/pricing';
import type { LayerAnimationItem } from './studio3d/burgerBuilder';
import {
  getContactShadowTexture,
  getSharedTexturesKeepSet,
  getWoodBoardTextures,
} from './studio3d/foodTextures';
import { disposeObjectSubtree, exportObjectToGlbBlob } from './studio3d/glbPipeline';
import { buildPizzaStack } from './studio3d/pizzaBuilder';
import type {
  CameraPreset,
  LightingPreset,
  StudioIngredientMeta,
  StudioViewerHandle,
} from './studio3d/types';

interface ThreePizzaViewerProps {
  config: PizzaConfig;
  ingredientBySlug: Map<string, StudioIngredientMeta>;
  exploded: boolean;
  lightingPreset?: LightingPreset;
  onWebglError?: () => void;
}

const PIZZA_CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [0.35, 3.6, 3.15], target: [0, 0.12, 0] },
  angle: { pos: [-2.4, 2.8, 2.8], target: [0, 0.12, 0] },
  top: { pos: [0, 4.9, 0.2], target: [0, 0.1, 0] },
  closeup: { pos: [1.1, 1.8, 1.85], target: [0, 0.15, 0] },
  side: { pos: [3.2, 0.95, 0.25], target: [0, 0.12, 0] },
};

export const ThreePizzaViewer = forwardRef<StudioViewerHandle, ThreePizzaViewerProps>(
  function ThreePizzaViewer({ config, ingredientBySlug, exploded, lightingPreset = 'warmOven', onWebglError }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    const sceneRefs = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      pizzaRoot: THREE.Group;
      hemi: THREE.HemisphereLight;
      keyLight: THREE.DirectionalLight;
      rimLight: THREE.DirectionalLight;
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
        const p = PIZZA_CAMERA_PRESETS.hero;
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
        const nextLen = Math.max(refs.controls.minDistance, offset.length() * 0.82);
        offset.setLength(nextLen);
        refs.camera.position.copy(refs.controls.target).add(offset);
        refs.controls.update();
        refs.requestRender();
      },
      zoomOut: () => {
        const refs = sceneRefs.current;
        if (!refs) return;
        const offset = refs.camera.position.clone().sub(refs.controls.target);
        const nextLen = Math.min(refs.controls.maxDistance, offset.length() * 1.22);
        offset.setLength(nextLen);
        refs.camera.position.copy(refs.controls.target).add(offset);
        refs.controls.update();
        refs.requestRender();
      },
      setCameraPreset: (preset: CameraPreset) => {
        const refs = sceneRefs.current;
        if (!refs) return;
        const p = PIZZA_CAMERA_PRESETS[preset] || PIZZA_CAMERA_PRESETS.hero;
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
        return exportObjectToGlbBlob(refs.pizzaRoot);
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      try {
        const probeCanvas = document.createElement('canvas');
        const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        let isSoftwareGl = false;
        if (probeGl) {
          const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
          const rendererStr = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
          isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
        }

        const renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
        });
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(container.clientWidth || 640, container.clientHeight || 520);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.shadowMap.enabled = !isSoftwareGl;
        if (!isSoftwareGl) renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        renderer.domElement.setAttribute('data-testid', 'pizza-3d-canvas');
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
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;

        const camera = new THREE.PerspectiveCamera(
          36,
          (container.clientWidth || 640) / (container.clientHeight || 520),
          0.1,
          50,
        );
        camera.position.set(...PIZZA_CAMERA_PRESETS.hero.pos);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(...PIZZA_CAMERA_PRESETS.hero.target);
        controls.enableDamping = !isSoftwareGl;
        controls.dampingFactor = 0.08;
        controls.minDistance = 2.2;
        controls.maxDistance = 7.6;
        controls.maxPolarAngle = Math.PI * 0.48;
        controls.minPolarAngle = 0.08;
        controls.update();

        const hemi = new THREE.HemisphereLight('#FFF5E4', '#4B3221', 0.85);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight('#FFE5C4', 2.2);
        keyLight.position.set(3.5, 6.8, 3.0);
        if (!isSoftwareGl) {
          keyLight.castShadow = true;
          keyLight.shadow.mapSize.set(1024, 1024);
          keyLight.shadow.bias = -0.0005;
        }
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight('#FF9838', 0.9);
        rimLight.position.set(-4.0, 3.2, -3.5);
        scene.add(rimLight);

        const woodTex = getWoodBoardTextures('pizzaPeel');
        const shadowTex = getContactShadowTexture();

        // Artisan Oak Wood Pizza Peel Paddle
        const peelGroup = new THREE.Group();
        const woodMat = new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          map: woodTex.map,
          bumpMap: woodTex.bumpMap,
          bumpScale: 0.015,
          roughnessMap: woodTex.roughnessMap,
          roughness: 0.68,
        });
        const paddleDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.98, 0.085, 52), woodMat);
        paddleDisc.position.y = -0.042;
        paddleDisc.receiveShadow = !isSoftwareGl;

        const paddleHandle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.15), woodMat);
        paddleHandle.position.set(0, -0.042, 2.38);

        const handleCollar = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.088, 0.12),
          new THREE.MeshStandardMaterial({ color: '#292522', roughness: 0.5, metalness: 0.25 }),
        );
        handleCollar.position.set(0, -0.042, 1.96);
        peelGroup.add(paddleDisc, paddleHandle, handleCollar);

        const contactShadow = new THREE.Mesh(
          new THREE.CircleGeometry(1.9, 36),
          new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.88, depthWrite: false }),
        );
        contactShadow.rotation.x = -Math.PI / 2;
        contactShadow.position.y = 0.005;
        peelGroup.add(contactShadow);
        scene.add(peelGroup);

        const pizzaRoot = new THREE.Group();
        scene.add(pizzaRoot);

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }

        let rafId = 0;
        let disposed = false;

        const drawFrame = () => {
          if (disposed) return;
          rafId = 0;
          const refs = sceneRefs.current;
          let needsMore = false;

          if (refs) {
            const diff = refs.targetExplode - refs.currentExplode;
            if (Math.abs(diff) > 0.002) {
              refs.currentExplode += diff * (isSoftwareGl ? 0.5 : 0.16);
              for (const item of refs.layerItems) {
                item.group.position.y = THREE.MathUtils.lerp(item.baseY, item.explodedY, refs.currentExplode);
              }
              needsMore = true;
            } else if (refs.currentExplode !== refs.targetExplode) {
              refs.currentExplode = refs.targetExplode;
              for (const item of refs.layerItems) {
                item.group.position.y = THREE.MathUtils.lerp(item.baseY, item.explodedY, refs.currentExplode);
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
          if (needsMore) requestRender();
        };

        const requestRender = () => {
          if (disposed || rafId) return;
          rafId = requestAnimationFrame(drawFrame);
        };

        const cancelGoal = () => {
          if (sceneRefs.current) sceneRefs.current.cameraTargetGoal = null;
          requestRender();
        };

        controls.addEventListener('start', cancelGoal);
        controls.addEventListener('change', requestRender);

        sceneRefs.current = {
          renderer,
          scene,
          camera,
          controls,
          pizzaRoot,
          hemi,
          keyLight,
          rimLight,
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
          const h = container.clientHeight || 520;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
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
          envTex.dispose();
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

    useEffect(() => {
      const refs = sceneRefs.current;
      if (!refs) return;
      if (lightingPreset === 'studioDaylight') {
        refs.hemi.color.set('#FFFFFF');
        refs.hemi.intensity = 1.0;
        refs.keyLight.color.set('#FFF8F0');
        refs.keyLight.intensity = 2.3;
        refs.rimLight.color.set('#D2E8FF');
        refs.rimLight.intensity = 0.7;
      } else if (lightingPreset === 'dramatic') {
        refs.hemi.color.set('#FFE4C2');
        refs.hemi.intensity = 0.5;
        refs.keyLight.color.set('#FFD4A3');
        refs.keyLight.intensity = 2.45;
        refs.rimLight.color.set('#F15A3B');
        refs.rimLight.intensity = 1.25;
      } else {
        refs.hemi.color.set('#FFF5E4');
        refs.hemi.intensity = 0.85;
        refs.keyLight.color.set('#FFE5C4');
        refs.keyLight.intensity = 2.2;
        refs.rimLight.color.set('#FF9838');
        refs.rimLight.intensity = 0.9;
      }
      refs.requestRender();
    }, [lightingPreset]);

    useEffect(() => {
      const refs = sceneRefs.current;
      if (!refs) return;

      const { pizzaRoot, isSoftwareGl, requestRender } = refs;
      disposeObjectSubtree(pizzaRoot, getSharedTexturesKeepSet());
      while (pizzaRoot.children.length > 0) {
        pizzaRoot.remove(pizzaRoot.children[0]);
      }

      const built = buildPizzaStack({
        root: pizzaRoot,
        config,
        ingredientBySlug,
        currentExplode: refs.currentExplode,
        isSoftwareGl,
        onAsyncAssetLoaded: requestRender,
      });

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

    return <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />;
  },
);
