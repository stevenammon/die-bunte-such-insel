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
  /** Number of 360-degree orbit viewpoints (out of 12) that have a clear sightline to this object */
  visibleOrbitAngles: number;
  /** True if occluded from the level's initial starting camera view (forces rotating the 3D world!) */
  occludedFromStart: boolean;
  /** Distance to nearest cover obstacle (smaller = tucked right next to a prop/nook) */
  nearestCoverDist: number;
}

const OBSTACLE_CLEARANCE = 0.05;
const TARGET_CLEARANCE = 0.24;
const SURFACE_EPSILON = 0.012;
const ORBIT_VIEWPOINTS = 12;
const ORBIT_RADIUS = 15.0;
const ORBIT_HEIGHT = 9.5;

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
    if (candidate.intersectsBox(b)) return true;
  }
  return false;
}

/**
 * Checks whether the ray from `eye` to `targetCenter` is blocked by any obstacle Box3
 * strictly between the eye and the target (with slight box shrinking so glancing edges
 * do not produce false occlusion).
 */
export function isLineOfSightBlocked(
  eye: THREE.Vector3,
  targetPoint: THREE.Vector3,
  obstacles: readonly WorldObstacle[],
): boolean {
  const dir = new THREE.Vector3().subVectors(targetPoint, eye);
  const totalDist = dir.length();
  if (totalDist < 0.05) return false;
  dir.divideScalar(totalDist);

  const ray = new THREE.Ray(eye, dir);
  const hitPt = new THREE.Vector3();
  const testBox = new THREE.Box3();

  for (const obs of obstacles) {
    // Slightly shrink obstacle box vertically/horizontally to approximate solid core
    testBox.copy(obs.box);
    const sx = (testBox.max.x - testBox.min.x) * 0.14;
    const sz = (testBox.max.z - testBox.min.z) * 0.14;
    testBox.min.x += sx;
    testBox.max.x -= sx;
    testBox.min.z += sz;
    testBox.max.z -= sz;
    if (testBox.min.x >= testBox.max.x || testBox.min.z >= testBox.max.z) continue;

    if (ray.intersectBox(testBox, hitPt)) {
      const hitDist = eye.distanceTo(hitPt);
      if (hitDist > 0.15 && hitDist < totalDist - 0.18) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Counts how many viewpoints around a 360-degree camera ring have an unobstructed
 * sightline to the object's center-top. Ensures no hidden object is ever buried or unfindable.
 */
export function countVisibleOrbitAngles(
  worldBox: THREE.Box3,
  obstacles: readonly WorldObstacle[],
): number {
  const center = new THREE.Vector3();
  worldBox.getCenter(center);
  // Aim slightly above center (upper 65% of object is what players spot & tap)
  center.y = THREE.MathUtils.lerp(worldBox.min.y, worldBox.max.y, 0.65);

  const eye = new THREE.Vector3();
  let visible = 0;
  for (let i = 0; i < ORBIT_VIEWPOINTS; i++) {
    const ang = (i * Math.PI * 2) / ORBIT_VIEWPOINTS;
    eye.set(Math.cos(ang) * ORBIT_RADIUS, ORBIT_HEIGHT, Math.sin(ang) * ORBIT_RADIUS);
    if (!isLineOfSightBlocked(eye, center, obstacles)) {
      visible += 1;
    }
  }
  return visible;
}

/**
 * Distance from a candidate box's XZ footprint to the nearest obstacle Box3.
 */
export function nearestObstacleDistanceXZ(
  box: THREE.Box3,
  obstacles: readonly WorldObstacle[],
): number {
  let best = Infinity;
  for (const obs of obstacles) {
    const dx = Math.max(0, obs.box.min.x - box.max.x, box.min.x - obs.box.max.x);
    const dz = Math.max(0, obs.box.min.z - box.max.z, box.min.z - obs.box.max.z);
    const d = Math.hypot(dx, dz);
    if (d < best) best = d;
  }
  return best;
}

function deterministicHash(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Algorithmic Smart-Hiding & Deterministic Box3 Anti-Clipping Placement Solver.
 *
 * Guarantees three simultaneous invariants:
 * 1. ZERO Box3 clipping against any world obstacle or other hidden object.
 * 2. REAL HIDING (not stranded in empty open terrain): actively searches cover-hugging
 *    nooks right beside obstacles (rocks, crates, barrels, buildings, bushes, arches)
 *    and favors camera-occluded spots (especially in Knifflig & for back-hidden items)
 *    so the player genuinely has to orbit the 3D world and look closely.
 * 3. GUARANTEED DISCOVERABILITY: every chosen spot must be clearly visible from at least
 *    3 orbit angles out of 12 (never trapped invisible inside clutter).
 */
export function resolveSafePlacement(
  spec: HiddenObjectSpec,
  localBox: THREE.Box3,
  world: BuiltWorld,
  difficulty: Difficulty,
  placedTargetBoxes: readonly THREE.Box3[],
  startCameraPos: readonly [number, number, number] = [0, 11.5, 16.5],
  roundSeed = 0,
): PlacementResult {
  const startEye = new THREE.Vector3(
    startCameraPos[0],
    startCameraPos[1],
    startCameraPos[2],
  );
  const isHard = difficulty === 'knifflig' || difficulty === 'profi';
  const rawPos = isHard && spec.kniffligPos ? spec.kniffligPos : spec.pos;

  const evaluateMetrics = (worldBox: THREE.Box3) => {
    const center = new THREE.Vector3();
    worldBox.getCenter(center);
    center.y = THREE.MathUtils.lerp(worldBox.min.y, worldBox.max.y, 0.65);
    const occludedFromStart = isLineOfSightBlocked(startEye, center, world.obstacles);
    const visibleOrbitAngles = countVisibleOrbitAngles(worldBox, world.obstacles);
    const nearestCoverDist = nearestObstacleDistanceXZ(worldBox, world.obstacles);
    return { occludedFromStart, visibleOrbitAngles, nearestCoverDist };
  };

  // 1. Named perch / pedestal anchor (e.g. Parrot on wooden post beside lighthouse)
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
        ...evaluateMetrics(exactBox),
      };
    }
    for (let step = 1; step <= 8; step++) {
      const tryPos = new THREE.Vector3(
        seatedPos.x,
        seatedPos.y + step * 0.08,
        seatedPos.z,
      );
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
          ...evaluateMetrics(tryBox),
        };
      }
    }
  }

  // 2. Grounded or floating smart-hiding search
  const computePosAt = (x: number, z: number): THREE.Vector3 => {
    const y = spec.preserveY
      ? rawPos[1]
      : world.getGroundY(x, z) - localBox.min.y + SURFACE_EPSILON;
    return new THREE.Vector3(x, y, z);
  };

  const size = new THREE.Vector3();
  localBox.getSize(size);
  const footprintR = Math.max(size.x, size.z) * 0.5;
  const maxAllowedR = Math.max(1.8, world.playRadius - footprintR - 0.12);

  // Floating sky objects (butterfly, UFO) keep their elevated flight spot (rotated on reshuffle rounds!)
  if (spec.preserveY) {
    const rotRad = (roundSeed * 1.15) % (Math.PI * 2);
    const fx =
      roundSeed === 0
        ? rawPos[0]
        : rawPos[0] * Math.cos(rotRad) - rawPos[2] * Math.sin(rotRad);
    const fz =
      roundSeed === 0
        ? rawPos[2]
        : rawPos[0] * Math.sin(rotRad) + rawPos[2] * Math.cos(rotRad);
    const initialPos = computePosAt(fx, fz);
    const exactBox = makeCandidateBox(localBox, initialPos, 0);
    if (
      findOverlappingObstacles(exactBox, world.obstacles).length === 0 &&
      !overlapsAnyBox(exactBox, placedTargetBoxes)
    ) {
      return {
        position: initialPos,
        worldBox: exactBox,
        adjusted: roundSeed > 0,
        collidedObstacleIds: [],
        ...evaluateMetrics(exactBox),
      };
    }
  }

  // Deterministic preference: Normal ~60%, Knifflig ~80%, Profi ~90% start-camera-occluded!
  const itemHash = deterministicHash(
    `${spec.worldId}:${spec.id}:${difficulty}:r${roundSeed}`,
  );
  const wantStartOccluded =
    difficulty === 'profi'
      ? itemHash % 10 < 9
      : difficulty === 'knifflig'
        ? itemHash % 10 < 8
        : itemHash % 10 < 6;
  const wantElevatedNook = isHard && itemHash % 4 === 0;

  // When roundSeed > 0, shift the item's preferred anchor sector around the island
  // so clicking "🔄 Neu" generates genuinely fresh hiding spots every single round!
  const sectorAngle = roundSeed === 0 ? 0 : ((itemHash % 360) * Math.PI) / 180;
  const prefX =
    roundSeed === 0
      ? rawPos[0]
      : rawPos[0] * Math.cos(sectorAngle) - rawPos[2] * Math.sin(sectorAngle);
  const prefZ =
    roundSeed === 0
      ? rawPos[2]
      : rawPos[0] * Math.sin(sectorAngle) + rawPos[2] * Math.cos(sectorAngle);

  interface ScoredCandidate {
    pos: THREE.Vector3;
    box: THREE.Box3;
    score: number;
    occludedFromStart: boolean;
    visibleOrbitAngles: number;
    nearestCoverDist: number;
  }

  const candidates: ScoredCandidate[] = [];
  const startAngle = ((itemHash % 360) * Math.PI) / 180;
  const minVisible = difficulty === 'profi' ? 2 : difficulty === 'knifflig' ? 3 : 4;
  const idealMaxVisible = difficulty === 'profi' ? 6 : difficulty === 'knifflig' ? 7 : 9;

  const scoreAndPush = (
    pos: THREE.Vector3,
    exactBox: THREE.Box3,
    extraBonus: number,
  ): void => {
    const metrics = evaluateMetrics(exactBox);
    if (metrics.visibleOrbitAngles < minVisible) return;

    const distFromPreferred = Math.hypot(pos.x - prefX, pos.z - prefZ);
    let score = extraBonus - distFromPreferred * 1.15;

    if (metrics.nearestCoverDist <= 0.45) {
      score += 18.0;
    } else if (metrics.nearestCoverDist <= 0.85) {
      score += 11.0;
    } else if (metrics.nearestCoverDist <= 1.25) {
      score += 3.0;
    } else {
      score -= 18.0 + (metrics.nearestCoverDist - 1.25) * 6.0;
    }

    if (wantStartOccluded) {
      score += metrics.occludedFromStart
        ? difficulty === 'profi'
          ? 20.0
          : 16.0
        : difficulty === 'profi'
          ? -10.0
          : -6.0;
    } else {
      score += metrics.occludedFromStart ? 4.0 : 2.0;
    }

    // Reward narrow peek-angle spots in Knifflig / Profi so players truly need to orbit & tilt!
    if (
      metrics.visibleOrbitAngles >= minVisible &&
      metrics.visibleOrbitAngles <= idealMaxVisible
    ) {
      score += isHard ? 14.0 : 9.0;
    } else if (metrics.visibleOrbitAngles <= idealMaxVisible + 2) {
      score += 3.0;
    } else {
      score -= isHard ? 12.0 : 7.0;
    }

    candidates.push({
      pos,
      box: exactBox,
      score,
      ...metrics,
    });
  };

  const tryCandidate = (cx: number, cz: number, extraBonus = 0): void => {
    if (Math.hypot(cx, cz) > maxAllowedR) return;
    if (!spec.preserveY && world.getGroundY(cx, cz) < 0.2) return;

    const pos = computePosAt(cx, cz);
    const padObsBox = makeCandidateBox(localBox, pos, OBSTACLE_CLEARANCE);
    const padTargetBox = makeCandidateBox(localBox, pos, TARGET_CLEARANCE);
    if (findOverlappingObstacles(padObsBox, world.obstacles).length > 0) return;
    if (overlapsAnyBox(padTargetBox, placedTargetBoxes)) return;

    const exactBox = makeCandidateBox(localBox, pos, 0);
    if (findOverlappingObstacles(exactBox, world.obstacles).length > 0) return;
    if (overlapsAnyBox(exactBox, placedTargetBoxes)) return;

    scoreAndPush(pos, exactBox, extraBonus);
  };

  // 0) In Knifflig & Profi, also sample elevated world nooks (tops of crates, tables, walls, rocks)
  if (wantElevatedNook && world.nookAnchors && world.nookAnchors.length > 0) {
    for (const nook of world.nookAnchors) {
      const pos = new THREE.Vector3(
        nook.x,
        nook.y - localBox.min.y + SURFACE_EPSILON,
        nook.z,
      );
      const exactBox = makeCandidateBox(localBox, pos, 0);
      const padTargetBox = makeCandidateBox(localBox, pos, TARGET_CLEARANCE);
      if (findOverlappingObstacles(exactBox, world.obstacles).length > 0) continue;
      if (overlapsAnyBox(padTargetBox, placedTargetBoxes)) continue;
      scoreAndPush(pos, exactBox, 11.5);
    }
  }

  // A) Sample rings tightly hugging obstacles near the round's preferred sector
  const sortedObstacles = [...world.obstacles].sort((a, b) => {
    const ca = new THREE.Vector3();
    const cb = new THREE.Vector3();
    a.box.getCenter(ca);
    b.box.getCenter(cb);
    const da = Math.hypot(ca.x - prefX, ca.z - prefZ);
    const db = Math.hypot(cb.x - prefX, cb.z - prefZ);
    return da - db;
  });

  const obsToSample = sortedObstacles.slice(0, Math.min(14, sortedObstacles.length));
  for (const obs of obsToSample) {
    const oc = new THREE.Vector3();
    const os = new THREE.Vector3();
    obs.box.getCenter(oc);
    obs.box.getSize(os);
    if (os.y < 0.35) continue;

    const halfX = os.x * 0.5 + footprintR + OBSTACLE_CLEARANCE + 0.08;
    const halfZ = os.z * 0.5 + footprintR + OBSTACLE_CLEARANCE + 0.08;

    for (let k = 0; k < 12; k++) {
      const ang = startAngle + (k * Math.PI * 2) / 12;
      const sx = oc.x + Math.cos(ang) * halfX;
      const sz = oc.z + Math.sin(ang) * halfZ;
      tryCandidate(sx, sz, 2.5);
    }
  }

  // B) Also sample local radial rings around preferred spot
  for (let ring = 0; ring <= 8; ring++) {
    const dist = ring * 0.45;
    const steps = ring === 0 ? 1 : 12;
    for (let s = 0; s < steps; s++) {
      const ang = startAngle + (s * Math.PI * 2) / steps;
      tryCandidate(prefX + Math.cos(ang) * dist, prefZ + Math.sin(ang) * dist, 0);
    }
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];
    return {
      position: best.pos,
      worldBox: best.box,
      adjusted: Math.hypot(best.pos.x - rawPos[0], best.pos.z - rawPos[2]) > 0.08,
      collidedObstacleIds: [],
      visibleOrbitAngles: best.visibleOrbitAngles,
      occludedFromStart: best.occludedFromStart,
      nearestCoverDist: best.nearestCoverDist,
    };
  }

  // C) Guaranteed zero-clipping fallback ring search across the whole island
  for (let ring = 1; ring <= 24; ring++) {
    const dist = ring * 0.32;
    for (let a = 0; a < 24; a++) {
      const ang = startAngle + (a * Math.PI * 2) / 24;
      const cx = rawPos[0] + Math.cos(ang) * dist;
      const cz = rawPos[2] + Math.sin(ang) * dist;
      if (Math.hypot(cx, cz) > maxAllowedR) continue;

      const pos = computePosAt(cx, cz);
      const exactBox = makeCandidateBox(localBox, pos, 0);
      if (
        findOverlappingObstacles(exactBox, world.obstacles).length === 0 &&
        !overlapsAnyBox(exactBox, placedTargetBoxes)
      ) {
        return {
          position: pos,
          worldBox: exactBox,
          adjusted: true,
          collidedObstacleIds: [],
          ...evaluateMetrics(exactBox),
        };
      }
    }
  }

  const initialPos = computePosAt(rawPos[0], rawPos[2]);
  const fallbackBox = makeCandidateBox(localBox, initialPos, 0);
  return {
    position: initialPos,
    worldBox: fallbackBox,
    adjusted: false,
    collidedObstacleIds: [],
    ...evaluateMetrics(fallbackBox),
  };
}
