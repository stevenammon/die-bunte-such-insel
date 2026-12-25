import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface CameraFlyGoal {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private flyGoal: CameraFlyGoal | null = null;
  private defaultPos = new THREE.Vector3(0, 12, 17);
  private defaultTarget = new THREE.Vector3(0, 0.9, 0);

  constructor(domElement: HTMLElement, aspect: number) {
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.2, 140);
    this.camera.position.set(0, 12, 17);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 26;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.12;
    this.controls.rotateSpeed = 0.8;
    this.controls.zoomSpeed = 0.9;
    this.controls.target.set(0, 0.8, 0);

    // Cancel hint camera flight as soon as the player grabs the camera
    this.controls.addEventListener('start', () => {
      this.flyGoal = null;
    });
  }

  setView(
    pos: [number, number, number],
    target: [number, number, number],
  ): void {
    this.flyGoal = null;
    this.defaultPos.set(pos[0], pos[1], pos[2]);
    this.defaultTarget.set(target[0], target[1], target[2]);
    this.camera.position.copy(this.defaultPos);
    this.controls.target.copy(this.defaultTarget);
    this.controls.update();
  }

  /**
   * Smoothly glides the camera back to the level's comfortable overview angle.
   */
  resetToDefault(duration = 0.72): void {
    this.flyGoal = {
      startPos: this.camera.position.clone(),
      endPos: this.defaultPos.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: this.defaultTarget.clone(),
      elapsed: 0,
      duration,
    };
  }

  /**
   * Smoothly flies the camera to frame a hidden target object during a Hint.
   */
  flyToTarget(targetPos: THREE.Vector3, duration = 0.95): void {
    const radial = new THREE.Vector3(targetPos.x, 0, targetPos.z);
    if (radial.lengthSq() < 0.25) {
      radial.set(0.6, 0, 1);
    }
    radial.normalize();

    const endPos = new THREE.Vector3(
      targetPos.x + radial.x * 5.8,
      Math.max(3.6, targetPos.y + 3.4),
      targetPos.z + radial.z * 5.8,
    );
    const endTarget = new THREE.Vector3(
      targetPos.x,
      targetPos.y + 0.45,
      targetPos.z,
    );

    this.flyGoal = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      elapsed: 0,
      duration,
    };
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number): void {
    if (this.flyGoal) {
      this.flyGoal.elapsed += dt;
      const t = Math.min(1, this.flyGoal.elapsed / this.flyGoal.duration);
      // Smooth cubic ease-in-out
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.camera.position.lerpVectors(
        this.flyGoal.startPos,
        this.flyGoal.endPos,
        ease,
      );
      this.controls.target.lerpVectors(
        this.flyGoal.startTarget,
        this.flyGoal.endTarget,
        ease,
      );
      if (t >= 1) {
        this.flyGoal = null;
      }
    }
    this.controls.update();
  }

  dispose(): void {
    this.controls.dispose();
  }
}
