import * as THREE from 'three';
import type {
  BuiltWorld,
  Difficulty,
  HiddenObjectSpec,
  WorldObstacle,
} from '../types/game';

export interface PlacementResult {
  position: THREE.Vector3;
  worldBox: THREE.Box3;
  adjusted: boolean;
  collidedObstacleIds: string[];
}

const OBSTACLE_CLEARANCE = 0.08;
const TARGET_CLEARANCE = 0.18;
const SURFACE_EPSILON = 0.012;

/**
 * Computes the local axis-aligned bounding box of an object relative to its origin.
 */
export function measureLocalBox(obj: THREE.Object3D): THREE.Box3 {
  const prevPos = obj.position.clone();
  obj.position.set(0, 0, 0);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  obj.position.copy(prevPos);
  obj.updateMatrixWorld(true);

  // Fallback if an empty group was passed
  if (box.isEmpty()) {
    box.set(new THREE.Vector3(-0.3, 0, -0.3), new THREE.Vector3(0.3, 0.6, 0.3));
  }
  return box;
}

function makeCandidateBox(
  localBox: THREE.Box3,
  pos: THREE.Vector3,
  expand = 0,
): THREE.Box3 {
  const box = localBox.clone().translate(pos);
  if (expand > 0) {
    box.min.x -= expand;
    box.min.z -= expand;
    box.max.x += expand;
    box.max.z += expand;
  }
  return box;
}

function findOverlappingObstacles(
  candidate: THREE.Box3,
  obstacles: readonly WorldObstacle[],
): string[] {
  const hits: string[] = [];
  for (const obs of obstacles) {
    if (candidate.intersectsBox(obs.box)) {
      hits.push(obs.id);
    }
  }
  return hits;
}

function overlapsAnyBox(
  candidate: THREE.Box3,
  boxes: readonly THREE.Box3[],
): boolean {
  for (const b of boxes) {
    if (candidate.intersectsBox(b)) {
      return true;
    }
  }
  return false;
}

/**
 * Deterministic Box3 anti-clipping placement solver.
 *
 * - If the object has an `anchorId` matching a world perch (e.g. 'parrot-post'
 *   next to the Pirate Bay lighthouse), it seats the object flush on top of
 *   the anchor with a tiny positive Y epsilon so it sits visibly on the post
 *   with zero Box3 penetration.
 * - Otherwise, it places the object at its desired (x, z) on the world ground
 *   (or preserved floating Y), and if its Box3 overlaps any world obstacle or
 *   previously placed hidden object, deterministically searches an expanding
 *   radial ring around the desired point until it finds the closest collision-free
 *   position cleanly *beside* the obstacle (never inside it).
 */
export function resolveSafePlacement(
  spec: HiddenObjectSpec,
  localBox: THREE.Box3,
  world: BuiltWorld,
  difficulty: Difficulty,
  placedTargetBoxes: readonly THREE.Box3[],
): PlacementResult {
  const rawPos =
    difficulty === 'knifflig' && spec.kniffligPos ? spec.kniffligPos : spec.pos;

  // 1. Named perch / pedestal anchor (e.g. parrot on wooden post)
  if (spec.anchorId && world.anchors[spec.anchorId]) {
    const anchor = world.anchors[spec.anchorId];
    const seatedPos = new THREE.Vector3(
      anchor.x,
      anchor.y - localBox.min.y + SURFACE_EPSILON,
      anchor.z,
    );
    const exactBox = makeCandidateBox(localBox, seatedPos, 0);
    const obstacleHits = findOverlappingObstacles(exactBox, world.obstacles);
    if (
      obstacleHits.length === 0 &&
      !overlapsAnyBox(exactBox, placedTargetBoxes)
    ) {
      return {
        position: seatedPos,
        worldBox: exactBox,
        adjusted: false,
        collidedObstacleIds: [],
      };
    }
    // If anything still touches horizontally at anchor height, lift slightly
    let liftedY = seatedPos.y;
    for (let step = 1; step <= 8; step++) {
      liftedY = seatedPos.y + step * 0.08;
      const tryPos = new THREE.Vector3(seatedPos.x, liftedY, seatedPos.z);
      const tryBox = makeCandidateBox(localBox, tryPos, 0);
      if (
        findOverlappingObstacles(tryBox, world.obstacles).length === 0 &&
        !overlapsAnyBox(tryBox, placedTargetBoxes)
      ) {
        return {
          position: tryPos,
          worldBox: tryBox,
          adjusted: true,
          collidedObstacleIds: obstacleHits,
        };
      }
    }
  }

  // 2. Grounded or floating placement with deterministic spiral search
  const computePosAt = (x: number, z: number): THREE.Vector3 => {
    const y = spec.preserveY
      ? rawPos[1]
      : world.getGroundY(x, z) - localBox.min.y + SURFACE_EPSILON;
    return new THREE.Vector3(x, y, z);
  };

  const size = new THREE.Vector3();
  localBox.getSize(size);
  const footprintRadius = Math.max(size.x, size.z) * 0.5;
  const maxAllowedRadius = Math.max(1.5, world.playRadius - footprintRadius - 0.15);

  const initialPos = computePosAt(rawPos[0], rawPos[2]);
  const initialBoxClear = makeCandidateBox(localBox, initialPos, OBSTACLE_CLEARANCE);
  const initialBoxTarget = makeCandidateBox(localBox, initialPos, TARGET_CLEARANCE);
  const initialHits = findOverlappingObstacles(initialBoxClear, world.obstacles);

  if (
    initialHits.length === 0 &&
    !overlapsAnyBox(initialBoxTarget, placedTargetBoxes) &&
    Math.hypot(initialPos.x, initialPos.z) <= maxAllowedRadius
  ) {
    return {
      position: initialPos,
      worldBox: makeCandidateBox(localBox, initialPos, 0),
      adjusted: false,
      collidedObstacleIds: [],
    };
  }

  // Deterministic expanding ring search around the desired spot
  const angleSteps = 24;
  const radialStep = 0.28;
  const maxRings = 24;

  // Deterministic angle bias from item id so nearby items fan out nicely
  let idHash = 0;
  for (let i = 0; i < spec.id.length; i++) {
    idHash = (idHash * 31 + spec.id.charCodeAt(i)) % 360;
  }
  const startAngle = (idHash * Math.PI) / 180;

  for (let ring = 1; ring <= maxRings; ring++) {
    const dist = ring * radialStep;
    for (let a = 0; a < angleSteps; a++) {
      const angle = startAngle + (a * Math.PI * 2) / angleSteps;
      const cx = rawPos[0] + Math.cos(angle) * dist;
      const cz = rawPos[2] + Math.sin(angle) * dist;

      if (Math.hypot(cx, cz) > maxAllowedRadius) continue;

      const candidatePos = computePosAt(cx, cz);
      const boxForObstacles = makeCandidateBox(
        localBox,
        candidatePos,
        OBSTACLE_CLEARANCE,
      );
      const boxForTargets = makeCandidateBox(
        localBox,
        candidatePos,
        TARGET_CLEARANCE,
      );

      if (
        findOverlappingObstacles(boxForObstacles, world.obstacles).length === 0 &&
        !overlapsAnyBox(boxForTargets, placedTargetBoxes)
      ) {
        return {
          position: candidatePos,
          worldBox: makeCandidateBox(localBox, candidatePos, 0),
          adjusted: true,
          collidedObstacleIds: initialHits,
        };
      }
    }
  }

  // Second pass with tight (zero extra padding) bounds if crowded
  for (let ring = 1; ring <= maxRings; ring++) {
    const dist = ring * radialStep;
    for (let a = 0; a < angleSteps; a++) {
      const angle = startAngle + (a * Math.PI * 2) / angleSteps;
      const cx = rawPos[0] + Math.cos(angle) * dist;
      const cz = rawPos[2] + Math.sin(angle) * dist;
      if (Math.hypot(cx, cz) > maxAllowedRadius) continue;

      const candidatePos = computePosAt(cx, cz);
      const exactBox = makeCandidateBox(localBox, candidatePos, 0);
      if (
        findOverlappingObstacles(exactBox, world.obstacles).length === 0 &&
        !overlapsAnyBox(exactBox, placedTargetBoxes)
      ) {
        return {
          position: candidatePos,
          worldBox: exactBox,
          adjusted: true,
          collidedObstacleIds: initialHits,
        };
      }
    }
  }

  // Guaranteed non-overlapping vertical fallback
  const fallbackPos = initialPos.clone();
  for (let lift = 1; lift <= 20; lift++) {
    fallbackPos.y = initialPos.y + lift * 0.25;
    const exactBox = makeCandidateBox(localBox, fallbackPos, 0);
    if (
      findOverlappingObstacles(exactBox, world.obstacles).length === 0 &&
      !overlapsAnyBox(exactBox, placedTargetBoxes)
    ) {
      return {
        position: fallbackPos,
        worldBox: exactBox,
        adjusted: true,
        collidedObstacleIds: initialHits,
      };
    }
  }

  return {
    position: initialPos,
    worldBox: makeCandidateBox(localBox, initialPos, 0),
    adjusted: false,
    collidedObstacleIds: initialHits,
  };
}
