import type * as THREE from 'three';

export type WorldId =
  | 'island'
  | 'pirate'
  | 'forest'
  | 'space'
  | 'alps'
  | 'castle';

export type Difficulty = 'normal' | 'knifflig';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export interface HiddenObjectSpec {
  id: string;
  name: string;
  emoji: string;
  worldId: WorldId;
  /** Preferred world position in Normal mode */
  pos: [number, number, number];
  /** Optional trickier position in Knifflig mode */
  kniffligPos?: [number, number, number];
  /** Optional Y rotation in radians */
  rotY?: number;
  /** Optional visual scale multiplier (default 1) */
  scale?: number;
  /** Optional named perch/pedestal anchor provided by the world (e.g. 'parrot-post') */
  anchorId?: string;
  /** Allow floating objects (e.g. stars, UFOs) to keep their exact Y height */
  preserveY?: boolean;
  /** Optional gentle floating amplitude */
  floatAmp?: number;
  /** Optional custom hit sphere radius (before difficulty scaling) */
  hitRadius?: number;
}

export interface WorldConfig {
  id: WorldId;
  emoji: string;
  name: string;
  skyColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  ambientColor: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  items: HiddenObjectSpec[];
}

export interface WorldObstacle {
  id: string;
  box: THREE.Box3;
}

export interface BuiltWorld {
  id: WorldId;
  group: THREE.Group;
  obstacles: WorldObstacle[];
  /** Named perch spots (top-center world coordinates) like a wooden post beside the lighthouse */
  anchors: Record<string, THREE.Vector3>;
  /** Deterministic ground height lookup at (x, z) */
  getGroundY: (x: number, z: number) => number;
  /** Safe walkable radius for keeping anti-clipped items on the world platform */
  playRadius: number;
  /** Per-frame world animation hook */
  update: (elapsed: number, dt: number) => void;
}

export interface ActiveTarget {
  spec: HiddenObjectSpec;
  root: THREE.Group;
  visual: THREE.Object3D;
  hitSphere: THREE.Mesh;
  hintRing: THREE.Mesh;
  hintBeacon: THREE.Mesh;
  found: boolean;
  foundAnim: number;
  baseY: number;
  baseRotY: number;
  placedPos: THREE.Vector3;
  worldBox: THREE.Box3;
}

export interface AssetManifestEntry {
  url: string;
  targetSize?: number;
  rotY?: number;
  yOffset?: number;
}
