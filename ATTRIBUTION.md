# BiteCraft 3D & Texture Asset Sources & Licenses

All third-party assets bundled in BiteCraft are strictly verified public-domain (`CC0 1.0`) or permissive open-source (`MIT` / `Apache-2.0`).

## 1. Environment HDRI & PBR Surface Textures (CC0 1.0)
- **Dark Wood Plank PBR Set (`dark_wood_diff_1k.jpg`, `dark_wood_nor_gl_1k.jpg`, `dark_wood_rough_1k.jpg`)**
  - Source: Poly Haven (`https://polyhaven.com/a/dark_wood`)
  - License: CC0 1.0 Universal (Public Domain)
  - Location: `public/assets/textures/`
- **Warm Culinary Studio HDRI (`brown_photostudio_02_1k.hdr`)**
  - Source: Poly Haven (`https://polyhaven.com/a/brown_photostudio_02`)
  - License: CC0 1.0 Universal (Public Domain)
  - Location: `public/assets/hdri/`

## 2. Compression Decoders (Apache-2.0 / MIT)
- **Draco 3D Geometry Decoder (`draco_decoder.wasm`, `draco_wasm_wrapper.js`, `draco_decoder.js`)**
  - Source: Google Draco via Three.js (`three/examples/jsm/libs/draco/gltf/`)
  - License: Apache-2.0
  - Location: `public/three-decoders/draco/`
- **Basis Universal / KTX2 Texture Transcoder (`basis_transcoder.js`, `basis_transcoder.wasm`)**
  - Source: Binomial Basis Universal via Three.js (`three/examples/jsm/libs/basis/`)
  - License: Apache-2.0
  - Location: `public/three-decoders/basis/`
- **Meshopt Decoder (`meshopt_decoder.module.js`)**
  - Source: Arseny Kapoulkine meshoptimizer via Three.js (`three/addons/libs/meshopt_decoder.module.js`)
  - License: MIT

## 3. Individual 3D Ingredient Models (`.glb`) Status
- **External Photorealistic Food `.glb` Assets:** Currently **none bundled** out of the box. Free online CC0 burger `.glb` packs (e.g., Kenney Food Kit, Itch.io low-poly food) are low-poly/stylized rather than photorealistic modular ingredients, so they were intentionally omitted.
- **How BiteCraft Renders 3D Ingredients Today:**
  - Modular multi-part high-subdivision organic geometries (`LatheGeometry`, beveled `ExtrudeGeometry`, draped ribbons, teardrop sesame `InstancedMesh`) paired with 512px PBR Color (`SRGBColorSpace`), Sobel Tangent-Space Normal Maps (`normalMap`), Roughness Maps (`roughnessMap`), and `MeshPhysicalMaterial` clearcoat shading.
  - Full `.glb` ingestion (with **Draco**, **Meshopt**, and **KTX2** decoding) is active in `src/components/studio3d/glbPipeline.ts` whenever custom scanned/Blender `.glb` files are attached via Admin (`foodModelAssets`).
