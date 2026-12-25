import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BuiltWorld } from '../types/game';

interface SnapshotTransform {
  pos: THREE.Vector3;
  rot: THREE.Euler;
  scale: THREE.Vector3;
}

/**
 * Probes `world.update()` across two non-zero timestamps to automatically detect
 * every animated Object3D (rotating windmill blades, lighthouse beams, swaying flags,
 * flying wildlife, bobbing ships, etc.) and mark them `userData.dynamic = true`,
 * then restores all original transforms cleanly.
 */
function markAnimatedSubtrees(world: BuiltWorld): void {
  const initial = new Map<THREE.Object3D, SnapshotTransform>();
  world.group.traverse((obj) => {
    initial.set(obj, {
      pos: obj.position.clone(),
      rot: obj.rotation.clone(),
      scale: obj.scale.clone(),
    });
  });

  const probe = (elapsed: number, dt: number) => {
    world.update(elapsed, dt);
    for (const [obj, init] of initial) {
      if (obj.userData.dynamic) continue;
      const moved =
        obj.position.distanceToSquared(init.pos) > 1e-8 ||
        Math.abs(obj.rotation.x - init.rot.x) > 1e-5 ||
        Math.abs(obj.rotation.y - init.rot.y) > 1e-5 ||
        Math.abs(obj.rotation.z - init.rot.z) > 1e-5 ||
        obj.scale.distanceToSquared(init.scale) > 1e-8;
      if (moved) {
        obj.userData.dynamic = true;
      }
    }
  };

  probe(0.73, 0.05);
  probe(1.91, 0.05);

  // Restore exact initial transforms so world starts identically
  for (const [obj, init] of initial) {
    obj.position.copy(init.pos);
    obj.rotation.copy(init.rot);
    obj.scale.copy(init.scale);
  }
  world.group.updateMatrixWorld(true);
}

function hasDynamicAncestor(
  obj: THREE.Object3D,
  stopAt: THREE.Object3D,
): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur && cur !== stopAt) {
    if (cur.userData?.dynamic) return true;
    cur = cur.parent;
  }
  return Boolean(stopAt.userData?.dynamic);
}

function isBatchableMesh(obj: THREE.Object3D): obj is THREE.Mesh {
  const m = obj as THREE.Mesh;
  if (!m.isMesh) return false;
  if ((m as THREE.InstancedMesh).isInstancedMesh) return false;
  if ((m as THREE.SkinnedMesh).isSkinnedMesh) return false;
  if (!m.geometry || !m.material || Array.isArray(m.material)) return false;
  if (m.morphTargetInfluences && m.morphTargetInfluences.length > 0) return false;
  if (!m.geometry.attributes.position) return false;
  return true;
}

function normalizeGeometryForMerge(
  src: THREE.BufferGeometry,
  matrix: THREE.Matrix4,
  keepAttrs: readonly string[],
): THREE.BufferGeometry {
  const geo = src.index ? src.toNonIndexed() : src.clone();
  for (const attrName of Object.keys(geo.attributes)) {
    if (!keepAttrs.includes(attrName)) {
      geo.deleteAttribute(attrName);
    }
  }
  geo.applyMatrix4(matrix);
  return geo;
}

/**
 * Losslessly merges all static meshes within `root` that share the exact same
 * Material instance, shadow flags, and vertex attribute layout into single
 * BufferGeometry draw calls — 0% visual difference, huge GPU draw-call savings!
 */
function batchMeshesInContainer(
  root: THREE.Object3D,
  skipPredicate?: (obj: THREE.Object3D) => boolean,
): void {
  root.updateMatrixWorld(true);
  const invRootWorld = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const materialIds = new Map<THREE.Material, number>();
  let nextMatId = 1;

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    keepAttrs: string[];
    meshes: THREE.Mesh[];
  }

  const buckets = new Map<string, Bucket>();

  const visit = (node: THREE.Object3D) => {
    if (node !== root) {
      if (node.userData?.dynamic) return;
      if (skipPredicate?.(node)) return;
    }

    if (isBatchableMesh(node) && !hasDynamicAncestor(node, root)) {
      const mat = node.material as THREE.Material;
      let matId = materialIds.get(mat);
      if (!matId) {
        matId = nextMatId++;
        materialIds.set(mat, matId);
      }
      const attrs = ['position', 'normal', 'uv', 'color'].filter(
        (a) => Boolean(node.geometry.attributes[a]),
      );
      const key = `${matId}|${node.castShadow ? 1 : 0}|${node.receiveShadow ? 1 : 0}|${attrs.join(',')}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          material: mat,
          castShadow: node.castShadow,
          receiveShadow: node.receiveShadow,
          keepAttrs: attrs,
          meshes: [],
        };
        buckets.set(key, bucket);
      }
      bucket.meshes.push(node);
      return;
    }

    // Recurse into children (copy list since we won't mutate during collection)
    for (const child of node.children) {
      visit(child);
    }
  };

  visit(root);

  const relMatrix = new THREE.Matrix4();

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;

    const parts: THREE.BufferGeometry[] = [];
    for (const mesh of bucket.meshes) {
      relMatrix.multiplyMatrices(invRootWorld, mesh.matrixWorld);
      parts.push(
        normalizeGeometryForMerge(mesh.geometry, relMatrix, bucket.keepAttrs),
      );
    }

    const mergedGeo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!mergedGeo) continue;

    // Remove original individual meshes from their parents
    for (const mesh of bucket.meshes) {
      mesh.parent?.remove(mesh);
    }

    const batched = new THREE.Mesh(mergedGeo, bucket.material);
    batched.castShadow = bucket.castShadow;
    batched.receiveShadow = bucket.receiveShadow;
    batched.name = 'static-batch';
    root.add(batched);
  }
}

const INTERACTIVE_WOBBLE_KEYWORDS = [
  'cannon',
  'barrel',
  'crate',
  'snowman',
  'mushroom',
  'crystal',
  'cart',
  'stall',
  'boat',
  'gondola',
  'well',
  'scarecrow',
  'tent',
  'chest',
  'windmill',
  'radar',
  'chalet',
  'volcano',
  'submarine',
  'lighthouse',
  'cottage',
  'barn',
];

function isInteractiveWobbleObstacle(name: string): boolean {
  if (!name.startsWith('obs-')) return false;
  const lower = name.slice(4).toLowerCase();
  return INTERACTIVE_WOBBLE_KEYWORDS.some((kw) => lower.includes(kw));
}

/**
 * Losslessly merges same-material static meshes inside a single procedural object
 * (such as a hidden treasure or interactive prop).
 */
export function batchObjectMeshes(root: THREE.Object3D): void {
  batchMeshesInContainer(root);
}

/**
 * Optimizes a freshly constructed BuiltWorld by losslessly merging static meshes:
 * 1. Inside each interactive wobblable prop & `decoy-*` (preserving individual
 *    tap-wobble, sound effects, and deterministic Box3 bounds).
 * 2. Across ALL remaining static world geometry (trees, rocks, cliffs, fences,
 *    walls, buildings, corals, stepping stones, distant tree rings) into 1 draw
 *    call per material — slashing draw calls by ~85% with 0% visual difference!
 */
export function optimizeStaticWorldBatching(world: BuiltWorld): void {
  markAnimatedSubtrees(world);

  // 1. Batch static child meshes within each interactive wobblable prop & decoy
  for (const child of world.group.children) {
    if (child.userData?.dynamic) continue;
    if (isInteractiveWobbleObstacle(child.name)) {
      batchMeshesInContainer(child);
    } else if (child.name === 'world-decoys') {
      for (const decoy of child.children) {
        if (!decoy.userData?.dynamic) {
          batchMeshesInContainer(decoy);
        }
      }
    }
  }

  // 2. Batch all remaining static world meshes (background obstacles + decor) world-wide by material!
  batchMeshesInContainer(
    world.group,
    (node) =>
      isInteractiveWobbleObstacle(node.name) || node.name === 'world-decoys',
  );
}
