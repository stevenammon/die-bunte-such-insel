import * as THREE from 'three';
import { clearcoatMat, glowMat } from '../worlds/shared/materials';
import { loadGltfAssetIfConfigured } from './assetLoader';
import { ALPS_OBJECT_BUILDERS } from './builders/alpsObjects';
import { CASTLE_OBJECT_BUILDERS } from './builders/castleObjects';
import { DINO_OBJECT_BUILDERS } from './builders/dinoObjects';
import { FARM_OBJECT_BUILDERS } from './builders/farmObjects';
import { FOREST_OBJECT_BUILDERS } from './builders/forestObjects';
import {
  ISLAND_OBJECT_BUILDERS,
  type ObjectBuilderMap,
} from './builders/islandObjects';
import { PIRATE_OBJECT_BUILDERS } from './builders/pirateObjects';
import { REEF_OBJECT_BUILDERS } from './builders/reefObjects';
import { SPACE_OBJECT_BUILDERS } from './builders/spaceObjects';

const ALL_BUILDERS: ObjectBuilderMap = {
  ...ISLAND_OBJECT_BUILDERS,
  ...PIRATE_OBJECT_BUILDERS,
  ...FOREST_OBJECT_BUILDERS,
  ...SPACE_OBJECT_BUILDERS,
  ...ALPS_OBJECT_BUILDERS,
  ...CASTLE_OBJECT_BUILDERS,
  ...DINO_OBJECT_BUILDERS,
  ...REEF_OBJECT_BUILDERS,
  ...FARM_OBJECT_BUILDERS,
};

export function hasObjectBuilder(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(ALL_BUILDERS, id);
}

export function getRegisteredObjectIds(): string[] {
  return Object.keys(ALL_BUILDERS);
}

/**
 * Creates the gleaming secret Golden Surprise Egg hidden once per world
 * (triggers a 3D Rainbow celebration when discovered!).
 */
export function createGoldenBonusEgg(): THREE.Group {
  const g = new THREE.Group();
  const gold = clearcoatMat(0xfacc15, 0.14, 0.85);
  const shimmer = glowMat(0xfef08a, 1.35);

  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), gold);
  egg.scale.set(0.86, 1.24, 0.86);
  egg.position.y = 0.3;
  g.add(egg);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 22), shimmer);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.3;
  g.add(band);

  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), shimmer);
  crown.position.y = 0.62;
  g.add(crown);

  return g;
}

/**
 * Creates the immediate procedural 3D visual for any of the 94 hidden objects.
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
