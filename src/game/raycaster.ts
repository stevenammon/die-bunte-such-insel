import * as THREE from 'three';
import type { ActiveTarget, Difficulty } from '../types/game';

const SHARED_HIT_GEO = new THREE.SphereGeometry(1, 14, 10);
const SHARED_HIT_MAT = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

const SHARED_RING_GEO = new THREE.RingGeometry(0.42, 0.56, 32);
const SHARED_BEACON_GEO = new THREE.CylinderGeometry(0.14, 0.34, 5.2, 16, 1, true);

export function createHitSphere(
  localBox: THREE.Box3,
  difficulty: Difficulty,
  customRadius?: number,
): THREE.Mesh {
  const sphere = new THREE.Sphere();
  localBox.getBoundingSphere(sphere);
  const baseRadius = customRadius ?? Math.max(0.55, sphere.radius * 1.15);
  const diffScale = difficulty === 'normal' ? 1.28 : 1.02;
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
 * Tall shimmering golden light pillar used for Knifflig Stage-1 hints so players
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
  getWorldGroup: () => THREE.Object3D | null;
  isInputBlocked: () => boolean;
  onTargetPick: (target: ActiveTarget, clientX: number, clientY: number) => void;
  onPropPick?: (obstacleId: string, propRoot: THREE.Object3D, point: THREE.Vector3) => void;
  onEmptyDoubleTap?: () => void;
}

/**
 * Reliable getBoundingClientRect()-based pointer picker with drag-vs-tap filtering,
 * interactive world-prop tapping, and empty-space double-tap camera reset.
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
    this.downPos = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerId: e.pointerId,
    };
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    if (!this.downPos || this.downPos.pointerId !== e.pointerId) return;
    const start = this.downPos;
    this.downPos = null;

    if (this.opts.isInputBlocked()) return;

    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    const elapsed = performance.now() - start.time;
    if (dist > 14 || elapsed > 550) return;

    const picked = this.pickAtClientCoords(e.clientX, e.clientY);
    if (picked) {
      this.opts.onTargetPick(picked, e.clientX, e.clientY);
      return;
    }

    // Check if the player tapped an interactive decorative world prop (cannon, lighthouse, tree, etc.)
    const propHit = this.pickWorldPropAtClientCoords(e.clientX, e.clientY);
    if (propHit) {
      this.opts.onPropPick?.(propHit.id, propHit.root, propHit.point);
      return;
    }

    // Double-tap on empty ocean/sky resets the camera smoothly to overview
    const now = performance.now();
    if (now - this.lastEmptyTapTime < 360) {
      this.lastEmptyTapTime = 0;
      this.opts.onEmptyDoubleTap?.();
    } else {
      this.lastEmptyTapTime = now;
    }
  };

  private readonly handlePointerCancel = (): void => {
    this.downPos = null;
  };

  constructor(opts: TargetPickerOptions) {
    this.opts = opts;
    opts.domElement.addEventListener('pointerdown', this.handlePointerDown);
    opts.domElement.addEventListener('pointerup', this.handlePointerUp);
    opts.domElement.addEventListener('pointercancel', this.handlePointerCancel);
  }

  private setRayFromClient(clientX: number, clientY: number): boolean {
    const rect = this.opts.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.opts.camera);
    return true;
  }

  pickAtClientCoords(clientX: number, clientY: number): ActiveTarget | null {
    if (!this.setRayFromClient(clientX, clientY)) return null;

    const targets = this.opts.getTargets().filter((t) => !t.found);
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
    const props = worldGroup.children.filter((c) => c.name.startsWith('obs-'));
    if (props.length === 0) return null;

    const hits = this.raycaster.intersectObjects(props, true);
    if (hits.length === 0) return null;

    let cur: THREE.Object3D | null = hits[0].object;
    while (cur && cur.parent !== worldGroup) {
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
    this.opts.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.opts.domElement.removeEventListener(
      'pointercancel',
      this.handlePointerCancel,
    );
  }
}
