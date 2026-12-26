import * as THREE from 'three';
import type {
  ChainPuzzle,
  DigMound,
  DigMoundKind,
  WorldId,
} from '../types/game';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  pbrSurfaceMat,
} from '../worlds/shared/materials';
import { upgradePropWithScannedGltf } from '../worlds/shared/propAssets';
import { CHAIN_PUZZLE_SPECS } from './gameModes';

const MOUND_THEME_BY_WORLD: Record<
  WorldId,
  { kind: DigMoundKind; label: string; actionVerb: string }
> = {
  island: { kind: 'sand', label: 'Sandhügel', actionVerb: 'ausgegraben' },
  pirate: { kind: 'sand', label: 'Schatz-Sandhügel', actionVerb: 'ausgegraben' },
  forest: { kind: 'leaves', label: 'Laubhaufen', actionVerb: 'weggewischt' },
  space: { kind: 'energy', label: 'Energie-Blase', actionVerb: 'aufgeknackt' },
  alps: { kind: 'snow', label: 'Schneehaufen', actionVerb: 'weggeschaufelt' },
  castle: { kind: 'leaves', label: 'Stroh- & Laubhaufen', actionVerb: 'weggewischt' },
  dino: { kind: 'leaves', label: 'Dschungel-Hügel', actionVerb: 'ausgegraben' },
  reef: { kind: 'bubble', label: 'Riesen-Seifenblase', actionVerb: 'zerplatzt' },
  farm: { kind: 'sand', label: 'Erdhügel', actionVerb: 'ausgegraben' },
};

/**
 * Builds an interactive 3-tap themed mound (sand pile with toy shovel, snow mound,
 * autumn leaf pile, iridescent giant sea bubble, or sci-fi energy bubble) that
 * kids tap 3 times to dig up / pop open a hidden treasure!
 */
export function createDigMound(
  worldId: WorldId,
  targetId: string,
  pos: THREE.Vector3,
  targetSize: THREE.Vector3,
): DigMound {
  const theme = MOUND_THEME_BY_WORLD[worldId];
  const root = new THREE.Group();
  root.name = `dig-mound-${targetId}`;
  root.position.copy(pos);

  const moundGroup = new THREE.Group();
  const radius = Math.max(0.46, Math.min(0.68, Math.max(targetSize.x, targetSize.z) * 0.72));

  if (theme.kind === 'bubble' || theme.kind === 'energy') {
    const col = theme.kind === 'bubble' ? 0x7dd3fc : 0xa78bfa;
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.05, 18, 14),
      glassMat(col, 0.48, 0.05),
    );
    shell.position.y = radius * 0.85;
    moundGroup.add(shell);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, 0.032, 8, 22),
      glowMat(theme.kind === 'bubble' ? 0xe0f2fe : 0xc4b5fd, 1.35),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    moundGroup.add(ring);
  } else {
    const surfaceKind =
      theme.kind === 'snow'
        ? 'snow'
        : theme.kind === 'leaves'
          ? 'grass'
          : 'sand';
    const tint =
      theme.kind === 'snow'
        ? 0xf4f9ff
        : theme.kind === 'leaves'
          ? 0xb4622a
          : worldId === 'farm'
            ? 0x7c5434
            : 0xe6c281;
    const mat = pbrSurfaceMat(surfaceKind, { tint, roughness: 0.92, normalScale: 1.35 });

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat,
    );
    dome.scale.set(1.18, 0.82, 1.12);
    dome.castShadow = true;
    dome.receiveShadow = true;
    moundGroup.add(dome);

    // Little colorful toy shovel or golden sparkle flag sticking out so 4-year-olds spot it immediately!
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8),
      clearcoatMat(0xef4444, 0.25, 0.1),
    );
    handle.position.set(radius * 0.35, radius * 0.62, 0);
    handle.rotation.z = -0.35;
    moundGroup.add(handle);

    const grip = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.02, 8, 12),
      clearcoatMat(0xfacc15, 0.25, 0.1),
    );
    grip.position.set(radius * 0.44, radius * 0.84, 0);
    grip.rotation.z = -0.35;
    moundGroup.add(grip);

    // Subtle golden X-marks-the-spot shimmer ring at base
    const shimmer = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.98, radius * 1.16, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    shimmer.rotation.x = -Math.PI / 2;
    shimmer.position.y = 0.03;
    moundGroup.add(shimmer);
  }

  root.add(moundGroup);

  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(0.76, radius * 1.42), 12, 10),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  hitSphere.position.y = radius * 0.55;
  hitSphere.layers.set(1);
  hitSphere.name = `hit-dig-${targetId}`;
  root.add(hitSphere);

  return {
    id: `dig-${targetId}`,
    kind: theme.kind,
    label: theme.label,
    actionVerb: theme.actionVerb,
    targetId,
    root,
    moundMesh: moundGroup,
    hitSphere,
    tapsRemaining: 3,
    maxTaps: 3,
    cleared: false,
    shakeTimer: 0,
    basePos: pos.clone(),
  };
}

/**
 * Builds the world's cause-and-effect ChainPuzzle indicator & hit-sphere around
 * its signature trigger landmark (e.g. Pirate Cannon, Windmill, Crystal Cluster, Volcano).
 */
export function createChainPuzzle(
  worldId: WorldId,
  triggerBox: THREE.Box3,
  targetId: string,
  targetPos: THREE.Vector3,
): ChainPuzzle {
  const spec = CHAIN_PUZZLE_SPECS[worldId];
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  triggerBox.getCenter(center);
  triggerBox.getSize(size);

  const triggerPos = new THREE.Vector3(center.x, triggerBox.min.y + 0.08, center.z);
  const ringRadius = Math.max(0.85, Math.min(2.1, Math.max(size.x, size.z) * 0.56));

  const triggerRing = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius, ringRadius + 0.18, 32),
    new THREE.MeshBasicMaterial({
      color: spec.projectileColor,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  triggerRing.rotation.x = -Math.PI / 2;
  triggerRing.position.copy(triggerPos);
  triggerRing.name = `chain-ring-${worldId}`;

  const hitRadius = Math.max(1.15, Math.min(2.4, Math.max(size.x, size.y, size.z) * 0.62));
  const triggerHitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(hitRadius, 12, 10),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  triggerHitSphere.position.copy(center);
  triggerHitSphere.layers.set(1);
  triggerHitSphere.name = `hit-chain-${worldId}`;

  return {
    id: `chain-${worldId}`,
    worldId,
    triggerObstacleId: spec.triggerObstacleId,
    triggerLabel: spec.triggerLabel,
    actionToast: spec.actionToast,
    hintText: spec.hintText,
    targetId,
    triggerPos: center.clone(),
    targetPos: targetPos.clone(),
    triggerRing,
    triggerHitSphere,
    projectile: null,
    projectileColor: spec.projectileColor,
    triggered: false,
    animProgress: 0,
    completed: false,
  };
}

/**
 * Creates a lightweight 3D leaping dolphin / tropical fish for interactive ocean-tap surprises!
 */
export function createLeapingDolphinMesh(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = clearcoatMat(0x38bdf8, 0.18, 0.12);
  const bellyMat = clearcoatMat(0xe0f2fe, 0.22, 0.06);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), bodyMat);
  body.scale.set(0.82, 0.85, 2.35);
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), bellyMat);
  belly.scale.set(0.72, 0.55, 1.9);
  belly.position.set(0, -0.08, 0.05);
  g.add(belly);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 10), bodyMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, 0.56);
  g.add(snout);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), bodyMat);
  dorsal.position.set(0, 0.24, -0.04);
  dorsal.rotation.x = -0.45;
  g.add(dorsal);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.18), bodyMat);
  tail.position.set(0, 0.02, -0.58);
  g.add(tail);

  upgradePropWithScannedGltf('leaping_dolphin', g, 1.55, 0, 0, true, {
    mode: 'dolphin_flex',
    freq: 7.5,
    amp: 0.16,
  });
  return g;
}
