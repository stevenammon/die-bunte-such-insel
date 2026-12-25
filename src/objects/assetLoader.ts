import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AssetManifestEntry } from '../types/game';

import modelManifestData from '../../public/models/manifest.json';

/**
 * External .glb / .gltf manifest (embedded at build time from `public/models/manifest.json`).
 * Drop CC0 Poly Haven / Quaternius / Blender assets into `public/models/` and map
 * `objectId -> { url, targetSize?, rotY?, yOffset? }` to seamlessly upgrade procedural meshes.
 */
const BUILTIN_ASSET_MANIFEST = modelManifestData as Partial<
  Record<string, AssetManifestEntry>
>;

const gltfLoader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group | null>>();

/**
 * Normalizes any loaded GLTF scene so it matches the target bounding height,
 * centers horizontally on X/Z, and rests its bottom at y = 0.
 */
export function normalizeLoadedModel(
  rawScene: THREE.Object3D,
  targetHeight: number,
  rotY = 0,
  yOffset = 0,
): THREE.Group {
  const wrapper = new THREE.Group();
  const clone = rawScene.clone(true);
  clone.rotation.y += rotY;
  clone.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetHeight / maxDim;
  clone.scale.multiplyScalar(scale);

  // Re-measure after scaling and align bottom-center to origin
  clone.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(clone);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  clone.position.x -= scaledCenter.x;
  clone.position.z -= scaledCenter.z;
  clone.position.y -= scaledBox.min.y - yOffset;

  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m && 'envMapIntensity' in m) {
          (m as THREE.MeshStandardMaterial).envMapIntensity = 1.18;
        }
        const std = m as THREE.MeshStandardMaterial | undefined;
        if (std?.map) std.map.anisotropy = 8;
        if (std?.normalMap) std.normalMap.anisotropy = 8;
      }
    }
  });

  wrapper.add(clone);
  return wrapper;
}

/**
 * Checks if a real GLB/GLTF asset is configured for `objectId`.
 * If available, loads, caches, and normalizes it to match the procedural slot;
 * otherwise resolves cleanly to `null` (keeping the procedural fallback).
 */
export async function loadGltfAssetIfConfigured(
  objectId: string,
  referenceBox: THREE.Box3,
): Promise<THREE.Group | null> {
  if (typeof window === 'undefined') {
    return null;
  }

  const entry = BUILTIN_ASSET_MANIFEST[objectId];
  if (!entry || !entry.url) {
    return null;
  }

  let templatePromise = templateCache.get(entry.url);
  if (!templatePromise) {
    templatePromise = new Promise<THREE.Group | null>((resolve) => {
      gltfLoader.load(
        entry.url,
        (gltf) => resolve(gltf.scene),
        undefined,
        () => resolve(null),
      );
    });
    templateCache.set(entry.url, templatePromise);
  }

  const template = await templatePromise;
  if (!template) return null;

  const refSize = new THREE.Vector3();
  referenceBox.getSize(refSize);
  const targetSize = entry.targetSize ?? Math.max(refSize.x, refSize.y, refSize.z, 0.8);

  return normalizeLoadedModel(
    template,
    targetSize,
    entry.rotY ?? 0,
    entry.yOffset ?? 0,
  );
}
