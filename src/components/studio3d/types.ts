export interface StudioModelAssetRef {
  id: number;
  slug: string;
  glbUrl: string;
  scaleFactor?: number;
}

export interface StudioIngredientMeta {
  slug: string;
  colorHex: string;
  layerType: string;
  finishType?: string | null;
  thumbnailUrl?: string | null;
  modelAsset?: StudioModelAssetRef | null;
  nameEn: string;
  nameAr: string;
  calories?: number;
  allergens?: Array<{ slug: string; nameEn: string; nameAr: string }>;
}

export type CameraPreset = 'hero' | 'angle' | 'top' | 'closeup' | 'side';
export type LightingPreset = 'warmOven' | 'studioDaylight' | 'dramatic';

export interface StudioViewerHandle {
  resetCamera: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  captureSnapshotDataUrl: () => string | null;
  exportGlbBlob: () => Promise<Blob>;
}
