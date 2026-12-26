import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  createDeepSpaceNebulaDome,
  createNightStarDome,
  createPhysicalSky,
  getSkyPresetForTime,
  tryLoadHdriEnvironment,
} from '../graphics/atmosphere';
import {
  createAmbientWorldParticles,
  createCinematicGradingPass,
  type AmbientParticleField,
} from '../graphics/cinematicPost';
import {
  attachCreatureShader,
  clearGlobalCreatureShaders,
  updateGlobalCreatureShaders,
  type CreatureShaderOptions,
} from '../graphics/creatureShaders';
import {
  createGoldenSunShafts,
  type SunShaftController,
} from '../graphics/livingDetails';
import {
  getActiveGraphicsQuality,
  setActiveGraphicsQuality,
} from '../graphics/performanceProfile';
import {
  createContactShadowMesh,
  updateRealisticShaders,
} from '../graphics/realisticShaders';
import { batchObjectMeshes } from '../graphics/staticBatcher';
import type {
  ActiveTarget,
  BonusTarget,
  BuiltWorld,
  ChainPuzzle,
  Difficulty,
  DigMound,
  GameMode,
  GraphicsQuality,
  InteractiveHideout,
  TimeOfDay,
  WorldConfig,
  WorldId,
} from '../types/game';
import type { RadarTemperature } from '../ui/hud';
import { buildWorld } from '../worlds';
import {
  createInteractiveHideout,
  getHideoutCountForDifficulty,
} from '../worlds/shared/hideouts';
import { setPropUpgradeShadowListener } from '../worlds/shared/propAssets';
import {
  createGoldenBonusEgg,
  createObjectMesh,
  tryUpgradeWithGltf,
} from '../objects';
import { measureLocalBox, resolveSafePlacement } from './antiClipping';
import { CameraRig } from './cameraRig';
import { CHAIN_PUZZLE_SPECS, RUNAWAY_IDS_BY_WORLD } from './gameModes';
import {
  createChainPuzzle,
  createDigMound,
  createLeapingDolphinMesh,
} from './puzzles';
import {
  createHintBeacon,
  createHintRing,
  createHitSphere,
  TargetPicker,
} from './raycaster';

export type HintFocusMode = 'radar' | 'beacon' | 'fly';

export interface EngineCallbacks {
  isInputBlocked: () => boolean;
  onTargetFound: (target: ActiveTarget, clientX: number, clientY: number) => void;
  onBonusFound?: (worldId: WorldConfig['id'], clientX: number, clientY: number) => void;
  onHideoutOpened?: (hideout: InteractiveHideout) => void;
  onDigMoundTapped?: (mound: DigMound) => void;
  onChainPuzzleTriggered?: (puzzle: ChainPuzzle) => void;
  onRunawayHop?: () => void;
  onWaterSurprise?: () => void;
  onSkySurprise?: () => void;
  onPropTapped?: (obstacleId: string) => void;
  onCameraReset?: () => void;
  onRadarUpdate?: (temp: RadarTemperature | null, text: string) => void;
}

interface PropWobble {
  obj: THREE.Object3D;
  baseScale: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  isSmoke: boolean;
}

interface LeapingDolphin {
  mesh: THREE.Group;
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  progress: number;
}

const WATER_SURPRISE_WORLDS = new Set<WorldId>(['island', 'pirate', 'castle', 'reef']);

const ANIMATED_ANIMAL_IDS = new Set([
  'duck',
  'dino',
  'teddy',
  'parrot',
  'crab',
  'owl',
  'fox',
  'frog',
  'unicorn',
  'snail',
  'astronaut',
  'alien',
  'robot',
  'penguin',
  'polarbear',
  'reindeer',
  'dragon',
  'horse',
  'trex',
  'triceratops',
  'clownfish',
  'seahorse',
  'octopus',
  'turtle',
  'jellyfish',
  'cow',
  'pig',
  'sheep',
  'chicken',
]);

type AnimalGait = 'trot' | 'waddle' | 'hop' | 'swim' | 'fly' | 'hover' | 'scuttle';

interface AnimalLocomotionProfile {
  gait: AnimalGait;
  shader: CreatureShaderOptions | null;
  speed: number;
  strideFreq: number;
}

const QUADRUPED_IDS = new Set([
  'pig',
  'horse',
  'reindeer',
  'fox',
  'dino',
  'triceratops',
  'cow',
  'sheep',
  'unicorn',
  'polarbear',
]);
const WADDLER_IDS = new Set(['chicken', 'penguin', 'duck', 'trex', 'alien', 'astronaut', 'robot', 'teddy']);
const SWIMMER_IDS = new Set(['clownfish', 'turtle', 'seahorse', 'octopus', 'jellyfish']);
const FLYER_IDS = new Set(['parrot', 'dragon', 'owl']);

function getAnimalLocomotion(id: string): AnimalLocomotionProfile {
  if (id === 'frog') {
    return {
      gait: 'hop',
      shader: { mode: 'quadruped_walk', amp: 0.26, legHeightRatio: 0.48 },
      speed: 1.55,
      strideFreq: 9.5,
    };
  }
  if (id === 'crab') {
    return {
      gait: 'scuttle',
      shader: { mode: 'crab_scuttle', amp: 0.16 },
      speed: 1.35,
      strideFreq: 13.0,
    };
  }
  if (id === 'ufo') {
    return { gait: 'hover', shader: null, speed: 1.85, strideFreq: 4.0 };
  }
  if (FLYER_IDS.has(id)) {
    return {
      gait: 'fly',
      shader: { mode: 'wing_flap', freq: 6.4, amp: 0.36, torsoWidthRatio: 0.18 },
      speed: 1.9,
      strideFreq: 7.5,
    };
  }
  if (SWIMMER_IDS.has(id)) {
    return {
      gait: 'swim',
      shader: { mode: 'fish_swim', freq: 7.2, amp: 0.16 },
      speed: 1.45,
      strideFreq: 7.5,
    };
  }
  if (WADDLER_IDS.has(id)) {
    return {
      gait: 'waddle',
      shader: { mode: 'biped_walk', amp: 0.24, legHeightRatio: 0.42 },
      speed: 1.25,
      strideFreq: 11.0,
    };
  }
  if (QUADRUPED_IDS.has(id)) {
    return {
      gait: 'trot',
      shader: { mode: 'quadruped_walk', amp: 0.25, legHeightRatio: 0.44 },
      speed: 1.45,
      strideFreq: 11.5,
    };
  }
  return { gait: 'trot', shader: null, speed: 1.35, strideFreq: 9.0 };
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

const SPINNING_TREASURE_IDS = new Set([
  'star',
  'goldcoin',
  'wand',
  'ufo',
  'saturn',
  'crystal',
  'snowflake',
  'crown',
  'butterfly',
  'volcanogem',
  'amber',
  'pearl',
  'seacrown',
]);

const SHARED_SPARK_GEO = new THREE.OctahedronGeometry(0.08, 0);
const SHARED_SMOKE_GEO = new THREE.SphereGeometry(0.14, 10, 8);
const FLASHLIGHT_GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.65);

function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly cameraRig: CameraRig;
  private readonly picker: TargetPicker;
  private readonly callbacks: EngineCallbacks;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private composer: EffectComposer | null = null;
  private gtaoPass: GTAOPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradingPass: ShaderPass | null = null;
  private smaaPass: SMAAPass | null = null;
  private graphicsQuality: GraphicsQuality = getActiveGraphicsQuality();
  private tiltShiftEnabled = true;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private skyMesh: THREE.Object3D | null = null;
  private nightStars: THREE.Points | null = null;
  private ambientParticles: AmbientParticleField | null = null;
  private sunShafts: SunShaftController | null = null;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;

  // Interactive 3D Night Flashlight (SpotLight following pointer/touch!)
  private readonly flashlight: THREE.SpotLight;
  private readonly flashlightTarget = new THREE.Object3D();
  private readonly flashlightRaycaster = new THREE.Raycaster();
  private readonly flashlightNdc = new THREE.Vector2(0, 0);
  private readonly flashlightAimGoal = new THREE.Vector3(0, 0.65, 0);
  private hasPointerMoved = false;

  private currentWorld: BuiltWorld | null = null;
  private currentConfig: WorldConfig | null = null;
  private currentTimeOfDay: TimeOfDay = 'day';
  private targetGroup = new THREE.Group();
  private hideoutGroup = new THREE.Group();
  private puzzleGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private activeTargets: ActiveTarget[] = [];
  private activeHideouts: InteractiveHideout[] = [];
  private activeDigMounds: DigMound[] = [];
  private activeChainPuzzle: ChainPuzzle | null = null;
  private bonusTarget: BonusTarget | null = null;
  private rainbowGroup: THREE.Group | null = null;
  private rainbowTimer = 0;
  private hintedId: string | null = null;
  private hintMode: HintFocusMode = 'fly';
  private lastRadarKey = '';

  private wobbles: PropWobble[] = [];
  private sparks: SparkParticle[] = [];
  private dolphins: LeapingDolphin[] = [];
  private pendingSnapshot: {
    clientX: number;
    clientY: number;
    resolve: (dataUrl: string) => void;
  } | null = null;

  private rafId: number | null = null;
  private readonly clock = new THREE.Clock();
  private disposed = false;
  private loadSeq = 0;

  // On-demand shadow baking (eliminates per-frame shadow pass on static diorama!)
  private shadowBakeCooldown = 0;

  // Adaptive 30+ FPS DPR stabilizer (keeps full sharpness by default, gently scales DPR only if GPU dips < 29 FPS)
  private dynamicDprScale = 1.0;
  private fpsAccumTime = 0;
  private fpsFrameCount = 0;
  private fpsWarmupTimer = 1.6;

  private getBasePixelRatioForQuality(): number {
    const dpr = window.devicePixelRatio || 1;
    if (this.graphicsQuality === 'low') return Math.min(dpr, 1.5);
    if (this.graphicsQuality === 'medium') return Math.min(dpr, 1.5);
    return Math.min(dpr, 2);
  }

  private getPixelRatioForQuality(): number {
    const base = this.getBasePixelRatioForQuality();
    return Math.max(1.0, Math.round(base * this.dynamicDprScale * 20) / 20);
  }

  private getShadowSizeForQuality(): number {
    // Shadows are baked on demand (0 ms/frame during orbiting!), so mobile keeps crisp 2048px shadows!
    if (this.graphicsQuality === 'high') return 4096;
    return 2048;
  }

  private requestShadowUpdate(): void {
    this.renderer.shadowMap.needsUpdate = true;
  }

  private readonly handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr = this.getPixelRatioForQuality();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.cameraRig.resize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.gtaoPass) {
      this.gtaoPass.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
    if (this.gradingPass) {
      this.gradingPass.uniforms.uTexelSize.value.set(
        1 / Math.max(1, w),
        1 / Math.max(1, h),
      );
    }
    if (this.smaaPass) {
      this.smaaPass.setSize(Math.round(w * pr), Math.round(h * pr));
    }
  };

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.getPixelRatioForQuality());
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.shadowMap.enabled = true;
    // Hardware 2x2 bilinear PCF on mobile/balanced is 2x faster per pixel while keeping crisp 2048px shadows
    this.renderer.shadowMap.type =
      this.graphicsQuality === 'high'
        ? THREE.PCFSoftShadowMap
        : THREE.PCFShadowMap;
    // Bake shadows on demand instead of re-rendering the entire world every single frame!
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();

    this.hemiLight = new THREE.HemisphereLight(0xcfe4fa, 0x5c5346, 0.7);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1dc, 2.75);
    this.sunLight.position.set(16, 22, 12);
    this.sunLight.castShadow = true;
    const shadowRes = this.getShadowSizeForQuality();
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 62;
    this.sunLight.shadow.camera.left = -11.4;
    this.sunLight.shadow.camera.right = 11.4;
    this.sunLight.shadow.camera.top = 11.4;
    this.sunLight.shadow.camera.bottom = -11.4;
    this.sunLight.shadow.bias = -0.00024;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x9ec5e8, 0.52);
    this.fillLight.position.set(-14, 9, -12);
    this.scene.add(this.fillLight);

    // Warm 3D Flashlight beam (enabled automatically in Night mode!)
    this.flashlight = new THREE.SpotLight(0xfff4d6, 0, 42, Math.PI / 7.5, 0.62, 1.15);
    this.flashlight.castShadow = false;
    this.flashlight.visible = false;
    this.flashlightTarget.position.set(0, 0.65, 0);
    this.flashlight.target = this.flashlightTarget;
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlightTarget);

    this.scene.add(this.targetGroup);
    this.scene.add(this.hideoutGroup);
    this.scene.add(this.puzzleGroup);
    this.scene.add(this.fxGroup);

    this.cameraRig = new CameraRig(
      this.renderer.domElement,
      width / Math.max(1, height),
    );

    this.initPostProcessing(width, height);

    setPropUpgradeShadowListener(() => this.requestShadowUpdate());

    this.picker = new TargetPicker({
      domElement: this.renderer.domElement,
      camera: this.cameraRig.camera,
      getTargets: () => this.activeTargets,
      getHideouts: () => this.activeHideouts,
      getDigMounds: () => this.activeDigMounds,
      getChainPuzzle: () => this.activeChainPuzzle,
      getBonusTarget: () => this.bonusTarget,
      getWorldGroup: () => this.currentWorld?.group ?? null,
      isInputBlocked: callbacks.isInputBlocked,
      onDigMoundPick: (mound) => {
        this.tapDigMound(mound);
      },
      onChainTriggerPick: (puzzle) => {
        this.triggerChainPuzzle(puzzle);
      },
      onHideoutPick: (hideout) => {
        this.openHideout(hideout);
      },
      onBonusPick: (bonus, cx, cy) => {
        if (!bonus.found) {
          bonus.found = true;
          bonus.foundAnim = 0.001;
          bonus.hitSphere.visible = false;
          this.requestShadowUpdate();
          this.spawnDiscoverySparks(bonus.root.position, 0xfacc15, 24, false);
          this.triggerRainbowCelebration();
          callbacks.onBonusFound?.(bonus.worldId, cx, cy);
        }
      },
      onTargetPick: (target, cx, cy) => {
        if (!target.found) {
          callbacks.onTargetFound(target, cx, cy);
        }
      },
      onPropPick: (obstacleId, propRoot, point) => {
        this.triggerPropWobble(propRoot);
        if (obstacleId.includes('campfire')) {
          this.spawnDiscoverySparks(point, 0xff7b29, 12, false);
          this.spawnDiscoverySparks(point, 0xfef08a, 8, true);
        } else if (obstacleId.includes('cannon') || obstacleId.includes('volcano')) {
          this.spawnDiscoverySparks(point, 0xff944d, 10, false);
          this.spawnDiscoverySparks(point, 0xe2e8f0, 8, true);
        } else if (
          obstacleId.includes('clam') ||
          obstacleId.includes('atlantis') ||
          obstacleId.includes('well')
        ) {
          this.spawnDiscoverySparks(point, 0x38bdf8, 12, true);
          this.spawnDiscoverySparks(point, 0xe0f2fe, 8, true);
        } else if (obstacleId.includes('snowman') || obstacleId.includes('ski-lift')) {
          this.spawnDiscoverySparks(point, 0xe0f2fe, 12, true);
          this.spawnDiscoverySparks(point, 0x7dd3fc, 6, false);
        } else if (obstacleId.includes('beehive')) {
          this.spawnDiscoverySparks(point, 0xfacc15, 12, true);
        } else if (obstacleId.includes('mailbox') || obstacleId.includes('picnic') || obstacleId.includes('map-table')) {
          this.spawnDiscoverySparks(point, 0xf472b6, 8, false);
          this.spawnDiscoverySparks(point, 0xfef08a, 8, false);
        } else if (obstacleId.includes('digsite') || obstacleId.includes('sandcastle')) {
          this.spawnDiscoverySparks(point, 0xfcd34d, 10, false);
        } else if (
          obstacleId.includes('crystal') ||
          obstacleId.includes('radar') ||
          obstacleId.includes('beacon')
        ) {
          this.spawnDiscoverySparks(point, 0x38bdf8, 12, false);
        } else if (obstacleId.includes('lantern')) {
          this.spawnDiscoverySparks(point, 0xffe08a, 10, true);
        } else {
          this.spawnDiscoverySparks(point, 0xfff3b0, 6, false);
        }
        callbacks.onPropTapped?.(obstacleId);
      },
      onWaterTap: (point) => {
        this.spawnWaterSurprise(point);
      },
      onSkyTap: (point) => {
        this.spawnSkySurprise(point);
      },
      onEmptyDoubleTap: () => {
        this.cameraRig.resetToDefault();
        callbacks.onCameraReset?.();
      },
      onPointerMoveNdc: (nx, ny) => {
        this.flashlightNdc.set(nx, ny);
        this.hasPointerMoved = true;
      },
    });

    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private disposePostProcessing(): void {
    this.gtaoPass?.dispose();
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
    this.gtaoPass = null;
    this.bloomPass = null;
    this.gradingPass = null;
    this.smaaPass = null;
  }

  private initPostProcessing(width: number, height: number): void {
    this.disposePostProcessing();

    // 'low' (Mobile Fast): bypass EffectComposer completely and render directly via
    // hardware-antialiased WebGL2! Preserves PBR scans, HDRIs, 2048px baked shadows,
    // single-pass HDRI water & God Rays while hitting silky 30–60 FPS on phones.
    if (this.graphicsQuality === 'low') {
      return;
    }

    try {
      const pr = this.getPixelRatioForQuality();

      if (this.graphicsQuality === 'medium') {
        // Balanced: lightweight filmic color grading + optional Tilt-Shift, no GTAO/SMAA/4x HalfFloat MSAA
        const composer = new EffectComposer(this.renderer);
        composer.setPixelRatio(pr);
        composer.setSize(width, height);
        composer.addPass(new RenderPass(this.scene, this.cameraRig.camera));
        composer.addPass(new OutputPass());

        const gradingPass = createCinematicGradingPass(width, height);
        gradingPass.uniforms.uTiltShift.value = this.tiltShiftEnabled ? 1.0 : 0.0;
        composer.addPass(gradingPass);

        this.composer = composer;
        this.gradingPass = gradingPass;
        return;
      }

      // 'high' (Ultra PC): 4x Hardware MSAA HalfFloat + 12-sample GTAO + Bloom + Grading + SMAA
      const rt = new THREE.WebGLRenderTarget(
        Math.round(width * pr),
        Math.round(height * pr),
        {
          type: THREE.HalfFloatType,
          samples: 4,
        },
      );
      const composer = new EffectComposer(this.renderer, rt);
      composer.setPixelRatio(pr);
      composer.setSize(width, height);

      const renderPass = new RenderPass(this.scene, this.cameraRig.camera);
      composer.addPass(renderPass);

      const gtaoPass = new GTAOPass(
        this.scene,
        this.cameraRig.camera,
        width,
        height,
      );
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = 0.66;
      gtaoPass.updateGtaoMaterial({
        radius: 0.52,
        distanceExponent: 1.7,
        thickness: 1.15,
        samples: 12,
        scale: 1.0,
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 4,
        rings: 2,
        samples: 8,
      });
      composer.addPass(gtaoPass);

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.22,
        0.42,
        0.92,
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      const gradingPass = createCinematicGradingPass(width, height);
      gradingPass.uniforms.uTiltShift.value = this.tiltShiftEnabled ? 1.0 : 0.0;
      composer.addPass(gradingPass);

      const smaaPass = new SMAAPass(
        Math.round(width * pr),
        Math.round(height * pr),
      );
      composer.addPass(smaaPass);

      this.composer = composer;
      this.gtaoPass = gtaoPass;
      this.bloomPass = bloomPass;
      this.gradingPass = gradingPass;
      this.smaaPass = smaaPass;
    } catch {
      this.disposePostProcessing();
    }
  }

  setGraphicsQuality(quality: GraphicsQuality): void {
    if (this.graphicsQuality === quality) return;
    this.graphicsQuality = quality;
    setActiveGraphicsQuality(quality);
    this.dynamicDprScale = 1.0;
    this.fpsWarmupTimer = 1.6;
    this.fpsAccumTime = 0;
    this.fpsFrameCount = 0;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr = this.getPixelRatioForQuality();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);

    this.renderer.shadowMap.type =
      quality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    const shadowRes = this.getShadowSizeForQuality();
    if (this.sunLight.shadow.mapSize.x !== shadowRes) {
      this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.sunLight.shadow.needsUpdate = true;
    }

    this.initPostProcessing(w, h);
    this.requestShadowUpdate();
  }

  setTiltShiftEnabled(enabled: boolean): void {
    this.tiltShiftEnabled = enabled;
    if (this.gradingPass) {
      this.gradingPass.uniforms.uTiltShift.value = enabled ? 1.0 : 0.0;
    }
  }

  private applyWorldAtmosphere(
    config: WorldConfig,
    timeOfDay: TimeOfDay,
    seq: number,
  ): void {
    const preset = getSkyPresetForTime(config.id, timeOfDay);

    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      this.skyMesh = null;
    }
    if (this.nightStars) {
      this.scene.remove(this.nightStars);
      this.nightStars = null;
    }
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    this.renderer.toneMappingExposure =
      this.graphicsQuality === 'low' ? preset.exposure + 0.04 : preset.exposure;
    this.scene.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);

    if (preset.usePhysicalSky) {
      const { sky, sunDirection } = createPhysicalSky(preset);
      this.skyMesh = sky;
      this.scene.add(sky);
      this.scene.background = null;

      this.sunLight.position.copy(sunDirection).multiplyScalar(28);
      this.sunLight.color.setHex(
        timeOfDay === 'day' ? config.sunColor : preset.sunColor,
      );
      this.sunLight.intensity =
        config.sunIntensity * 1.45 * preset.sunIntensityMult;
      this.fillLight.position
        .set(-sunDirection.x, 0.45, -sunDirection.z)
        .normalize()
        .multiplyScalar(20);
      this.fillLight.intensity = timeOfDay === 'sunset' ? 0.42 : 0.52;

      const pmremScene = new THREE.Scene();
      const { sky: envSky } = createPhysicalSky(preset);
      pmremScene.add(envSky);
      this.envRT = this.pmremGenerator.fromScene(pmremScene, 0.02);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity =
        (timeOfDay === 'sunset' ? 0.72 : 0.85) +
        (this.graphicsQuality === 'low' ? 0.08 : 0);
    } else {
      // Deep Space, Underwater Reef, or Starry Night sky
      this.scene.background = new THREE.Color(
        preset.customBgColor ?? (preset.showNightStars ? 0x070d1c : 0x050814),
      );
      this.scene.backgroundBlurriness = 0;
      if (config.id === 'space' || preset.showNightStars) {
        this.skyMesh = createDeepSpaceNebulaDome();
        this.scene.add(this.skyMesh);
      }
      if (preset.showNightStars) {
        this.nightStars = createNightStarDome();
        this.scene.add(this.nightStars);
      }
      this.sunLight.position.set(...config.sunPos);
      this.sunLight.color.setHex(preset.sunColor);
      // Slightly deeper moonlit contrast in Night mode so the 3D flashlight beam shines dramatically!
      this.sunLight.intensity =
        (config.id === 'space' ? 2.55 : 1.15) * preset.sunIntensityMult;
      this.fillLight.intensity = preset.showNightStars ? 0.14 : 0.45;

      const room = new RoomEnvironment();
      this.envRT = this.pmremGenerator.fromScene(room, 0.04);
      room.dispose();
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = preset.showNightStars ? 0.22 : 0.68;
    }

    this.hemiLight.color.setHex(
      timeOfDay === 'day' ? config.hemiSkyColor : preset.hemiSky,
    );
    this.hemiLight.groundColor.setHex(
      timeOfDay === 'day' ? config.hemiGroundColor : preset.hemiGround,
    );
    this.hemiLight.intensity =
      timeOfDay === 'night' ? preset.hemiIntensity * 0.68 : preset.hemiIntensity;

    // Enable warm 3D flashlight spotlight automatically in Night mode!
    const useFlashlight = timeOfDay === 'night';
    this.flashlight.visible = useFlashlight;
    this.flashlight.intensity = useFlashlight ? 52 : 0;

    // Boost local warm world PointLights (lanterns, cottage windows, torches, crystals) at sunset/night!
    if (this.currentWorld) {
      this.currentWorld.group.traverse((obj) => {
        if ((obj as THREE.PointLight).isPointLight) {
          const pl = obj as THREE.PointLight;
          if (pl.userData.baseIntensity === undefined) {
            pl.userData.baseIntensity = pl.intensity;
          }
          pl.intensity =
            (pl.userData.baseIntensity as number) * preset.pointLightMult;
        }
      });
    }

    // Slightly warmer bloom at sunset & night so lanterns/windows glow beautifully
    if (this.bloomPass) {
      this.bloomPass.strength =
        timeOfDay === 'night' ? 0.36 : timeOfDay === 'sunset' ? 0.28 : 0.24;
      this.bloomPass.threshold = timeOfDay === 'night' ? 0.78 : 0.92;
    }

    this.requestShadowUpdate();

    // Async CC0 HDRI IBL + Photographic 360-degree Sky Backdrop upgrade during day & sunset
    if (timeOfDay === 'day' || timeOfDay === 'sunset') {
      void tryLoadHdriEnvironment(config.id, this.pmremGenerator).then((loaded) => {
        if (!loaded || this.disposed || this.loadSeq !== seq) {
          loaded?.envRT.dispose();
          return;
        }
        if (this.envRT) this.envRT.dispose();
        this.envRT = loaded.envRT;
        this.scene.environment = loaded.envRT.texture;
        this.scene.environmentIntensity =
          (timeOfDay === 'sunset' ? 0.78 : 1.08) +
          (this.graphicsQuality === 'low' ? 0.08 : 0);

        // Show the real photographic 360° HDRI sky softly blurred behind the horizon in daylight!
        if (timeOfDay === 'day' && preset.usePhysicalSky) {
          if (this.skyMesh) {
            this.scene.remove(this.skyMesh);
            this.skyMesh = null;
          }
          this.scene.background = loaded.hdrTexture;
          this.scene.backgroundBlurriness = 0.032;
          this.scene.backgroundIntensity = 0.96;
        }
      });
    }
  }

  setTimeOfDay(timeOfDay: TimeOfDay): void {
    this.currentTimeOfDay = timeOfDay;
    if (this.currentConfig) {
      this.applyWorldAtmosphere(this.currentConfig, timeOfDay, this.loadSeq);
    }
  }

  loadLevel(
    config: WorldConfig,
    difficulty: Difficulty,
    roundSeed = 0,
    timeOfDay: TimeOfDay = this.currentTimeOfDay,
    gameMode: GameMode = 'classic',
  ): void {
    this.loadSeq += 1;
    const seq = this.loadSeq;
    this.currentConfig = config;
    this.currentTimeOfDay = timeOfDay;
    this.hintedId = null;
    this.lastRadarKey = '';
    this.wobbles = [];
    this.fpsWarmupTimer = 1.6;
    this.fpsAccumTime = 0;
    this.fpsFrameCount = 0;
    this.callbacks.onRadarUpdate?.(null, '');

    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.group);
      this.currentWorld = null;
    }
    if (this.ambientParticles) {
      this.scene.remove(this.ambientParticles.points);
      this.ambientParticles.dispose();
      this.ambientParticles = null;
    }
    if (this.sunShafts) {
      this.scene.remove(this.sunShafts.group);
      this.sunShafts.dispose();
      this.sunShafts = null;
    }
    this.scene.remove(this.targetGroup);
    this.targetGroup = new THREE.Group();
    this.targetGroup.name = 'hidden-targets';
    this.scene.add(this.targetGroup);

    this.scene.remove(this.hideoutGroup);
    this.hideoutGroup = new THREE.Group();
    this.hideoutGroup.name = 'interactive-hideouts';
    this.scene.add(this.hideoutGroup);

    this.scene.remove(this.puzzleGroup);
    this.puzzleGroup = new THREE.Group();
    this.puzzleGroup.name = 'interactive-puzzles';
    this.scene.add(this.puzzleGroup);

    for (const d of this.dolphins) {
      this.fxGroup.remove(d.mesh);
    }
    this.dolphins = [];

    this.activeTargets = [];
    this.activeHideouts = [];
    this.activeDigMounds = [];
    this.activeChainPuzzle = null;
    clearGlobalCreatureShaders();

    const world = buildWorld(config.id);
    this.currentWorld = world;
    this.scene.add(world.group);

    this.ambientParticles = createAmbientWorldParticles(config.id);
    this.scene.add(this.ambientParticles.points);

    this.sunShafts = createGoldenSunShafts(config.id);
    if (this.sunShafts) {
      this.scene.add(this.sunShafts.group);
    }

    this.applyWorldAtmosphere(config, timeOfDay, seq);

    const diffScale =
      difficulty === 'profi' ? 0.64 : difficulty === 'knifflig' ? 0.72 : 0.86;

    const placedBoxes: THREE.Box3[] = [];
    const localBoxes = new Map<string, THREE.Box3>();
    for (const spec of config.items) {
      const visual = createObjectMesh(spec.id);
      const scaleMult = (spec.scale ?? 1) * diffScale;
      visual.scale.multiplyScalar(scaleMult);
      const baseRotY = spec.rotY ?? 0;
      visual.rotation.y = baseRotY;

      enableShadows(visual);
      batchObjectMeshes(visual);

      const localBox = measureLocalBox(visual);
      localBoxes.set(spec.id, localBox);
      const placement = resolveSafePlacement(
        spec,
        localBox,
        world,
        difficulty,
        placedBoxes,
        config.cameraPos,
        roundSeed,
      );
      placedBoxes.push(placement.worldBox);

      const root = new THREE.Group();
      root.name = `target-${spec.id}`;
      root.position.copy(placement.position);
      root.add(visual);

      if (!spec.floatAmp) {
        const contactShadow = createContactShadowMesh(localBox);
        if (contactShadow) {
          contactShadow.name = `shadow-${spec.id}`;
          root.add(contactShadow);
        }
      }

      const hitSphere = createHitSphere(localBox, difficulty, spec.hitRadius);
      hitSphere.name = `hit-${spec.id}`;
      root.add(hitSphere);

      const hintRing = createHintRing(localBox);
      root.add(hintRing);

      const hintBeacon = createHintBeacon(localBox);
      root.add(hintBeacon);

      this.targetGroup.add(root);

      const animalProfile = ANIMATED_ANIMAL_IDS.has(spec.id)
        ? getAnimalLocomotion(spec.id)
        : null;
      const initialShader = animalProfile?.shader
        ? attachCreatureShader(
            visual,
            { ...animalProfile.shader, phase: this.activeTargets.length * 1.15 },
            false,
          )
        : null;

      const target: ActiveTarget = {
        spec,
        root,
        visual,
        hitSphere,
        hintRing,
        hintBeacon,
        found: false,
        foundAnim: 0,
        revealAnim: 1,
        hiddenInHideoutId: null,
        hiddenInDigMoundId: null,
        lockedByChainPuzzle: false,
        runaway: null,
        creatureShader: initialShader,
        baseY: placement.position.y,
        baseRotY,
        placedPos: placement.position.clone(),
        worldBox: placement.worldBox,
      };
      this.activeTargets.push(target);

      const phaseSeed = this.activeTargets.length * 1.15;
      void tryUpgradeWithGltf(spec.id, localBox).then((gltfVisual) => {
        if (!gltfVisual || this.disposed || this.loadSeq !== seq) return;
        gltfVisual.rotation.y += target.baseRotY;
        enableShadows(gltfVisual);
        gltfVisual.visible = target.visual.visible;
        if (animalProfile?.shader) {
          target.creatureShader = attachCreatureShader(
            gltfVisual,
            { ...animalProfile.shader, phase: phaseSeed },
            false,
          );
        }
        root.remove(target.visual);
        target.visual = gltfVisual;
        root.add(gltfVisual);
        this.requestShadowUpdate();
      });
    }

    // 1. Interactive 1-tap Hideouts (fewer in Quatsch so silly items shine!)
    this.assignInteractiveHideouts(
      config.id,
      world,
      difficulty,
      roundSeed,
      gameMode === 'quatsch' ? 1 : undefined,
    );

    // 2. Interactive 3-tap Dig Mound / Giant Sea Bubble (1 per world!)
    this.assignDigMound(config.id, world, roundSeed);

    // 3. Signature Cause-and-Effect Chain Puzzle (e.g. Cannon -> Crate, Volcano -> Gem!)
    if (gameMode === 'classic' || gameMode === 'safari') {
      this.assignChainPuzzle(config.id, world, roundSeed);
    }

    // 4. Playful Runaway Animals hopping smoothly between verified safe spots!
    this.assignRunawayTargets(
      config,
      world,
      difficulty,
      placedBoxes,
      localBoxes,
      roundSeed,
    );

    // 5. Secret Golden Surprise Egg (triggers a 3D Rainbow when found!)
    this.spawnSecretBonusEgg(config, world, difficulty, placedBoxes, roundSeed);

    this.cameraRig.setView(config.cameraPos, config.cameraTarget);
    this.requestShadowUpdate();
  }

  private spawnSecretBonusEgg(
    config: WorldConfig,
    world: BuiltWorld,
    difficulty: Difficulty,
    placedBoxes: THREE.Box3[],
    roundSeed: number,
  ): void {
    this.bonusTarget = null;
    if (this.rainbowGroup) {
      this.scene.remove(this.rainbowGroup);
      this.rainbowGroup = null;
      this.rainbowTimer = 0;
    }

    const visual = createGoldenBonusEgg();
    visual.scale.setScalar(0.82);
    enableShadows(visual);
    const localBox = measureLocalBox(visual);

    const bonusSpec = {
      id: `bonus-${config.id}`,
      name: 'Goldenes Überraschungs-Ei',
      emoji: '🥚',
      worldId: config.id,
      pos: [3.8, 0.5, -3.4] as [number, number, number],
      kniffligPos: [-4.1, 0.5, -3.6] as [number, number, number],
    };

    const placement = resolveSafePlacement(
      bonusSpec,
      localBox,
      world,
      difficulty,
      placedBoxes,
      config.cameraPos,
      roundSeed + 17,
    );
    placedBoxes.push(placement.worldBox);

    const root = new THREE.Group();
    root.name = `bonus-egg-${config.id}`;
    root.position.copy(placement.position);
    root.add(visual);

    const hitSphere = createHitSphere(localBox, 'normal', 0.65);
    hitSphere.name = `bonus-hit-${config.id}`;
    root.add(hitSphere);
    this.targetGroup.add(root);

    this.bonusTarget = {
      worldId: config.id,
      root,
      hitSphere,
      found: false,
      foundAnim: 0,
      baseY: placement.position.y,
      placedPos: placement.position.clone(),
    };
  }

  private triggerRainbowCelebration(): void {
    if (this.rainbowGroup) {
      this.scene.remove(this.rainbowGroup);
      this.rainbowGroup = null;
    }
    const group = new THREE.Group();
    group.name = 'bonus-rainbow';
    const colors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x6366f1, 0xc084fc];
    colors.forEach((col, i) => {
      const r = 10.6 - i * 0.32;
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.16, 8, 48, Math.PI),
        mat,
      );
      group.add(arc);
    });
    group.position.set(0, 0.4, -3.5);
    group.scale.setScalar(0.05);
    this.scene.add(group);
    this.rainbowGroup = group;
    this.rainbowTimer = 8.0;
  }

  private assignInteractiveHideouts(
    worldId: WorldConfig['id'],
    world: BuiltWorld,
    difficulty: Difficulty,
    roundSeed: number,
    overrideCount?: number,
  ): void {
    const desiredCount = overrideCount ?? getHideoutCountForDifficulty(difficulty);
    const eligible = this.activeTargets.filter((t) => {
      if (t.spec.anchorId || t.spec.preserveY) return false;
      const gy = world.getGroundY(t.placedPos.x, t.placedPos.z);
      // Only wrap ground-level targets (elevated nooks & perches stay visibly perched!)
      return Math.abs(t.placedPos.y - gy) < 0.25;
    });

    eligible.sort((a, b) => {
      const ha = hashString(`${worldId}:${a.spec.id}:${difficulty}:h${roundSeed}`);
      const hb = hashString(`${worldId}:${b.spec.id}:${difficulty}:h${roundSeed}`);
      return ha - hb;
    });

    const chosen = eligible.slice(0, desiredCount);
    const targetSize = new THREE.Vector3();

    chosen.forEach((target, idx) => {
      target.worldBox.getSize(targetSize);
      const gy = world.getGroundY(target.placedPos.x, target.placedPos.z);
      const hidePos = new THREE.Vector3(target.placedPos.x, gy + 0.008, target.placedPos.z);

      const hideout = createInteractiveHideout(
        worldId,
        target.spec.id,
        hidePos,
        idx,
        targetSize,
      );
      this.hideoutGroup.add(hideout.root);
      this.activeHideouts.push(hideout);

      // Hide target visually & from raycasting until the player taps open the hideout!
      target.hiddenInHideoutId = hideout.id;
      target.visual.visible = false;
      target.hitSphere.visible = false;
      target.revealAnim = 0;
    });
  }

  private assignDigMound(
    worldId: WorldId,
    world: BuiltWorld,
    roundSeed: number,
  ): void {
    const eligible = this.activeTargets.filter((t) => {
      if (
        t.hiddenInHideoutId !== null ||
        t.spec.anchorId ||
        t.spec.preserveY
      ) {
        return false;
      }
      const gy = world.getGroundY(t.placedPos.x, t.placedPos.z);
      return Math.abs(t.placedPos.y - gy) < 0.25;
    });
    if (eligible.length === 0) return;

    eligible.sort((a, b) => {
      const ha = hashString(`dig:${worldId}:${a.spec.id}:r${roundSeed}`);
      const hb = hashString(`dig:${worldId}:${b.spec.id}:r${roundSeed}`);
      return ha - hb;
    });

    const chosen = eligible[0];
    const targetSize = new THREE.Vector3();
    chosen.worldBox.getSize(targetSize);
    const gy = world.getGroundY(chosen.placedPos.x, chosen.placedPos.z);
    const moundPos = new THREE.Vector3(chosen.placedPos.x, gy + 0.006, chosen.placedPos.z);

    const mound = createDigMound(worldId, chosen.spec.id, moundPos, targetSize);
    this.puzzleGroup.add(mound.root);
    this.activeDigMounds.push(mound);

    chosen.hiddenInDigMoundId = mound.id;
    chosen.visual.visible = false;
    chosen.hitSphere.visible = false;
    chosen.revealAnim = 0;
  }

  private assignChainPuzzle(
    worldId: WorldId,
    world: BuiltWorld,
    roundSeed: number,
  ): void {
    const spec = CHAIN_PUZZLE_SPECS[worldId];
    const triggerObs = world.obstacles.find((o) => o.id === spec.triggerObstacleId);
    if (!triggerObs) return;

    const eligible = this.activeTargets.filter(
      (t) =>
        t.hiddenInHideoutId === null &&
        t.hiddenInDigMoundId === null &&
        !t.spec.anchorId &&
        !t.spec.preserveY,
    );
    if (eligible.length === 0) return;

    eligible.sort((a, b) => {
      const ha = hashString(`chain:${worldId}:${a.spec.id}:r${roundSeed}`);
      const hb = hashString(`chain:${worldId}:${b.spec.id}:r${roundSeed}`);
      return ha - hb;
    });

    const chosen = eligible[0];
    const puzzle = createChainPuzzle(
      worldId,
      triggerObs.box,
      chosen.spec.id,
      chosen.placedPos,
    );
    this.puzzleGroup.add(puzzle.triggerRing);
    this.puzzleGroup.add(puzzle.triggerHitSphere);
    this.activeChainPuzzle = puzzle;

    chosen.lockedByChainPuzzle = true;
    chosen.visual.visible = false;
    chosen.hitSphere.visible = false;
    chosen.revealAnim = 0;
  }

  private assignRunawayTargets(
    config: WorldConfig,
    world: BuiltWorld,
    difficulty: Difficulty,
    placedBoxes: THREE.Box3[],
    localBoxes: Map<string, THREE.Box3>,
    roundSeed: number,
  ): void {
    const preferredIds = new Set(RUNAWAY_IDS_BY_WORLD[config.id] ?? []);
    const candidates = this.activeTargets.filter(
      (t) =>
        t.hiddenInHideoutId === null &&
        t.hiddenInDigMoundId === null &&
        !t.lockedByChainPuzzle &&
        !t.spec.anchorId &&
        (preferredIds.has(t.spec.id) || ANIMATED_ANIMAL_IDS.has(t.spec.id)),
    );
    // Prioritize world-curated runaway animals (up to 2 per world!)
    candidates.sort((a, b) => {
      const pa = preferredIds.has(a.spec.id) ? 0 : 1;
      const pb = preferredIds.has(b.spec.id) ? 0 : 1;
      return pa - pb;
    });

    const chosen = candidates.slice(0, Math.min(2, candidates.length));
    for (let cIdx = 0; cIdx < chosen.length; cIdx++) {
      const target = chosen[cIdx];
      const localBox = localBoxes.get(target.spec.id);
      if (!localBox) continue;

      const waypoints: THREE.Vector3[] = [target.placedPos.clone()];
      const extraOffsets: [number, number][] = [
        [2.4, -1.9],
        [-2.3, 2.1],
      ];
      for (let wIdx = 0; wIdx < extraOffsets.length; wIdx++) {
        const [ox, oz] = extraOffsets[wIdx];
        const altSpec = {
          ...target.spec,
          pos: [
            THREE.MathUtils.clamp(target.placedPos.x + ox, -5.2, 5.2),
            target.placedPos.y,
            THREE.MathUtils.clamp(target.placedPos.z + oz, -5.2, 5.2),
          ] as [number, number, number],
          kniffligPos: undefined,
        };
        const res = resolveSafePlacement(
          altSpec,
          localBox,
          world,
          difficulty,
          placedBoxes,
          config.cameraPos,
          roundSeed + 31 + cIdx * 7 + wIdx * 13,
        );
        if (res.position.distanceTo(waypoints[waypoints.length - 1]) > 1.1) {
          waypoints.push(res.position.clone());
          placedBoxes.push(res.worldBox);
        }
      }

      if (waypoints.length >= 2) {
        target.runaway = {
          waypoints,
          currentIdx: 0,
          waitTimer: 4.5 + cIdx * 2.8,
          hopping: false,
          hopProgress: 0,
          hopStart: waypoints[0].clone(),
          hopEnd: waypoints[1].clone(),
          walkPhase: cIdx * 1.7,
          walkBlend: 0,
          dustTimer: 0,
        };
      }
    }
  }

  private tapDigMound(mound: DigMound): void {
    if (mound.cleared) return;
    mound.tapsRemaining = Math.max(0, mound.tapsRemaining - 1);
    mound.shakeTimer = 0.36;

    const sparkColor =
      mound.kind === 'snow'
        ? 0xe0f2fe
        : mound.kind === 'bubble'
          ? 0x7dd3fc
          : mound.kind === 'energy'
            ? 0xc4b5fd
            : mound.kind === 'leaves'
              ? 0xf59e0b
              : 0xfde68a;
    this.spawnDiscoverySparks(
      mound.basePos,
      sparkColor,
      mound.tapsRemaining === 0 ? 18 : 9,
      false,
    );

    if (mound.tapsRemaining > 0) {
      const remainRatio = 0.55 + (mound.tapsRemaining / mound.maxTaps) * 0.45;
      mound.moundMesh.scale.set(remainRatio, remainRatio * 0.9, remainRatio);
    } else {
      mound.cleared = true;
      mound.moundMesh.visible = false;
      mound.hitSphere.visible = false;
      const target = this.activeTargets.find((t) => t.spec.id === mound.targetId);
      if (target) {
        target.hiddenInDigMoundId = null;
        target.visual.visible = true;
        target.hitSphere.visible = true;
        target.revealAnim = 0.001;
      }
    }

    this.requestShadowUpdate();
    this.callbacks.onDigMoundTapped?.(mound);
  }

  private triggerChainPuzzle(puzzle: ChainPuzzle): void {
    if (puzzle.triggered) return;
    puzzle.triggered = true;
    puzzle.animProgress = 0.001;
    puzzle.triggerRing.visible = false;
    puzzle.triggerHitSphere.visible = false;

    // Wobble the landmark if still an individual obstacle group
    const obsObj = this.currentWorld?.group.getObjectByName(
      `obs-${puzzle.triggerObstacleId}`,
    );
    if (obsObj) {
      this.triggerPropWobble(obsObj);
    }

    this.spawnDiscoverySparks(puzzle.triggerPos, puzzle.projectileColor, 16, false);
    if (puzzle.worldId === 'pirate' || puzzle.worldId === 'dino') {
      this.spawnDiscoverySparks(puzzle.triggerPos, 0xe2e8f0, 10, true);
    }

    // Launch glowing arcing orb/cannonball/magic bolt from the landmark to the locked target!
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 14, 10),
      new THREE.MeshBasicMaterial({ color: puzzle.projectileColor }),
    );
    orb.position.copy(puzzle.triggerPos);
    this.fxGroup.add(orb);
    puzzle.projectile = orb;

    this.callbacks.onChainPuzzleTriggered?.(puzzle);
  }

  private spawnWaterSurprise(point: THREE.Vector3): void {
    const worldId = this.currentConfig?.id;
    if (worldId && WATER_SURPRISE_WORLDS.has(worldId)) {
      this.spawnDiscoverySparks(point, 0xe0f2fe, 12, false);
      const mesh = createLeapingDolphinMesh();
      const tangent = new THREE.Vector3(-point.z, 0, point.x).normalize();
      mesh.position.copy(point);
      mesh.position.y = -0.3;
      this.fxGroup.add(mesh);
      this.dolphins.push({
        mesh,
        origin: point.clone(),
        dir: tangent,
        progress: 0,
      });
    } else {
      this.spawnDiscoverySparks(point, 0x93c5fd, 12, false);
    }
    this.callbacks.onWaterSurprise?.();
  }

  private spawnSkySurprise(point: THREE.Vector3): void {
    const palette = [0xf472b6, 0xfacc15, 0x38bdf8, 0x4ade80, 0xa78bfa];
    const col = palette[Math.floor(Math.random() * palette.length)];
    this.spawnDiscoverySparks(point, col, 14, false);
    this.callbacks.onSkySurprise?.();
  }

  /**
   * Captures a compact 144x144 JPEG Polaroid snapshot cropped around (clientX, clientY)
   * on the very next WebGL render frame — zero `preserveDrawingBuffer` performance penalty!
   */
  captureSafariSnapshot(clientX: number, clientY: number): Promise<string> {
    return new Promise((resolve) => {
      this.pendingSnapshot = { clientX, clientY, resolve };
    });
  }

  getActiveChainPuzzle(): ChainPuzzle | null {
    return this.activeChainPuzzle;
  }

  private openHideout(hideout: InteractiveHideout): void {
    if (hideout.opened) return;
    hideout.opened = true;
    hideout.openAnim = 0.001;
    hideout.hitSphere.visible = false;

    const sparkColor =
      hideout.kind === 'bush'
        ? 0x86efac
        : hideout.kind === 'snow_bush'
          ? 0xe0f2fe
          : hideout.kind === 'pod'
            ? 0x38bdf8
            : 0xfde047;
    this.spawnDiscoverySparks(hideout.basePos, sparkColor, 12, false);

    // Reveal the concealed target with a cheerful hop-out!
    const target = this.activeTargets.find((t) => t.spec.id === hideout.targetId);
    if (target) {
      target.hiddenInHideoutId = null;
      target.visual.visible = true;
      target.hitSphere.visible = true;
      target.revealAnim = 0.001;
    }

    this.requestShadowUpdate();
    this.callbacks.onHideoutOpened?.(hideout);
  }

  markTargetFound(itemId: string): void {
    const target = this.activeTargets.find((t) => t.spec.id === itemId);
    if (!target) return;
    this.spawnDiscoverySparks(target.root.position, 0xfacc15, 16, false);
    target.found = true;
    target.foundAnim = 0.001;
    target.hintRing.visible = false;
    target.hintBeacon.visible = false;
    target.hitSphere.visible = false;
    if (this.hintedId === itemId) {
      this.hintedId = null;
      this.lastRadarKey = '';
      this.callbacks.onRadarUpdate?.(null, '');
    }
    this.requestShadowUpdate();
  }

  wobbleTarget(itemId: string): void {
    const target = this.activeTargets.find((t) => t.spec.id === itemId);
    if (target) {
      this.triggerPropWobble(target.visual);
    }
  }

  /**
   * Shows a hint for `itemId`:
   * - If the target is locked behind the world's Chain Puzzle, flies directly to the trigger landmark!
   * - `mode === 'radar'`: live Hot/Cold proximity radar (Profi stage 1!)
   * - `mode === 'beacon'`: raises a shimmering golden sky-beam without auto-moving camera
   * - `mode === 'fly'`: flies camera right to the object + pulsing ring
   */
  focusHint(itemId: string, mode: HintFocusMode = 'fly'): ActiveTarget | null {
    const target = this.activeTargets.find(
      (t) => t.spec.id === itemId && !t.found,
    );
    if (!target) return null;

    this.hintedId = itemId;
    this.hintMode = mode;
    this.lastRadarKey = '';

    for (const t of this.activeTargets) {
      const isMatch = t.spec.id === itemId && !t.found;
      t.hintRing.visible = isMatch && mode !== 'radar' && !t.lockedByChainPuzzle;
      t.hintBeacon.visible = isMatch && mode === 'beacon' && !t.lockedByChainPuzzle;
    }
    if (mode !== 'radar') {
      this.callbacks.onRadarUpdate?.(null, '');
    }
    if (mode === 'fly') {
      if (
        target.lockedByChainPuzzle &&
        this.activeChainPuzzle &&
        !this.activeChainPuzzle.triggered
      ) {
        this.cameraRig.flyToTarget(this.activeChainPuzzle.triggerPos);
      } else {
        this.cameraRig.flyToTarget(target.root.position);
      }
    }
    return target;
  }

  resetCamera(): void {
    this.cameraRig.resetToDefault();
  }

  getActiveTargets(): readonly ActiveTarget[] {
    return this.activeTargets;
  }

  getActiveHideouts(): readonly InteractiveHideout[] {
    return this.activeHideouts;
  }

  private triggerPropWobble(obj: THREE.Object3D): void {
    const existing = this.wobbles.find((w) => w.obj === obj);
    if (existing) {
      existing.elapsed = 0;
      return;
    }
    this.wobbles.push({
      obj,
      baseScale: obj.scale.clone(),
      elapsed: 0,
      duration: 0.48,
    });
  }

  private spawnDiscoverySparks(
    origin: THREE.Vector3,
    color: number,
    count: number,
    isSmoke: boolean,
  ): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: isSmoke ? 0.72 : 0.95,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(
        isSmoke ? SHARED_SMOKE_GEO : SHARED_SPARK_GEO,
        mat,
      );
      mesh.position.copy(origin);
      mesh.position.y += 0.35;

      const ang = (i * Math.PI * 2) / count + Math.random() * 0.4;
      const spd = isSmoke ? 0.6 + Math.random() * 0.7 : 1.5 + Math.random() * 1.9;
      const vel = new THREE.Vector3(
        Math.cos(ang) * spd,
        isSmoke ? 1.4 + Math.random() * 1.1 : 2.2 + Math.random() * 1.8,
        Math.sin(ang) * spd,
      );
      this.fxGroup.add(mesh);
      this.sparks.push({
        mesh,
        vel,
        life: 0,
        maxLife: isSmoke ? 0.95 : 0.75,
        isSmoke,
      });
    }
  }

  private updateDynamicFpsStabilizer(rawDt: number): void {
    if (this.fpsWarmupTimer > 0) {
      this.fpsWarmupTimer -= rawDt;
      return;
    }
    this.fpsAccumTime += rawDt;
    this.fpsFrameCount += 1;
    if (this.fpsAccumTime < 1.2) return;

    const avgFps = this.fpsFrameCount / this.fpsAccumTime;
    this.fpsAccumTime = 0;
    this.fpsFrameCount = 0;

    let nextScale = this.dynamicDprScale;
    if (avgFps < 29 && nextScale > 0.65) {
      nextScale = Math.max(0.65, nextScale - 0.14);
    } else if (avgFps > 48 && nextScale < 1.0) {
      nextScale = Math.min(1.0, nextScale + 0.08);
    }

    if (Math.abs(nextScale - this.dynamicDprScale) > 0.01) {
      this.dynamicDprScale = nextScale;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const pr = this.getPixelRatioForQuality();
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(w, h, false);
      if (this.composer) {
        this.composer.setPixelRatio(pr);
        this.composer.setSize(w, h);
      }
      if (this.smaaPass) {
        this.smaaPass.setSize(Math.round(w * pr), Math.round(h * pr));
      }
    }
  }

  private hasActiveShadowAnimation(): boolean {
    if (this.wobbles.length > 0) return true;
    for (const h of this.activeHideouts) {
      if (h.opened && h.openAnim < 1) return true;
    }
    for (const m of this.activeDigMounds) {
      if (m.shakeTimer > 0) return true;
    }
    for (const t of this.activeTargets) {
      if (t.found && t.foundAnim > 0 && t.foundAnim < 1) return true;
      if (t.runaway?.hopping) return true;
      if (
        t.hiddenInHideoutId === null &&
        t.hiddenInDigMoundId === null &&
        !t.lockedByChainPuzzle &&
        t.revealAnim > 0 &&
        t.revealAnim < 1
      ) {
        return true;
      }
    }
    if (this.bonusTarget?.found && this.bonusTarget.foundAnim < 1) return true;
    return false;
  }

  private fulfillPendingSnapshot(): void {
    if (!this.pendingSnapshot) return;
    const req = this.pendingSnapshot;
    this.pendingSnapshot = null;
    try {
      const src = this.renderer.domElement;
      const rect = src.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || src.width <= 0 || src.height <= 0) {
        req.resolve('');
        return;
      }
      const nx = THREE.MathUtils.clamp((req.clientX - rect.left) / rect.width, 0.1, 0.9);
      const ny = THREE.MathUtils.clamp((req.clientY - rect.top) / rect.height, 0.1, 0.9);
      const cropSize = Math.min(src.width, src.height) * 0.42;
      const sx = THREE.MathUtils.clamp(nx * src.width - cropSize * 0.5, 0, src.width - cropSize);
      const sy = THREE.MathUtils.clamp(ny * src.height - cropSize * 0.5, 0, src.height - cropSize);

      const out = document.createElement('canvas');
      out.width = 144;
      out.height = 144;
      const ctx = out.getContext('2d');
      if (!ctx) {
        req.resolve('');
        return;
      }
      ctx.drawImage(src, sx, sy, cropSize, cropSize, 0, 0, 144, 144);
      req.resolve(out.toDataURL('image/jpeg', 0.72));
    } catch {
      req.resolve('');
    }
  }

  private updatePuzzlesAndDolphins(elapsed: number, dt: number): void {
    // 1. Dig Mound shake & gentle breathing cue
    for (const m of this.activeDigMounds) {
      if (m.cleared) continue;
      if (m.shakeTimer > 0) {
        m.shakeTimer = Math.max(0, m.shakeTimer - dt);
        const s = Math.sin(m.shakeTimer * 44) * (m.shakeTimer / 0.36) * 0.16;
        m.moundMesh.rotation.z = s;
      } else {
        m.moundMesh.rotation.z = 0;
        if (m.kind === 'bubble' || m.kind === 'energy') {
          const pulse = 1 + Math.sin(elapsed * 3.2) * 0.04;
          m.moundMesh.scale.setScalar(
            (0.55 + (m.tapsRemaining / m.maxTaps) * 0.45) * pulse,
          );
        }
      }
    }

    // 2. Cause-and-Effect Chain Puzzle pulsing trigger ring & arcing projectile!
    const puzzle = this.activeChainPuzzle;
    if (puzzle) {
      if (!puzzle.triggered) {
        const pulse = 1 + Math.sin(elapsed * 4.2) * 0.1;
        puzzle.triggerRing.scale.set(pulse, pulse, 1);
        puzzle.triggerRing.rotation.z = elapsed * 0.85;
      } else if (!puzzle.completed) {
        puzzle.animProgress = Math.min(1, puzzle.animProgress + dt * 1.45);
        if (puzzle.projectile) {
          const t = puzzle.animProgress;
          const pos = new THREE.Vector3().lerpVectors(
            puzzle.triggerPos,
            puzzle.targetPos,
            t,
          );
          pos.y += Math.sin(t * Math.PI) * 3.2;
          puzzle.projectile.position.copy(pos);
          puzzle.projectile.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.55);
        }
        if (puzzle.animProgress >= 1) {
          puzzle.completed = true;
          if (puzzle.projectile) {
            this.fxGroup.remove(puzzle.projectile);
            (puzzle.projectile.material as THREE.Material).dispose();
            puzzle.projectile.geometry.dispose();
            puzzle.projectile = null;
          }
          this.spawnDiscoverySparks(
            puzzle.targetPos,
            puzzle.projectileColor,
            22,
            false,
          );
          const target = this.activeTargets.find(
            (item) => item.spec.id === puzzle.targetId,
          );
          if (target) {
            target.lockedByChainPuzzle = false;
            target.visual.visible = true;
            target.hitSphere.visible = true;
            target.revealAnim = 0.001;
          }
          this.requestShadowUpdate();
        }
      }
    }

    // 3. Leaping 3D dolphins from ocean taps!
    const aliveDolphins: LeapingDolphin[] = [];
    for (const d of this.dolphins) {
      d.progress += dt * 1.05;
      if (d.progress >= 1) {
        this.spawnDiscoverySparks(d.mesh.position, 0xe0f2fe, 8, false);
        this.fxGroup.remove(d.mesh);
        continue;
      }
      const t = d.progress;
      const forward = (t - 0.5) * 3.4;
      const arcY = -0.35 + Math.sin(t * Math.PI) * 1.95;
      d.mesh.position.set(
        d.origin.x + d.dir.x * forward,
        arcY,
        d.origin.z + d.dir.z * forward,
      );
      // Pitch dolphin nose along its parabolic trajectory!
      const yaw = Math.atan2(d.dir.x, d.dir.z);
      const pitch = -Math.cos(t * Math.PI) * 0.85;
      d.mesh.rotation.set(pitch, yaw, 0, 'YXZ');
      aliveDolphins.push(d);
    }
    this.dolphins = aliveDolphins;
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      if (typeof document !== 'undefined' && document.hidden) {
        this.clock.getDelta();
        return;
      }

      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;
      updateRealisticShaders(elapsed);
      updateGlobalCreatureShaders(elapsed);

      if (this.currentWorld) {
        this.currentWorld.update(elapsed, dt);
      }
      if (this.ambientParticles) {
        this.ambientParticles.update(elapsed, dt, this.currentTimeOfDay);
      }
      if (this.sunShafts) {
        this.sunShafts.update(elapsed, this.currentTimeOfDay);
      }

      const wasShadowAnimating = this.hasActiveShadowAnimation();
      this.updateHideouts(elapsed, dt);
      this.updatePuzzlesAndDolphins(elapsed, dt);
      this.updateTargets(elapsed, dt);
      this.updateBonusAndRainbow(elapsed, dt);
      this.updateWobbles(dt);
      this.updateSparks(dt);
      this.cameraRig.update(dt);
      this.updateNightFlashlight(dt);
      this.updateRadar();

      // Re-bake shadows ONLY while an item/hideout/prop/runaway is actively animating (~10 Hz)
      // plus 1 final clean bake the frame an animation finishes — ZERO shadow passes while orbiting!
      const isShadowAnimating = this.hasActiveShadowAnimation();
      if (this.shadowBakeCooldown > 0) {
        this.shadowBakeCooldown -= dt;
      }
      if (isShadowAnimating && this.shadowBakeCooldown <= 0) {
        this.requestShadowUpdate();
        this.shadowBakeCooldown = 0.1;
      } else if (wasShadowAnimating && !isShadowAnimating) {
        this.requestShadowUpdate();
      }

      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.cameraRig.camera);
      }

      if (this.pendingSnapshot) {
        this.fulfillPendingSnapshot();
      }

      if (rawDt > 0 && rawDt < 0.25) {
        this.updateDynamicFpsStabilizer(rawDt);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private updateNightFlashlight(dt: number): void {
    if (!this.flashlight.visible) return;

    // Position the virtual flashlight just above & behind the camera for dramatic depth
    const camPos = this.cameraRig.camera.position;
    this.flashlight.position.set(camPos.x, camPos.y + 1.4, camPos.z);

    if (this.hasPointerMoved) {
      this.flashlightRaycaster.setFromCamera(
        this.flashlightNdc,
        this.cameraRig.camera,
      );
      const hit = new THREE.Vector3();
      if (this.flashlightRaycaster.ray.intersectPlane(FLASHLIGHT_GROUND_PLANE, hit)) {
        hit.x = THREE.MathUtils.clamp(hit.x, -9.5, 9.5);
        hit.z = THREE.MathUtils.clamp(hit.z, -9.5, 9.5);
        this.flashlightAimGoal.copy(hit);
      }
    } else {
      this.flashlightAimGoal.copy(this.cameraRig.controls.target);
    }

    const alpha = 1 - Math.exp(-dt * 12);
    this.flashlightTarget.position.lerp(this.flashlightAimGoal, alpha);
    this.flashlightTarget.updateMatrixWorld();
  }

  private updateRadar(): void {
    if (!this.hintedId || this.hintMode !== 'radar') return;
    const target = this.activeTargets.find(
      (t) => t.spec.id === this.hintedId && !t.found,
    );
    if (!target) return;

    const cam = this.cameraRig.camera;
    const camDir = new THREE.Vector3();
    cam.getWorldDirection(camDir);

    const toTarget = new THREE.Vector3()
      .subVectors(target.root.position, cam.position)
      .normalize();
    const alignment = camDir.dot(toTarget);

    // Also measure horizontal side alignment (are we orbiting the target's side of the island?)
    const camXZ = new THREE.Vector2(cam.position.x, cam.position.z).normalize();
    const targetXZ = new THREE.Vector2(
      target.root.position.x,
      target.root.position.z,
    );
    const sideDot =
      targetXZ.length() > 0.6 ? camXZ.dot(targetXZ.normalize()) : 0.6;
    const dist = cam.position.distanceTo(target.root.position);

    let temp: RadarTemperature;
    let label: string;
    if (alignment > 0.94 && sideDot > 0.35 && dist < 17) {
      temp = 'hot';
      label = target.hiddenInHideoutId
        ? `🔥 Ganz heiß! Tippe ein Versteck an (${target.spec.name})!`
        : `🔥 Ganz heiß! ${target.spec.name} ist direkt vor dir!`;
    } else if (alignment > 0.84 && sideDot > -0.15) {
      temp = 'warm';
      label = `🌤️ Wärmer! ${target.spec.name} ist in dieser Richtung…`;
    } else {
      temp = 'cold';
      label = `🧊 Kalt – dreh die Welt weiter (${target.spec.name})!`;
    }

    const key = `${temp}:${label}`;
    if (key !== this.lastRadarKey) {
      this.lastRadarKey = key;
      this.callbacks.onRadarUpdate?.(temp, label);
    }
  }

  private updateHideouts(elapsed: number, dt: number): void {
    for (const h of this.activeHideouts) {
      if (!h.opened) {
        // Gentle periodic rustle/wiggle cue every ~3.8s so attentive kids spot secret hideouts!
        const cycle = (elapsed + h.wigglePhase) % 3.8;
        if (cycle < 0.45) {
          const w = Math.sin((cycle / 0.45) * Math.PI * 4) * 0.085;
          h.root.rotation.z = w;
          h.root.scale.set(1 + Math.abs(w) * 0.35, 1 - Math.abs(w) * 0.25, 1 + Math.abs(w) * 0.35);
        } else {
          h.root.rotation.z = 0;
          h.root.scale.set(1, 1, 1);
        }
        continue;
      }

      if (h.openAnim < 1) {
        h.openAnim = Math.min(1, h.openAnim + dt * 2.4);
        const ease = 1 - Math.pow(1 - h.openAnim, 3);
        h.root.rotation.z = 0;
        h.root.scale.set(1, 1, 1);

        if (
          h.kind === 'crate' ||
          h.kind === 'barrel' ||
          h.kind === 'pod' ||
          h.kind === 'clam'
        ) {
          // Swing hinged lid wide open
          for (const lid of h.movingParts) {
            lid.rotation.x = -Math.PI * 0.78 * ease;
          }
        } else {
          // Part foliage / haystack tufts outward so the revealed treasure stands completely clear!
          for (const tuft of h.movingParts) {
            tuft.rotation.x = 1.02 * ease;
            tuft.scale.setScalar(1 - ease * 0.32);
          }
        }
      }
    }
  }

  private updateBonusAndRainbow(elapsed: number, dt: number): void {
    if (this.bonusTarget) {
      const b = this.bonusTarget;
      if (b.found) {
        if (b.foundAnim < 1) {
          b.foundAnim = Math.min(1, b.foundAnim + dt * 2.0);
          b.root.position.y = b.baseY + Math.sin(b.foundAnim * Math.PI) * 1.8;
          b.root.rotation.y += dt * 9.0;
          b.root.scale.setScalar(
            b.foundAnim < 0.45
              ? 1 + b.foundAnim * 0.8
              : Math.max(0.001, (1 - b.foundAnim) * 2.2),
          );
        } else {
          b.root.visible = false;
        }
      } else {
        b.root.rotation.y = elapsed * 1.1;
        b.root.position.y = b.baseY + Math.sin(elapsed * 2.8) * 0.08;
      }
    }

    if (this.rainbowGroup && this.rainbowTimer > 0) {
      this.rainbowTimer -= dt;
      const age = 8.0 - this.rainbowTimer;
      const grow = Math.min(1, age * 1.25);
      const ease = 1 - Math.pow(1 - grow, 3);
      this.rainbowGroup.scale.setScalar(0.08 + ease * 0.92);

      const fade = this.rainbowTimer < 1.5 ? Math.max(0, this.rainbowTimer / 1.5) : 1;
      this.rainbowGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = 0.72 * fade;
        }
      });

      if (this.rainbowTimer <= 0) {
        this.scene.remove(this.rainbowGroup);
        this.rainbowGroup = null;
      }
    }
  }

  private updateWobbles(dt: number): void {
    const remaining: PropWobble[] = [];
    for (const w of this.wobbles) {
      w.elapsed += dt;
      if (w.elapsed >= w.duration) {
        w.obj.scale.copy(w.baseScale);
        continue;
      }
      const t = w.elapsed / w.duration;
      const wave = Math.sin(t * Math.PI * 3) * (1 - t) * 0.14;
      w.obj.scale.set(
        w.baseScale.x * (1 - wave * 0.6),
        w.baseScale.y * (1 + wave),
        w.baseScale.z * (1 - wave * 0.6),
      );
      remaining.push(w);
    }
    this.wobbles = remaining;
  }

  private updateSparks(dt: number): void {
    const alive: SparkParticle[] = [];
    for (const p of this.sparks) {
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        continue;
      }
      const prog = p.life / p.maxLife;
      if (!p.isSmoke) {
        p.vel.y -= 5.8 * dt;
      } else {
        p.vel.multiplyScalar(0.96);
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.isSmoke) {
        p.mesh.scale.setScalar(0.7 + prog * 2.2);
      } else {
        p.mesh.rotation.y += dt * 6;
        p.mesh.scale.setScalar(Math.max(0.05, 1 - prog));
      }
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - prog) * (p.isSmoke ? 0.65 : 0.95);
      alive.push(p);
    }
    this.sparks = alive;
  }

  private updateTargets(elapsed: number, dt: number): void {
    for (let i = 0; i < this.activeTargets.length; i++) {
      const t = this.activeTargets[i];

      if (t.found) {
        if (t.foundAnim < 1) {
          t.foundAnim = Math.min(1, t.foundAnim + dt * 1.9);
          const p = t.foundAnim;
          const jump = Math.sin(p * Math.PI) * 1.65;
          t.root.position.y = t.baseY + jump;
          t.visual.rotation.y += dt * 9.5;
          // Playful celebratory victory flip!
          t.visual.rotation.x = Math.sin(p * Math.PI * 2) * 0.48;
          const s = p < 0.45 ? 1 + p * 0.75 : Math.max(0.001, (1 - p) * 2.1);
          t.root.scale.setScalar(s);
        } else {
          t.root.visible = false;
        }
        continue;
      }

      const isConcealed =
        t.hiddenInHideoutId !== null ||
        t.hiddenInDigMoundId !== null ||
        t.lockedByChainPuzzle;

      // Playful Runaway animals move naturally between verified 0-clipping spots using
      // species-appropriate locomotion (diagonal leg-stride trot, waddle, swim, fly, scuttle, or frog hop)!
      let hopLift = 0;
      const loco = ANIMATED_ANIMAL_IDS.has(t.spec.id) || t.spec.id === 'ufo'
        ? getAnimalLocomotion(t.spec.id)
        : null;

      if (t.runaway && !isConcealed && this.hintedId !== t.spec.id) {
        const rw = t.runaway;
        const gait = loco?.gait ?? 'trot';
        if (!rw.hopping) {
          rw.walkBlend = Math.max(0, rw.walkBlend - dt * 5.0);
          t.visual.rotation.x = THREE.MathUtils.lerp(t.visual.rotation.x, 0, Math.min(1, dt * 8));
          rw.waitTimer -= dt;
          if (rw.waitTimer <= 0 && rw.waypoints.length >= 2) {
            const nextIdx = (rw.currentIdx + 1) % rw.waypoints.length;
            rw.hopStart.copy(t.root.position);
            rw.hopStart.y = t.baseY;
            rw.hopEnd.copy(rw.waypoints[nextIdx]);
            rw.currentIdx = nextIdx;
            rw.hopping = true;
            rw.hopProgress = 0;
            rw.dustTimer = 0.12;
            this.callbacks.onRunawayHop?.();
          }
        } else {
          const dist = Math.max(
            0.9,
            Math.hypot(rw.hopEnd.x - rw.hopStart.x, rw.hopEnd.z - rw.hopStart.z),
          );
          const travelSpeed = loco?.speed ?? 1.45;
          rw.hopProgress = Math.min(1, rw.hopProgress + (dt * travelSpeed) / dist);
          const p = rw.hopProgress;
          const ease = p * p * (3 - 2 * p);

          const nextX = THREE.MathUtils.lerp(rw.hopStart.x, rw.hopEnd.x, ease);
          const nextZ = THREE.MathUtils.lerp(rw.hopStart.z, rw.hopEnd.z, ease);
          t.root.position.x = nextX;
          t.root.position.z = nextZ;

          // Follow actual terrain height along the path for grounded walkers/trotters/scuttlers!
          const interpY = THREE.MathUtils.lerp(rw.hopStart.y, rw.hopEnd.y, ease);
          if (
            this.currentWorld &&
            (gait === 'trot' || gait === 'waddle' || gait === 'scuttle' || gait === 'hop')
          ) {
            const startGround = this.currentWorld.getGroundY(rw.hopStart.x, rw.hopStart.z);
            const endGround = this.currentWorld.getGroundY(rw.hopEnd.x, rw.hopEnd.z);
            const footOffset = THREE.MathUtils.lerp(
              rw.hopStart.y - startGround,
              rw.hopEnd.y - endGround,
              ease,
            );
            t.baseY = this.currentWorld.getGroundY(nextX, nextZ) + footOffset;
          } else {
            t.baseY = interpY;
          }
          t.placedPos.set(nextX, t.baseY, nextZ);

          // Advance leg-stride / wingbeat cycle & smooth GPU shader blend
          const strideFreq = loco?.strideFreq ?? 10.5;
          const endFade = Math.min(1, p * 6, (1 - p) * 6);
          rw.walkBlend = THREE.MathUtils.lerp(rw.walkBlend, endFade, Math.min(1, dt * 12));
          rw.walkPhase += dt * strideFreq * (0.45 + 0.55 * endFade);

          // Turn smoothly head-first along travel vector (crabs scuttle sideways!)
          const travelYaw = Math.atan2(
            rw.hopEnd.x - rw.hopStart.x,
            rw.hopEnd.z - rw.hopStart.z,
          );
          const targetYaw = gait === 'scuttle' ? travelYaw + Math.PI * 0.5 : travelYaw;
          t.visual.rotation.y = lerpAngle(t.visual.rotation.y, targetYaw, Math.min(1, dt * 11));
          t.baseRotY = targetYaw;

          if (gait === 'trot') {
            // Natural grounded 4-legged trot: tiny rhythmic hoof bounce + gentle body roll
            hopLift = Math.abs(Math.sin(rw.walkPhase)) * 0.036 * rw.walkBlend;
            t.visual.rotation.z = Math.sin(rw.walkPhase) * 0.055 * rw.walkBlend;
            t.visual.rotation.x = Math.cos(rw.walkPhase * 2) * 0.035 * rw.walkBlend;
          } else if (gait === 'waddle') {
            // Playful bipedal duck/chicken/penguin waddle right on the ground
            hopLift = Math.abs(Math.sin(rw.walkPhase)) * 0.032 * rw.walkBlend;
            t.visual.rotation.z = Math.sin(rw.walkPhase) * 0.14 * rw.walkBlend;
            t.visual.rotation.x = Math.abs(Math.sin(rw.walkPhase)) * 0.05 * rw.walkBlend;
          } else if (gait === 'scuttle') {
            // Rapid sideways beach crab scuttle
            hopLift = Math.abs(Math.sin(rw.walkPhase * 1.3)) * 0.018 * rw.walkBlend;
            t.visual.rotation.z = Math.sin(rw.walkPhase) * 0.07 * rw.walkBlend;
            t.visual.rotation.x = 0;
          } else if (gait === 'hop') {
            // Authentic multi-hop frog jumps (2 crisp small arched hops instead of 1 giant launch!)
            const hopCount = Math.max(2, Math.round(dist / 1.15));
            const sub = (p * hopCount) % 1;
            hopLift = Math.sin(sub * Math.PI) * 0.34;
            t.visual.rotation.x = -Math.cos(sub * Math.PI) * 0.24;
            t.visual.rotation.z = 0;
          } else if (gait === 'swim') {
            // Smooth underwater glide (never jumps out of the reef!)
            hopLift = Math.sin(p * Math.PI) * 0.18 + Math.sin(rw.walkPhase * 0.5) * 0.04;
            t.visual.rotation.z = Math.sin(rw.walkPhase * 0.6) * 0.08;
            t.visual.rotation.x = -Math.cos(p * Math.PI) * 0.1;
          } else if (gait === 'fly') {
            // Graceful banking flight arc with active wingbeats
            hopLift = Math.sin(p * Math.PI) * 0.72 + Math.sin(rw.walkPhase) * 0.05;
            t.visual.rotation.x = -Math.cos(p * Math.PI) * 0.18;
            t.visual.rotation.z = Math.sin(p * Math.PI) * 0.18;
          } else {
            // Smooth gliding hover (UFO)
            hopLift = Math.sin(p * Math.PI) * 0.42;
            t.visual.rotation.z = Math.sin(p * Math.PI) * 0.16;
            t.visual.rotation.x = 0;
          }

          // Subtle footstep dust puffs under trotting/waddling feet
          rw.dustTimer -= dt;
          if (
            rw.dustTimer <= 0 &&
            (gait === 'trot' || gait === 'waddle' || gait === 'scuttle') &&
            rw.walkBlend > 0.4
          ) {
            rw.dustTimer = 0.38;
            this.spawnDiscoverySparks(
              new THREE.Vector3(nextX, t.baseY + 0.05, nextZ),
              0xe7dec8,
              2,
              true,
            );
          }

          if (rw.hopProgress >= 1) {
            rw.hopping = false;
            rw.waitTimer = 4.6 + (i % 3) * 1.4;
            t.visual.rotation.x = 0;
            t.visual.rotation.z = 0;
          }
        }
      }

      // Cheerful pop-out arc when newly revealed from an interactive hideout / dig mound / chain puzzle!
      let revealLift = 0;
      if (!isConcealed && t.revealAnim > 0 && t.revealAnim < 1) {
        t.revealAnim = Math.min(1, t.revealAnim + dt * 2.6);
        revealLift = Math.sin(t.revealAnim * Math.PI) * 0.65;
        const popScale = 0.55 + Math.min(1, t.revealAnim * 1.4) * 0.45;
        t.root.scale.setScalar(popScale);
        if (t.revealAnim >= 1) {
          t.root.scale.setScalar(1);
        }
      }

      const amp = t.spec.floatAmp ?? 0;
      const isHinted = this.hintedId === t.spec.id && this.hintMode !== 'radar';
      if (isHinted) {
        const hop = Math.abs(Math.sin(elapsed * 4.5)) * 0.26;
        t.root.position.y = t.baseY + hop + revealLift + hopLift;
        t.hintRing.rotation.z = elapsed * 2.2;
        const pulse = 1 + Math.sin(elapsed * 6) * 0.16;
        t.hintRing.scale.set(pulse, pulse, 1);
        if (this.hintMode === 'beacon') {
          t.hintBeacon.rotation.y = elapsed * 1.4;
          const bMat = t.hintBeacon.material as THREE.MeshBasicMaterial;
          bMat.opacity = 0.24 + Math.sin(elapsed * 4.2) * 0.14;
        }
      } else if (amp > 0) {
        t.root.position.y =
          t.baseY + Math.sin(elapsed * 2.1 + i) * amp + revealLift + hopLift;
      } else {
        t.root.position.y = t.baseY + revealLift + hopLift;
      }

      // Drive GPU leg-stride / wing-flap / swim vertex shaders every frame!
      if (t.creatureShader) {
        if (t.runaway) {
          t.creatureShader.update(elapsed, t.runaway.walkPhase, t.runaway.walkBlend);
        } else {
          t.creatureShader.update(elapsed, 0, 0);
        }
      }

      // Subtle natural idle look-around & breathing while standing still
      if (ANIMATED_ANIMAL_IDS.has(t.spec.id) && !t.runaway?.hopping) {
        t.visual.rotation.z = Math.sin(elapsed * 1.8 + i * 1.3) * 0.032;
        t.visual.rotation.y =
          t.baseRotY + Math.sin(elapsed * 1.1 + i * 0.9) * 0.14;
      } else if (SPINNING_TREASURE_IDS.has(t.spec.id)) {
        t.visual.rotation.y += dt * 0.85;
      }
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    setPropUpgradeShadowListener(null);
    this.picker.dispose();
    this.cameraRig.dispose();
    this.disposePostProcessing();
    if (this.envRT) this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
  }
}

function enableShadows(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = !obj.userData?.noShadowCast;
      obj.receiveShadow = true;
    }
  });
}
