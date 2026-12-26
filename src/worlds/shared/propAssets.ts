import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import propManifestData from '../../../public/models/props/manifest.json';
import {
  attachCreatureShader,
  type CreatureShaderOptions,
} from '../../graphics/creatureShaders';
import { normalizeLoadedModel } from '../../objects/assetLoader';

export type ScannedPropKey =
  | 'pirate_ship'
  | 'oak_barrel'
  | 'wood_bucket'
  | 'granite_boulder'
  | 'pirate_cannon'
  | 'palm_tree'
  | 'pine_tree'
  | 'snow_pine'
  | 'oak_tree'
  | 'mushroom_house'
  | 'red_toadstool'
  | 'tree_stump'
  | 'wooden_crate'
  | 'staghorn_coral'
  | 'brain_coral'
  | 'alpine_chalet'
  | 'snow_igloo'
  | 'castle_keep'
  | 'stone_well'
  | 'wooden_cart'
  | 'flying_dragon'
  | 'yellow_submarine'
  | 'manta_ray'
  | 'tropical_fish'
  | 'pterodactyl'
  | 'flying_eagle'
  | 'seagull'
  | 'leaping_dolphin'
  | 'red_lighthouse'
  | 'wooden_rowboat'
  | 'erupting_volcano'
  | 'red_barn'
  | 'farm_windmill'
  | 'wooden_bridge'
  | 'fallen_log'
  | 'crystal_cluster'
  | 'orbital_satellite'
  | 'radar_dish'
  | 'moon_habitat'
  | 'ski_gondola';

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
 * CC0 photogrammetry/sculpted glTF/GLB model in the browser while preserving
 * deterministic synchronous Box3 geometry for headless tests & anti-clipping.
 */
export function upgradePropWithScannedGltf(
  key: ScannedPropKey,
  container: THREE.Group,
  targetSize: number,
  rotY = 0,
  yOffset = 0,
  centerY = false,
  creatureShader?: CreatureShaderOptions,
): void {
  if (typeof window === 'undefined') return;
  const url = PROP_MANIFEST[key];
  if (!url) return;

  // Prevent the static geometry batcher from merging this container before the glTF swaps in
  container.userData.dynamic = true;

  void loadScannedPropTemplate(url).then((template) => {
    if (!template) return;
    const normalized = normalizeLoadedModel(template, targetSize, rotY, yOffset);
    if (centerY) {
      const b = new THREE.Box3().setFromObject(normalized);
      const c = new THREE.Vector3();
      b.getCenter(c);
      normalized.position.y -= c.y;
    }
    if (creatureShader) {
      attachCreatureShader(normalized, creatureShader, true);
    }
    // Replace procedural fallback meshes while preserving attached PointLights & flagged VFX
    for (let i = container.children.length - 1; i >= 0; i--) {
      const child = container.children[i];
      if (!(child as THREE.Light).isLight && !child.userData?.preserveOnUpgrade) {
        container.remove(child);
      }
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
