import * as THREE from 'three';
import type {
  ActiveTarget,
  BonusTarget,
  ChainPuzzle,
  Difficulty,
  DigMound,
  InteractiveHideout,
} from '../types/game';

const SHARED_HIT_GEO = new THREE.SphereGeometry(1, 14, 10);
const SHARED_HIT_MAT = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

const SHARED_RING_GEO = new THREE.RingGeometry(0.42, 0.56, 32);
const SHARED_BEACON_GEO = new THREE.CylinderGeometry(0.14, 0.34, 5.2, 16, 1, true);
const WATER_TAP_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.08);

export function createHitSphere(
  localBox: THREE.Box3,
  difficulty: Difficulty,
  customRadius?: number,
): THREE.Mesh {
  const sphere = new THREE.Sphere();
  localBox.getBoundingSphere(sphere);
  const baseRadius = customRadius ?? Math.max(0.55, sphere.radius * 1.15);
  const diffScale =
    difficulty === 'normal' ? 1.28 : difficulty === 'knifflig' ? 1.02 : 0.9;
  const finalRadius = baseRadius * diffScale;

  const mesh = new THREE.Mesh(SHARED_HIT_GEO, SHARED_HIT_MAT);
  mesh.scale.setScalar(finalRadius);
  mesh.position.copy(sphere.center);
  // Layer 1 keeps hit-spheres completely invisible to GTAOPass & main camera while raycasting them on Layer 1
  mesh.layers.set(1);
  mesh.renderOrder = 10;
  return mesh;
}

export function createHintRing(localBox: THREE.Box3): THREE.Mesh {
  const size = new THREE.Vector3();
  localBox.getSize(size);
  const radiusScale = Math.max(0.9, Math.max(size.x, size.z) * 1.1);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(SHARED_RING_GEO, mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = localBox.min.y + 0.04;
  ring.scale.setScalar(radiusScale);
  ring.visible = false;
  return ring;
}

/**
 * Tall shimmering golden light pillar used for Knifflig/Profi hints so players
 * spot the neighborhood from afar as they orbit the 3D world.
 */
export function createHintBeacon(localBox: THREE.Box3): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beacon = new THREE.Mesh(SHARED_BEACON_GEO, mat);
  beacon.position.y = localBox.min.y + 2.6;
  beacon.visible = false;
  return beacon;
}

export interface TargetPickerOptions {
  domElement: HTMLElement;
  camera: THREE.Camera;
  getTargets: () => readonly ActiveTarget[];
  getHideouts?: () => readonly InteractiveHideout[];
  getDigMounds?: () => readonly DigMound[];
  getChainPuzzle?: () => ChainPuzzle | null;
  getBonusTarget?: () => BonusTarget | null;
  getWorldGroup: () => THREE.Object3D | null;
  isInputBlocked: () => boolean;
  onTargetPick: (target: ActiveTarget, clientX: number, clientY: number) => void;
  onHideoutPick?: (hideout: InteractiveHideout, clientX: number, clientY: number) => void;
  onDigMoundPick?: (mound: DigMound, clientX: number, clientY: number) => void;
  onChainTriggerPick?: (puzzle: ChainPuzzle, clientX: number, clientY: number) => void;
  onBonusPick?: (bonus: BonusTarget, clientX: number, clientY: number) => void;
  onPropPick?: (obstacleId: string, propRoot: THREE.Object3D, point: THREE.Vector3) => void;
  onWaterTap?: (point: THREE.Vector3) => void;
  onSkyTap?: (point: THREE.Vector3) => void;
  onEmptyDoubleTap?: () => void;
  onPointerMoveNdc?: (ndcX: number, ndcY: number) => void;
}

/**
 * Reliable getBoundingClientRect()-based pointer picker with drag-vs-tap filtering,
 * 3-tap dig mounds, cause-and-effect chain triggers, interactive hideout opening,
 * secret bonus egg discovery, world-prop tapping, ocean/sky playful surprises,
 * night-flashlight tracking, and empty-space double-tap camera reset.
 */
export class TargetPicker {
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly opts: TargetPickerOptions;
  private downPos: { x: number; y: number; time: number; pointerId: number } | null =
    null;
  private lastEmptyTapTime = 0;

  private readonly handlePointerDown = (e: PointerEvent): void => {
    if (this.opts.isInputBlocked()) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.updatePointerNdc(e.clientX, e.clientY);
    this.downPos = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerId: e.pointerId,
    };
  };

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (this.opts.isInputBlocked()) return;
    this.updatePointerNdc(e.clientX, e.clientY);
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    if (!this.downPos || this.downPos.pointerId !== e.pointerId) return;
    const start = this.downPos;
    this.downPos = null;

    if (this.opts.isInputBlocked()) return;

    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    const elapsed = performance.now() - start.time;
    if (dist > 14 || elapsed > 550) return;

    // 1. Check 3-tap Dig Mounds first
    const mound = this.pickDigMoundAtClientCoords(e.clientX, e.clientY);
    if (mound) {
      this.opts.onDigMoundPick?.(mound, e.clientX, e.clientY);
      return;
    }

    // 2. Check active cause-and-effect Chain Puzzle trigger landmark
    const chain = this.pickChainTriggerAtClientCoords(e.clientX, e.clientY);
    if (chain) {
      this.opts.onChainTriggerPick?.(chain, e.clientX, e.clientY);
      return;
    }

    // 3. Check closed interactive hideouts (must open them before picking the concealed item!)
    const hideout = this.pickHideoutAtClientCoords(e.clientX, e.clientY);
    if (hideout) {
      this.opts.onHideoutPick?.(hideout, e.clientX, e.clientY);
      return;
    }

    // 4. Check the secret Golden Surprise Egg bonus target
    const bonus = this.pickBonusAtClientCoords(e.clientX, e.clientY);
    if (bonus) {
      this.opts.onBonusPick?.(bonus, e.clientX, e.clientY);
      return;
    }

    // 5. Check visible unfound hidden objects
    const picked = this.pickAtClientCoords(e.clientX, e.clientY);
    if (picked) {
      this.opts.onTargetPick(picked, e.clientX, e.clientY);
      return;
    }

    // 6. Check decorative world props & decoys
    const propHit = this.pickWorldPropAtClientCoords(e.clientX, e.clientY);
    if (propHit) {
      this.opts.onPropPick?.(propHit.id, propHit.root, propHit.point);
      return;
    }

    // 7. Double-tap on empty ocean/sky resets the camera smoothly to overview;
    //    single tap triggers a playful leaping dolphin (ocean) or pastel stardust (sky)!
    const now = performance.now();
    if (now - this.lastEmptyTapTime < 360) {
      this.lastEmptyTapTime = 0;
      this.opts.onEmptyDoubleTap?.();
      return;
    }
    this.lastEmptyTapTime = now;

    if (this.setRayFromClient(e.clientX, e.clientY)) {
      const hitPt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(WATER_TAP_PLANE, hitPt)) {
        const r = Math.hypot(hitPt.x, hitPt.z);
        if (r > 7.8 && r < 28) {
          this.opts.onWaterTap?.(hitPt);
          return;
        }
      }
      if (this.raycaster.ray.direction.y > 0.02) {
        const skyPt = this.raycaster.ray.origin
          .clone()
          .addScaledVector(this.raycaster.ray.direction, 16);
        this.opts.onSkyTap?.(skyPt);
      }
    }
  };

  private readonly handlePointerCancel = (): void => {
    this.downPos = null;
  };

  constructor(opts: TargetPickerOptions) {
    this.opts = opts;
    opts.domElement.addEventListener('pointerdown', this.handlePointerDown);
    opts.domElement.addEventListener('pointermove', this.handlePointerMove);
    opts.domElement.addEventListener('pointerup', this.handlePointerUp);
    opts.domElement.addEventListener('pointercancel', this.handlePointerCancel);
  }

  private updatePointerNdc(clientX: number, clientY: number): void {
    if (!this.opts.onPointerMoveNdc) return;
    const rect = this.opts.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.opts.onPointerMoveNdc(nx, ny);
  }

  private setRayFromClient(clientX: number, clientY: number): boolean {
    const rect = this.opts.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.opts.camera);
    return true;
  }

  private pickDigMoundAtClientCoords(
    clientX: number,
    clientY: number,
  ): DigMound | null {
    const mounds = this.opts.getDigMounds?.().filter((m) => !m.cleared) ?? [];
    if (mounds.length === 0 || !this.setRayFromClient(clientX, clientY)) return null;

    this.raycaster.layers.set(1);
    const spheres = mounds.map((m) => m.hitSphere);
    const hits = this.raycaster.intersectObjects(spheres, false);
    if (hits.length > 0) {
      const match = mounds.find((m) => m.hitSphere === hits[0].object);
      if (match) return match;
    }
    return null;
  }

  private pickChainTriggerAtClientCoords(
    clientX: number,
    clientY: number,
  ): ChainPuzzle | null {
    const puzzle = this.opts.getChainPuzzle?.();
    if (!puzzle || puzzle.triggered || !this.setRayFromClient(clientX, clientY)) {
      return null;
    }
    this.raycaster.layers.set(1);
    const hits = this.raycaster.intersectObject(puzzle.triggerHitSphere, false);
    return hits.length > 0 ? puzzle : null;
  }

  private pickHideoutAtClientCoords(
    clientX: number,
    clientY: number,
  ): InteractiveHideout | null {
    const hideouts = this.opts.getHideouts?.().filter((h) => !h.opened) ?? [];
    if (hideouts.length === 0 || !this.setRayFromClient(clientX, clientY)) return null;

    this.raycaster.layers.set(1);
    const spheres = hideouts.map((h) => h.hitSphere);
    const hits = this.raycaster.intersectObjects(spheres, false);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const found = hideouts.find((h) => h.hitSphere === hitObj);
      if (found) return found;
    }

    // Fallback: direct geometry hit on closed hideouts
    this.raycaster.layers.set(0);
    const roots = hideouts.map((h) => h.root);
    const geoHits = this.raycaster.intersectObjects(roots, true);
    if (geoHits.length > 0) {
      let cur: THREE.Object3D | null = geoHits[0].object;
      while (cur) {
        const match = hideouts.find((h) => h.root === cur);
        if (match) return match;
        cur = cur.parent;
      }
    }
    return null;
  }

  private pickBonusAtClientCoords(
    clientX: number,
    clientY: number,
  ): BonusTarget | null {
    const bonus = this.opts.getBonusTarget?.();
    if (!bonus || bonus.found || !this.setRayFromClient(clientX, clientY)) {
      return null;
    }
    this.raycaster.layers.set(1);
    if (this.raycaster.intersectObject(bonus.hitSphere, false).length > 0) {
      return bonus;
    }
    this.raycaster.layers.set(0);
    if (this.raycaster.intersectObject(bonus.root, true).length > 0) {
      return bonus;
    }
    return null;
  }

  pickAtClientCoords(clientX: number, clientY: number): ActiveTarget | null {
    if (!this.setRayFromClient(clientX, clientY)) return null;

    // Only pick unfound targets that are NOT concealed inside a hideout, dig mound, or chain puzzle
    const targets = this.opts
      .getTargets()
      .filter(
        (t) =>
          !t.found &&
          t.hiddenInHideoutId === null &&
          t.hiddenInDigMoundId === null &&
          !t.lockedByChainPuzzle,
      );
    if (targets.length === 0) return null;

    const hitSpheres = targets.map((t) => t.hitSphere);
    this.raycaster.layers.set(1);
    const sphereHits = this.raycaster.intersectObjects(hitSpheres, false);
    if (sphereHits.length > 0) {
      const hitObj = sphereHits[0].object;
      const target = targets.find((t) => t.hitSphere === hitObj);
      if (target) return target;
    }

    // Fallback: direct visual geometry hit on default layer 0
    this.raycaster.layers.set(0);
    const visuals = targets.map((t) => t.visual);
    const visualHits = this.raycaster.intersectObjects(visuals, true);
    if (visualHits.length > 0) {
      let cur: THREE.Object3D | null = visualHits[0].object;
      while (cur) {
        const target = targets.find((t) => t.visual === cur || t.root === cur);
        if (target) return target;
        cur = cur.parent;
      }
    }
    return null;
  }

  private pickWorldPropAtClientCoords(
    clientX: number,
    clientY: number,
  ): { id: string; root: THREE.Object3D; point: THREE.Vector3 } | null {
    const worldGroup = this.opts.getWorldGroup();
    if (!worldGroup || !this.setRayFromClient(clientX, clientY)) return null;

    this.raycaster.layers.set(0);
    const props = worldGroup.children.filter(
      (c) => c.name.startsWith('obs-') || c.name === 'world-decoys',
    );
    if (props.length === 0) return null;

    const hits = this.raycaster.intersectObjects(props, true);
    if (hits.length === 0) return null;

    let cur: THREE.Object3D | null = hits[0].object;
    while (cur && cur.parent !== worldGroup) {
      if (cur.name.startsWith('decoy-')) {
        return { id: cur.name, root: cur, point: hits[0].point.clone() };
      }
      cur = cur.parent;
    }
    if (cur && cur.name.startsWith('obs-')) {
      return {
        id: cur.name.slice(4),
        root: cur,
        point: hits[0].point.clone(),
      };
    }
    return null;
  }

  dispose(): void {
    this.opts.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.opts.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.opts.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.opts.domElement.removeEventListener(
      'pointercancel',
      this.handlePointerCancel,
    );
  }
}
