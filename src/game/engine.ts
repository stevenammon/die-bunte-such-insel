import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  createNightStarDome,
  createPhysicalSky,
  getSkyPresetForTime,
  tryLoadHdriEnvironment,
} from '../graphics/atmosphere';
import type {
  ActiveTarget,
  BuiltWorld,
  Difficulty,
  TimeOfDay,
  WorldConfig,
} from '../types/game';
import { buildWorld } from '../worlds';
import { createObjectMesh, tryUpgradeWithGltf } from '../objects';
import { measureLocalBox, resolveSafePlacement } from './antiClipping';
import { CameraRig } from './cameraRig';
import {
  createHintBeacon,
  createHintRing,
  createHitSphere,
  TargetPicker,
} from './raycaster';

export interface EngineCallbacks {
  isInputBlocked: () => boolean;
  onTargetFound: (target: ActiveTarget, clientX: number, clientY: number) => void;
  onPropTapped?: (obstacleId: string) => void;
  onCameraReset?: () => void;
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
]);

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
]);

const SHARED_SPARK_GEO = new THREE.OctahedronGeometry(0.08, 0);
const SHARED_SMOKE_GEO = new THREE.SphereGeometry(0.14, 10, 8);

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly cameraRig: CameraRig;
  private readonly picker: TargetPicker;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private composer: EffectComposer | null = null;
  private gtaoPass: GTAOPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private skyMesh: THREE.Object3D | null = null;
  private nightStars: THREE.Points | null = null;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;

  private currentWorld: BuiltWorld | null = null;
  private currentConfig: WorldConfig | null = null;
  private currentTimeOfDay: TimeOfDay = 'day';
  private targetGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private activeTargets: ActiveTarget[] = [];
  private hintedId: string | null = null;
  private hintMode: 'beacon' | 'fly' = 'fly';

  private wobbles: PropWobble[] = [];
  private sparks: SparkParticle[] = [];

  private rafId: number | null = null;
  private readonly clock = new THREE.Clock();
  private disposed = false;
  private loadSeq = 0;

  private readonly handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.cameraRig.resize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.gtaoPass) {
      this.gtaoPass.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
  };

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 65;
    this.sunLight.shadow.camera.left = -12.5;
    this.sunLight.shadow.camera.right = 12.5;
    this.sunLight.shadow.camera.top = 12.5;
    this.sunLight.shadow.camera.bottom = -12.5;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x9ec5e8, 0.52);
    this.fillLight.position.set(-14, 9, -12);
    this.scene.add(this.fillLight);

    this.scene.add(this.targetGroup);
    this.scene.add(this.fxGroup);

    this.cameraRig = new CameraRig(
      this.renderer.domElement,
      width / Math.max(1, height),
    );

    this.initPostProcessing(width, height);

    this.picker = new TargetPicker({
      domElement: this.renderer.domElement,
      camera: this.cameraRig.camera,
      getTargets: () => this.activeTargets,
      getWorldGroup: () => this.currentWorld?.group ?? null,
      isInputBlocked: callbacks.isInputBlocked,
      onTargetPick: (target, cx, cy) => {
        if (!target.found) {
          this.spawnDiscoverySparks(target.root.position, 0xfacc15, 14, false);
          callbacks.onTargetFound(target, cx, cy);
        }
      },
      onPropPick: (obstacleId, propRoot, point) => {
        this.triggerPropWobble(propRoot);
        if (obstacleId.includes('cannon')) {
          this.spawnDiscoverySparks(point, 0xe2e8f0, 8, true);
        } else {
          this.spawnDiscoverySparks(point, 0xfff3b0, 6, false);
        }
        callbacks.onPropTapped?.(obstacleId);
      },
      onEmptyDoubleTap: () => {
        this.cameraRig.resetToDefault();
        callbacks.onCameraReset?.();
      },
    });

    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private initPostProcessing(width: number, height: number): void {
    try {
      const composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
      gtaoPass.blendIntensity = 0.62;
      gtaoPass.updateGtaoMaterial({
        radius: 0.48,
        distanceExponent: 1.75,
        thickness: 1.1,
        samples: 8,
        scale: 1.0,
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 4,
        rings: 2,
        samples: 6,
      });
      composer.addPass(gtaoPass);

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.2,
        0.42,
        0.95,
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      this.composer = composer;
      this.gtaoPass = gtaoPass;
      this.bloomPass = bloomPass;
    } catch {
      this.composer = null;
      this.gtaoPass = null;
      this.bloomPass = null;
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

    this.renderer.toneMappingExposure = preset.exposure;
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
      this.scene.environmentIntensity = timeOfDay === 'sunset' ? 0.72 : 0.85;
    } else {
      // Deep Space or Starry Night sky
      this.scene.background = new THREE.Color(
        preset.showNightStars ? 0x091124 : 0x050814,
      );
      if (preset.showNightStars) {
        this.nightStars = createNightStarDome();
        this.scene.add(this.nightStars);
      }
      this.sunLight.position.set(...config.sunPos);
      this.sunLight.color.setHex(preset.sunColor);
      this.sunLight.intensity =
        (config.id === 'space' ? 2.6 : 1.8) * preset.sunIntensityMult;
      this.fillLight.intensity = preset.showNightStars ? 0.25 : 0.45;

      const room = new RoomEnvironment();
      this.envRT = this.pmremGenerator.fromScene(room, 0.04);
      room.dispose();
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = preset.showNightStars ? 0.34 : 0.65;
    }

    this.hemiLight.color.setHex(
      timeOfDay === 'day' ? config.hemiSkyColor : preset.hemiSky,
    );
    this.hemiLight.groundColor.setHex(
      timeOfDay === 'day' ? config.hemiGroundColor : preset.hemiGround,
    );
    this.hemiLight.intensity = preset.hemiIntensity;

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
        timeOfDay === 'night' ? 0.34 : timeOfDay === 'sunset' ? 0.26 : 0.2;
      this.bloomPass.threshold = timeOfDay === 'night' ? 0.78 : 0.95;
    }

    // Optional async HDRI upgrade during daylight
    if (timeOfDay === 'day') {
      void tryLoadHdriEnvironment(config.id, this.pmremGenerator).then((hdrRT) => {
        if (!hdrRT || this.disposed || this.loadSeq !== seq) {
          hdrRT?.dispose();
          return;
        }
        if (this.envRT) this.envRT.dispose();
        this.envRT = hdrRT;
        this.scene.environment = hdrRT.texture;
        this.scene.environmentIntensity = 1.0;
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
  ): void {
    this.loadSeq += 1;
    const seq = this.loadSeq;
    this.currentConfig = config;
    this.currentTimeOfDay = timeOfDay;
    this.hintedId = null;
    this.wobbles = [];

    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.group);
      this.currentWorld = null;
    }
    this.scene.remove(this.targetGroup);
    this.targetGroup = new THREE.Group();
    this.targetGroup.name = 'hidden-targets';
    this.scene.add(this.targetGroup);
    this.activeTargets = [];

    const world = buildWorld(config.id);
    this.currentWorld = world;
    this.scene.add(world.group);

    this.applyWorldAtmosphere(config, timeOfDay, seq);

    const placedBoxes: THREE.Box3[] = [];
    for (const spec of config.items) {
      const visual = createObjectMesh(spec.id);
      const scaleMult =
        (spec.scale ?? 1) * (difficulty === 'knifflig' ? 0.74 : 0.86);
      visual.scale.multiplyScalar(scaleMult);
      const baseRotY = spec.rotY ?? 0;
      visual.rotation.y = baseRotY;

      enableShadows(visual);

      const localBox = measureLocalBox(visual);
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

      const hitSphere = createHitSphere(localBox, difficulty, spec.hitRadius);
      hitSphere.name = `hit-${spec.id}`;
      root.add(hitSphere);

      const hintRing = createHintRing(localBox);
      root.add(hintRing);

      const hintBeacon = createHintBeacon(localBox);
      root.add(hintBeacon);

      this.targetGroup.add(root);

      const target: ActiveTarget = {
        spec,
        root,
        visual,
        hitSphere,
        hintRing,
        hintBeacon,
        found: false,
        foundAnim: 0,
        baseY: placement.position.y,
        baseRotY,
        placedPos: placement.position.clone(),
        worldBox: placement.worldBox,
      };
      this.activeTargets.push(target);

      void tryUpgradeWithGltf(spec.id, localBox).then((gltfVisual) => {
        if (!gltfVisual || this.disposed || this.loadSeq !== seq) return;
        gltfVisual.rotation.y += baseRotY;
        enableShadows(gltfVisual);
        root.remove(target.visual);
        target.visual = gltfVisual;
        root.add(gltfVisual);
      });
    }

    this.cameraRig.setView(config.cameraPos, config.cameraTarget);
  }

  markTargetFound(itemId: string): void {
    const target = this.activeTargets.find((t) => t.spec.id === itemId);
    if (!target) return;
    target.found = true;
    target.foundAnim = 0.001;
    target.hintRing.visible = false;
    target.hintBeacon.visible = false;
    target.hitSphere.visible = false;
  }

  /**
   * Shows a hint for `itemId`:
   * - `mode === 'fly'`: flies camera right to the object + pulsing ring (Normal / Knifflig stage 2)
   * - `mode === 'beacon'`: raises a shimmering golden sky-beam without auto-moving camera (Knifflig stage 1!)
   */
  focusHint(itemId: string, mode: 'beacon' | 'fly' = 'fly'): ActiveTarget | null {
    const target = this.activeTargets.find(
      (t) => t.spec.id === itemId && !t.found,
    );
    if (!target) return null;

    this.hintedId = itemId;
    this.hintMode = mode;
    for (const t of this.activeTargets) {
      const isMatch = t.spec.id === itemId && !t.found;
      t.hintRing.visible = isMatch;
      t.hintBeacon.visible = isMatch && mode === 'beacon';
    }
    if (mode === 'fly') {
      this.cameraRig.flyToTarget(target.root.position);
    }
    return target;
  }

  resetCamera(): void {
    this.cameraRig.resetToDefault();
  }

  getActiveTargets(): readonly ActiveTarget[] {
    return this.activeTargets;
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

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      if (this.currentWorld) {
        this.currentWorld.update(elapsed, dt);
      }

      this.updateTargets(elapsed, dt);
      this.updateWobbles(dt);
      this.updateSparks(dt);
      this.cameraRig.update(dt);

      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.cameraRig.camera);
      }
    };
    this.rafId = requestAnimationFrame(tick);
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
          t.foundAnim = Math.min(1, t.foundAnim + dt * 2.2);
          const p = t.foundAnim;
          const jump = Math.sin(p * Math.PI) * 1.45;
          t.root.position.y = t.baseY + jump;
          t.visual.rotation.y += dt * 7.5;
          const s = p < 0.45 ? 1 + p * 0.7 : Math.max(0.001, (1 - p) * 2.1);
          t.root.scale.setScalar(s);
        } else {
          t.root.visible = false;
        }
        continue;
      }

      const amp = t.spec.floatAmp ?? 0;
      const isHinted = this.hintedId === t.spec.id;
      if (isHinted) {
        const hop = Math.abs(Math.sin(elapsed * 4.5)) * 0.26;
        t.root.position.y = t.baseY + hop;
        t.hintRing.rotation.z = elapsed * 2.2;
        const pulse = 1 + Math.sin(elapsed * 6) * 0.16;
        t.hintRing.scale.set(pulse, pulse, 1);
        if (this.hintMode === 'beacon') {
          t.hintBeacon.rotation.y = elapsed * 1.4;
          const bMat = t.hintBeacon.material as THREE.MeshBasicMaterial;
          bMat.opacity = 0.24 + Math.sin(elapsed * 4.2) * 0.14;
        }
      } else if (amp > 0) {
        t.root.position.y = t.baseY + Math.sin(elapsed * 2.1 + i) * amp;
      } else {
        t.root.position.y = t.baseY;
      }

      // Lively idle animations so living animals & gleaming treasures feel alive!
      if (ANIMATED_ANIMAL_IDS.has(t.spec.id)) {
        t.visual.rotation.z = Math.sin(elapsed * 2.4 + i * 1.3) * 0.065;
        t.visual.rotation.y =
          t.baseRotY + Math.sin(elapsed * 1.3 + i * 0.9) * 0.16;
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
    this.picker.dispose();
    this.cameraRig.dispose();
    this.gtaoPass?.dispose();
    this.composer?.dispose();
    if (this.envRT) this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
  }
}

function enableShadows(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}
