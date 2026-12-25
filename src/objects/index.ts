import * as THREE from 'three';
import { loadGltfAssetIfConfigured } from './assetLoader';
import { ALPS_OBJECT_BUILDERS } from './builders/alpsObjects';
import { CASTLE_OBJECT_BUILDERS } from './builders/castleObjects';
import { FOREST_OBJECT_BUILDERS } from './builders/forestObjects';
import {
  ISLAND_OBJECT_BUILDERS,
  type ObjectBuilderMap,
} from './builders/islandObjects';
import { PIRATE_OBJECT_BUILDERS } from './builders/pirateObjects';
import { SPACE_OBJECT_BUILDERS } from './builders/spaceObjects';

const ALL_BUILDERS: ObjectBuilderMap = {
  ...ISLAND_OBJECT_BUILDERS,
  ...PIRATE_OBJECT_BUILDERS,
  ...FOREST_OBJECT_BUILDERS,
  ...SPACE_OBJECT_BUILDERS,
  ...ALPS_OBJECT_BUILDERS,
  ...CASTLE_OBJECT_BUILDERS,
};

export function hasObjectBuilder(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(ALL_BUILDERS, id);
}

export function getRegisteredObjectIds(): string[] {
  return Object.keys(ALL_BUILDERS);
}

/**
 * Creates the immediate procedural 3D visual for any of the 64 hidden objects.
 */
export function createObjectMesh(id: string): THREE.Group {
  const builder = ALL_BUILDERS[id];
  if (builder) {
    return builder();
  }
  // Safe fallback visual if an unknown id is ever requested
  const fallback = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }),
  );
  mesh.position.y = 0.35;
  fallback.add(mesh);
  return fallback;
}

/**
 * Attempts to upgrade a target's procedural mesh with an external .glb/.gltf asset
 * when configured in `public/models/manifest.json`.
 */
export async function tryUpgradeWithGltf(
  id: string,
  referenceBox: THREE.Box3,
): Promise<THREE.Group | null> {
  return loadGltfAssetIfConfigured(id, referenceBox);
}
