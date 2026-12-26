import type * as THREE from 'three';

export type WorldId =
  | 'island'
  | 'pirate'
  | 'forest'
  | 'space'
  | 'alps'
  | 'castle'
  | 'dino'
  | 'reef'
  | 'farm';

export type Difficulty = 'normal' | 'knifflig' | 'profi';

export type GameMode = 'classic' | 'quatsch' | 'blitz' | 'safari';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type HideoutKind =
  | 'bush'
  | 'crate'
  | 'barrel'
  | 'pod'
  | 'snow_bush'
  | 'haystack'
  | 'clam';

export type DigMoundKind = 'sand' | 'snow' | 'leaves' | 'bubble' | 'energy';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface AudioSettings {
  musicVol: number;
  voiceVol: number;
  sfxVol: number;
  profiSoundHints: boolean;
  tiltShiftEnabled?: boolean;
  graphicsQuality?: GraphicsQuality;
}

export interface BonusTarget {
  worldId: WorldId;
  root: THREE.Group;
  hitSphere: THREE.Mesh;
  found: boolean;
  foundAnim: number;
  baseY: number;
  placedPos: THREE.Vector3;
}

export interface HiddenObjectSpec {
  id: string;
  name: string;
  emoji: string;
  worldId: WorldId;
  /** Preferred world position in Normal mode */
  pos: [number, number, number];
  /** Optional trickier position in Knifflig / Profi mode */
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
  /** True when spawned as an out-of-place silly item in Quatsch-Modus */
  isQuatsch?: boolean;
  /** Hilarious German quip when discovered in Quatsch-Modus */
  quatschQuip?: string;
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
  /** Optional elevated/tucked hiding nooks (under tables, ledges, benches) for tricky placement */
  nookAnchors?: THREE.Vector3[];
  /** Deterministic ground height lookup at (x, z) */
  getGroundY: (x: number, z: number) => number;
  /** Safe walkable radius for keeping anti-clipped items on the world platform */
  playRadius: number;
  /** Per-frame world animation hook */
  update: (elapsed: number, dt: number) => void;
}

export interface InteractiveHideout {
  id: string;
  kind: HideoutKind;
  label: string;
  targetId: string;
  root: THREE.Group;
  /** Lid mesh/group (hinge opens on X) or foliage tufts that part open */
  movingParts: THREE.Object3D[];
  hitSphere: THREE.Mesh;
  opened: boolean;
  /** 0 = closed, 0..1 = opening animation progress */
  openAnim: number;
  basePos: THREE.Vector3;
  wigglePhase: number;
}

export interface DigMound {
  id: string;
  kind: DigMoundKind;
  label: string;
  actionVerb: string;
  targetId: string;
  root: THREE.Group;
  moundMesh: THREE.Object3D;
  hitSphere: THREE.Mesh;
  tapsRemaining: number;
  maxTaps: number;
  cleared: boolean;
  shakeTimer: number;
  basePos: THREE.Vector3;
}

export interface ChainPuzzle {
  id: string;
  worldId: WorldId;
  triggerObstacleId: string;
  triggerLabel: string;
  actionToast: string;
  hintText: string;
  targetId: string;
  triggerPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  triggerRing: THREE.Mesh;
  triggerHitSphere: THREE.Mesh;
  projectile: THREE.Mesh | null;
  projectileColor: number;
  triggered: boolean;
  animProgress: number;
  completed: boolean;
}

export interface RunawayState {
  waypoints: THREE.Vector3[];
  currentIdx: number;
  waitTimer: number;
  hopping: boolean;
  hopProgress: number;
  hopStart: THREE.Vector3;
  hopEnd: THREE.Vector3;
  /** Accumulated leg-stride / wingbeat cycle phase in radians */
  walkPhase: number;
  /** Smooth 0..1 locomotion blend driving GPU leg-stride shaders */
  walkBlend: number;
  /** Cooldown for soft hoof/footstep dust puffs while walking */
  dustTimer: number;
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
  /** Pop-out reveal animation (0..1) when freed from an interactive hideout / mound / chain */
  revealAnim: number;
  /** Non-null while concealed inside a closed InteractiveHideout */
  hiddenInHideoutId: string | null;
  /** Non-null while buried under a 3-tap DigMound */
  hiddenInDigMoundId: string | null;
  /** True while waiting for the world's cause-and-effect ChainPuzzle trigger */
  lockedByChainPuzzle: boolean;
  /** Optional playful runaway movement state (walks, waddles, swims, or flies between safe spots!) */
  runaway: RunawayState | null;
  /** Optional GPU vertex-shader handle for leg-stride, wing-flap, or swim animation */
  creatureShader?: {
    update: (elapsed: number, walkPhase?: number, walkActive?: number) => void;
  } | null;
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
