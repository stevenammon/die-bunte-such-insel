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

export function createHitSphere(
  localBox: THREE.Box3,
  difficulty: Difficulty,
  customRadius?: number,
): THREE.Mesh {
  const sphere = new THREE.Sphere();
  localBox.getBoundingSphere(sphere);
  const baseRadius = customRadius ?? Math.max(0.55, sphere.radius * 1.15);
  const diffScale = difficulty === 'normal' ? 1.28 : 0.96;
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

export interface TargetPickerOptions {
  domElement: HTMLElement;
  camera: THREE.Camera;
  getTargets: () => readonly ActiveTarget[];
  isInputBlocked: () => boolean;
  onTargetPick: (target: ActiveTarget, clientX: number, clientY: number) => void;
}

/**
 * Reliable getBoundingClientRect()-based pointer picker with drag-vs-tap filtering.
 */
export class TargetPicker {
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly opts: TargetPickerOptions;
  private downPos: { x: number; y: number; time: number; pointerId: number } | null =
    null;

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
    // Allow slight finger wobble for a 4-year-old tapping a screen
    if (dist > 14 || elapsed > 550) return;

    const picked = this.pickAtClientCoords(e.clientX, e.clientY);
    if (picked) {
      this.opts.onTargetPick(picked, e.clientX, e.clientY);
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

  pickAtClientCoords(clientX: number, clientY: number): ActiveTarget | null {
    const rect = this.opts.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.ndc, this.opts.camera);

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

  dispose(): void {
    this.opts.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.opts.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.opts.domElement.removeEventListener(
      'pointercancel',
      this.handlePointerCancel,
    );
  }
}
