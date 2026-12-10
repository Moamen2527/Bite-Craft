# BiteCraft 3D Food Engine & GLB Asset Pipeline

## 1. Architecture Overview

BiteCraft renders custom burgers and pizzas in real-time WebGL using a hybrid PBR pipeline:
- **Sculpted Procedural Food Engine (`src/components/studio3d/`)**: Every built-in ingredient (toasted buns, smashed/wagyu/crispy patties, draped melted cheese, veined lettuce, heirloom seeded tomatoes, blistered Neapolitan crust, cupped pepperoni, burrata, bacon, fried egg, wood board & peel) is generated out of organic noise-displaced geometry (`LatheGeometry`, `ExtrudeGeometry`, draped planes, `InstancedMesh`) combined with cached 2D PBR canvas textures (`map` in `SRGBColorSpace`; linear `bumpMap` & `roughnessMap`).
- **Dynamic GLB Override (`src/components/studio3d/glbPipeline.ts`)**: Each ingredient in PostgreSQL (`ingredients.model_asset_id -> food_model_assets.glb_url`) can be upgraded to a custom Blender/photogrammetry `.glb` or `.gltf` asset at any time without rebuilding frontend code. `GLTFLoader` + `DRACOLoader` decodes compressed geometry, centers & normalizes scale via `Box3`, and swaps the procedural mesh cleanly.
- **Live AR Export (`src/components/MadeWithArModal.tsx`)**: Clicking `AR · Made with AR` exports the user's live customized `THREE.Group` via `GLTFExporter` into a binary `.glb` Blob and mounts `@google/model-viewer` with `webxr scene-viewer quick-look` AR modes, plus registers a persistent share token in `/api/ar-models`.

## 2. GLB Preparation Standards for Custom 3D Assets

- **Units & Scale**: Export in meters; `glbPipeline.ts` normalizes horizontal footprint to the target ingredient radius (`~0.95` units for burger layers, `~0.14` for pizza toppings) multiplied by `food_model_assets.scale_factor`.
- **Pivot & Orientation**: Center horizontally on `X=0, Z=0` with bottom contact plane at `Y=0` (positive `Y` up).
- **Textures & Materials**: Use PBR `MeshStandardMaterial` (metallic/roughness workflow) with embedded WebP/PNG baseColor (`sRGB`), normal, roughness, and ambient occlusion maps (`<= 1024px`).
- **Polygon Budget**:
  - Whole bun / patty / crust base: `< 12,000` triangles (Draco compressed).
  - Scattered pizza topping piece (pepperoni, olive, mushroom): `< 1,200` triangles.

## 3. Replacing Procedural Assets via Admin Control Center

1. Sign in to `/admin`.
2. Open **3D Model Assets** (`/api/admin/model-assets`).
3. Upload a `.glb` / `.gltf` file (stored under `/public/uploads/models/`) and optional thumbnail (`/public/uploads/thumbnails/`), or register an asset URL.
4. Open **Ingredients & Studios**, locate any burger or pizza ingredient, and select the uploaded asset in the **3D GLB Asset** column (`PATCH /api/admin/ingredients/:id`).
5. Reload `/studio/burger` or `/studio/pizza` — the ingredient now renders using the custom GLB asset and exports with it in **Made with AR**.
