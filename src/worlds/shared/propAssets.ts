import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import propManifestData from '../../../public/models/props/manifest.json';
import { getActiveGraphicsQuality } from '../../graphics/performanceProfile';
import { normalizeLoadedModel } from '../../objects/assetLoader';

export type ScannedPropKey =
  | 'pirate_ship'
  | 'oak_barrel'
  | 'wood_bucket'
  | 'granite_boulder';

const PROP_MANIFEST = propManifestData as Partial<Record<ScannedPropKey, string>>;
const loader = new GLTFLoader();
const propTemplateCache = new Map<string, Promise<THREE.Group | null>>();
let shadowDirtyListener: (() => void) | null = null;

export function setPropUpgradeShadowListener(cb: (() => void) | null): void {
  shadowDirtyListener = cb;
}

function loadScannedPropTemplate(url: string): Promise<THREE.Group | null> {
  let cached = propTemplateCache.get(url);
  if (!cached) {
    cached = new Promise<THREE.Group | null>((resolve) => {
      loader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        () => resolve(null),
      );
    });
    propTemplateCache.set(url, cached);
  }
  return cached;
}

/**
 * Seamlessly swaps a procedural environmental prop group in-place with a real
 * CC0 Poly Haven photogrammetry glTF model in the browser while preserving
 * deterministic synchronous Box3 geometry for headless tests & anti-clipping.
 */
export function upgradePropWithScannedGltf(
  key: ScannedPropKey,
  container: THREE.Group,
  targetSize: number,
  rotY = 0,
  yOffset = 0,
): void {
  if (typeof window === 'undefined') return;
  // On mobile ('low'), skip only the ultra-dense 66k-tri boulder_01 and 168k-tri/21-texture ship_pinnace;
  // keep lightweight scanned oak_barrel (2.6k tris) and wood_bucket (5.1k tris) at full quality!
  if (
    getActiveGraphicsQuality() === 'low' &&
    (key === 'pirate_ship' || key === 'granite_boulder')
  ) {
    return;
  }
  const url = PROP_MANIFEST[key];
  if (!url) return;

  // Prevent the static geometry batcher from merging this container before the glTF swaps in
  container.userData.dynamic = true;

  void loadScannedPropTemplate(url).then((template) => {
    if (!template) return;
    const normalized = normalizeLoadedModel(template, targetSize, rotY, yOffset);
    // Replace procedural fallback children with the scanned CC0 PBR mesh
    while (container.children.length > 0) {
      container.remove(container.children[0]);
    }
    container.add(normalized);
    shadowDirtyListener?.();
  });
}

/**
 * Creates a rustic wooden water bucket (starts with a lightweight procedural bucket,
 * then seamlessly upgrades in-place to the real scanned Poly Haven CC0 wooden_bucket_01).
 */
export function createScannedWoodenBucket(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const fallback = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.17, 0.36, 14),
    new THREE.MeshStandardMaterial({ color: 0x8a623c, roughness: 0.85 }),
  );
  fallback.position.y = 0.18;
  g.add(fallback);

  upgradePropWithScannedGltf('wood_bucket', g, 0.44 * scale, 0.4, 0);
  g.scale.setScalar(scale);
  return g;
}
