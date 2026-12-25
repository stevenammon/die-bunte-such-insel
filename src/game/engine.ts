import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  createPhysicalSky,
  tryLoadHdriEnvironment,
  WORLD_SKY_PRESETS,
} from '../graphics/atmosphere';
import type {
  ActiveTarget,
  BuiltWorld,
  Difficulty,
  WorldConfig,
} from '../types/game';
import { buildWorld } from '../worlds';
import { createObjectMesh, tryUpgradeWithGltf } from '../objects';
import { measureLocalBox, resolveSafePlacement } from './antiClipping';
import { CameraRig } from './cameraRig';
import { createHintRing, createHitSphere, TargetPicker } from './raycaster';

export interface EngineCallbacks {
  isInputBlocked: () => boolean;
  onTargetFound: (target: ActiveTarget, clientX: number, clientY: number) => void;
}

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

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;

  private currentWorld: BuiltWorld | null = null;
  private targetGroup = new THREE.Group();
  private activeTargets: ActiveTarget[] = [];
  private hintedId: string | null = null;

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

    // Physically grounded outdoor daylight rig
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

    this.cameraRig = new CameraRig(
      this.renderer.domElement,
      width / Math.max(1, height),
    );

    // Photorealistic Post-Processing: GTAO contact shadows + subtle UnrealBloom + ACES Output
    this.initPostProcessing(width, height);

    this.picker = new TargetPicker({
      domElement: this.renderer.domElement,
      camera: this.cameraRig.camera,
      getTargets: () => this.activeTargets,
      isInputBlocked: callbacks.isInputBlocked,
      onTargetPick: (target, cx, cy) => {
        if (!target.found) {
          callbacks.onTargetFound(target, cx, cy);
        }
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
      // Graceful fallback to direct renderer on constrained WebGL hardware
      this.composer = null;
      this.gtaoPass = null;
      this.bloomPass = null;
    }
  }

  private applyWorldAtmosphere(config: WorldConfig, seq: number): void {
    const preset = WORLD_SKY_PRESETS[config.id];

    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      this.skyMesh = null;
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
      this.sunLight.color.setHex(config.sunColor);
      this.sunLight.intensity = config.sunIntensity * 1.45;
      this.fillLight.position
        .set(-sunDirection.x, 0.45, -sunDirection.z)
        .normalize()
        .multiplyScalar(20);

      const pmremScene = new THREE.Scene();
      const { sky: envSky } = createPhysicalSky(preset);
      pmremScene.add(envSky);
      this.envRT = this.pmremGenerator.fromScene(pmremScene, 0.02);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.85;
    } else {
      this.scene.background = new THREE.Color(0x050814);
      this.sunLight.position.set(...config.sunPos);
      this.sunLight.color.setHex(0xeef6ff);
      this.sunLight.intensity = 2.6;
      const room = new RoomEnvironment();
      this.envRT = this.pmremGenerator.fromScene(room, 0.04);
      room.dispose();
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.65;
    }

    this.hemiLight.color.setHex(config.hemiSkyColor);
    this.hemiLight.groundColor.setHex(config.hemiGroundColor);

    // Optional async upgrade if a real .hdr environment is configured in public/hdri/manifest.json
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

  loadLevel(config: WorldConfig, difficulty: Difficulty): void {
    this.loadSeq += 1;
    const seq = this.loadSeq;
    this.hintedId = null;

    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.group);
      this.currentWorld = null;
    }
    this.scene.remove(this.targetGroup);
    this.targetGroup = new THREE.Group();
    this.targetGroup.name = 'hidden-targets';
    this.scene.add(this.targetGroup);
    this.activeTargets = [];

    this.applyWorldAtmosphere(config, seq);

    const world = buildWorld(config.id);
    this.currentWorld = world;
    this.scene.add(world.group);

    const placedBoxes: THREE.Box3[] = [];
    for (const spec of config.items) {
      const visual = createObjectMesh(spec.id);
      const scaleMult =
        (spec.scale ?? 1) * (difficulty === 'knifflig' ? 0.74 : 0.86);
      visual.scale.multiplyScalar(scaleMult);
      if (spec.rotY !== undefined) {
        visual.rotation.y = spec.rotY;
      }

      enableShadows(visual);

      const localBox = measureLocalBox(visual);
      const placement = resolveSafePlacement(
        spec,
        localBox,
        world,
        difficulty,
        placedBoxes,
        config.cameraPos,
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

      this.targetGroup.add(root);

      const target: ActiveTarget = {
        spec,
        root,
        visual,
        hitSphere,
        hintRing,
        found: false,
        foundAnim: 0,
        baseY: placement.position.y,
        placedPos: placement.position.clone(),
        worldBox: placement.worldBox,
      };
      this.activeTargets.push(target);

      void tryUpgradeWithGltf(spec.id, localBox).then((gltfVisual) => {
        if (!gltfVisual || this.disposed || this.loadSeq !== seq) return;
        if (spec.rotY !== undefined) {
          gltfVisual.rotation.y += spec.rotY;
        }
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
    target.hitSphere.visible = false;
  }

  focusHint(itemId: string): ActiveTarget | null {
    const target = this.activeTargets.find(
      (t) => t.spec.id === itemId && !t.found,
    );
    if (!target) return null;

    this.hintedId = itemId;
    for (const t of this.activeTargets) {
      t.hintRing.visible = t.spec.id === itemId && !t.found;
    }
    this.cameraRig.flyToTarget(target.root.position);
    return target;
  }

  getActiveTargets(): readonly ActiveTarget[] {
    return this.activeTargets;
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
      this.cameraRig.update(dt);

      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.cameraRig.camera);
      }
    };
    this.rafId = requestAnimationFrame(tick);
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
        const hop = Math.abs(Math.sin(elapsed * 4.5)) * 0.28;
        t.root.position.y = t.baseY + hop;
        t.hintRing.rotation.z = elapsed * 2.2;
        const pulse = 1 + Math.sin(elapsed * 6) * 0.16;
        t.hintRing.scale.set(pulse, pulse, 1);
      } else if (amp > 0) {
        t.root.position.y = t.baseY + Math.sin(elapsed * 2.1 + i) * amp;
      } else {
        t.root.position.y = t.baseY;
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
