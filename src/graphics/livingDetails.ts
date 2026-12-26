import * as THREE from 'three';
import type { TimeOfDay, WorldId } from '../types/game';
import { clearcoatMat, plushMat } from '../worlds/shared/materials';
import { upgradePropWithScannedGltf } from '../worlds/shared/propAssets';

// ============================================================================
// 1. VOLUMETRIC GOLDEN SUNBEAMS (GOD RAYS) FOR OUTDOOR WORLDS
// ============================================================================

let cachedSunbeamTex: THREE.CanvasTexture | null = null;

function getSunbeamTexture(): THREE.CanvasTexture | null {
  if (cachedSunbeamTex) return cachedSunbeamTex;
  if (typeof document === 'undefined') return null;

  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Soft vertical + horizontal feathered volumetric light cone gradient
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1); // 0 top .. 1 bottom
    const vFade = Math.sin(v * Math.PI) * (1 - v * 0.25);
    for (let x = 0; x < w; x++) {
      const u = (x / (w - 1)) * 2 - 1; // -1..1
      const hFade = Math.pow(Math.max(0, 1 - Math.abs(u)), 2.2);
      const streak = 0.72 + 0.28 * Math.sin(u * 9.0 + v * 1.4);
      const alpha = Math.max(0, Math.min(1, vFade * hFade * streak));
      const idx = (y * w + x) * 4;
      img.data[idx] = 255;
      img.data[idx + 1] = 244;
      img.data[idx + 2] = 205;
      img.data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSunbeamTex = tex;
  return tex;
}

export interface SunShaftController {
  group: THREE.Group;
  update: (elapsed: number, timeOfDay: TimeOfDay) => void;
  dispose: () => void;
}

const SUNSHAFT_WORLDS = new Set<WorldId>([
  'island',
  'pirate',
  'forest',
  'alps',
  'castle',
  'dino',
  'farm',
]);

/**
 * Creates gentle volumetric golden sunbeams slanting down across outdoor landscapes
 * (automatically warms at golden sunset and fades out cleanly at night).
 */
export function createGoldenSunShafts(worldId: WorldId): SunShaftController | null {
  if (!SUNSHAFT_WORLDS.has(worldId)) return null;

  const group = new THREE.Group();
  group.name = `sun-shafts-${worldId}`;

  const tex = getSunbeamTexture();
  const baseOpacity =
    worldId === 'forest' || worldId === 'dino'
      ? 0.12
      : worldId === 'alps'
        ? 0.085
        : 0.075;

  const mat = new THREE.MeshBasicMaterial({
    color: 0xfff0c2,
    map: tex ?? null,
    transparent: true,
    opacity: baseOpacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const geo = new THREE.PlaneGeometry(4.2, 16.5);
  const placements: [number, number, number, number][] = [
    [-4.2, 7.2, -3.5, 0.25],
    [2.8, 7.6, -2.2, -0.35],
    [-0.6, 7.4, 2.4, 0.55],
    [4.6, 7.1, 2.8, -0.15],
  ];

  const shafts: THREE.Mesh[] = [];
  for (const [x, y, z, ry] of placements) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(0.18, ry, -0.32);
    m.raycast = () => {};
    group.add(m);
    shafts.push(m);
  }

  const dayColor = new THREE.Color(0xfff2c8);
  const sunsetColor = new THREE.Color(0xffb56b);

  return {
    group,
    update: (elapsed: number, timeOfDay: TimeOfDay) => {
      if (timeOfDay === 'night') {
        group.visible = false;
        return;
      }
      group.visible = true;
      mat.color.copy(timeOfDay === 'sunset' ? sunsetColor : dayColor);
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 0.65);
      mat.opacity =
        baseOpacity * (timeOfDay === 'sunset' ? 1.35 : 1.0) * pulse;
      shafts.forEach((s, i) => {
        s.rotation.y += Math.sin(elapsed * 0.22 + i) * 0.0005;
      });
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

// ============================================================================
// 2. ANIMATED SHORELINE SURF FOAM WAVES (ISLAND & PIRATE BAY)
// ============================================================================

let cachedSurfTex: THREE.CanvasTexture | null = null;

function getSurfFoamTexture(): THREE.CanvasTexture | null {
  if (cachedSurfTex) return cachedSurfTex;
  if (typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const ang = Math.atan2(ny, nx);
      const waveEdge = 0.8 + 0.045 * Math.sin(ang * 3 + 1.2) + 0.03 * Math.cos(ang * 5);
      const ringDist = Math.abs(r - waveEdge);
      const band = Math.max(0, 1 - ringDist / 0.095);
      const lace = 0.55 + 0.45 * Math.sin(ang * 24 + r * 35) * Math.cos(ang * 15 - r * 20);
      const alpha = Math.pow(band, 1.5) * lace;
      const idx = (y * size + x) * 4;
      img.data[idx] = 242;
      img.data[idx + 1] = 252;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 215);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSurfTex = tex;
  return tex;
}

/**
 * Dual-ring rhythmic shoreline surf waves gently surging onto wet coastal beaches.
 */
export function createAnimatedSurfWaves(islandRadius: number): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  group.name = 'animated-surf-waves';

  const tex = getSurfFoamTexture();
  const geo = new THREE.PlaneGeometry(islandRadius * 2.55, islandRadius * 2.55);
  geo.rotateX(-Math.PI / 2);

  const rings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  for (let i = 0; i < 2; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: tex ?? null,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = -0.025 + i * 0.008;
    mesh.rotation.y = i * 1.1;
    mesh.renderOrder = 3;
    mesh.raycast = () => {};
    group.add(mesh);
    rings.push({ mesh, mat, phase: i * Math.PI });
  }

  return {
    group,
    update: (elapsed: number) => {
      for (const r of rings) {
        const cycle = (elapsed * 0.55 + r.phase / (Math.PI * 2)) % 1;
        // Surge inward gently from 1.07 -> 0.96 then fade softly out
        const s = THREE.MathUtils.lerp(1.06, 0.965, cycle);
        r.mesh.scale.set(s, 1, s);
        r.mat.opacity = Math.sin(cycle * Math.PI) * 0.56;
      }
    },
  };
}

// ============================================================================
// 3. LIVING BACKGROUND WILDLIFE (BUTTERFLIES, ALPINE EAGLES, GLIDING MANTA RAY)
// ============================================================================

/**
 * Fluttering colorful 3D butterflies drifting over sunlit flower meadows.
 */
export function createMeadowButterflies(
  count: number,
  getGroundY: (x: number, z: number) => number,
): { group: THREE.Group; update: (elapsed: number) => void } {
  const group = new THREE.Group();
  group.name = 'meadow-butterflies';

  const wingGeo = new THREE.CircleGeometry(0.11, 8);
  wingGeo.scale(1.1, 1.35, 1);
  wingGeo.translate(0.09, 0, 0);

  const palette = [0xf59e0b, 0x38bdf8, 0xf472b6, 0xfacc15, 0xa78bfa];
  const entries: {
    root: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    radius: number;
    speed: number;
    phase: number;
    baseH: number;
  }[] = [];

  for (let i = 0; i < count; i++) {
    const root = new THREE.Group();
    const mat = clearcoatMat(palette[i % palette.length], 0.35, 0.05);
    mat.side = THREE.DoubleSide;

    const leftWing = new THREE.Mesh(wingGeo, mat);
    const rightWing = new THREE.Mesh(wingGeo, mat);
    rightWing.scale.x = -1;
    root.add(leftWing, rightWing);
    group.add(root);

    entries.push({
      root,
      leftWing,
      rightWing,
      radius: 2.2 + (i % 4) * 1.15,
      speed: 0.32 + (i % 3) * 0.11,
      phase: i * 1.45,
      baseH: 0.85 + (i % 3) * 0.42,
    });
  }

  return {
    group,
    update: (elapsed: number) => {
      for (const b of entries) {
        const ang = elapsed * b.speed + b.phase;
        const x = Math.cos(ang) * b.radius + Math.sin(ang * 2.3) * 0.65;
        const z = Math.sin(ang) * b.radius + Math.cos(ang * 1.7) * 0.65;
        const y = getGroundY(x, z) + b.baseH + Math.sin(elapsed * 3.1 + b.phase) * 0.25;
        b.root.position.set(x, y, z);
        b.root.rotation.y = -ang;
        const flap = Math.sin(elapsed * 16 + b.phase) * 0.85;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      }
    },
  };
}

/**
 * Majestic soaring alpine eagles circling effortlessly above the snow-capped peaks.
 */
export function createSoaringEagles(count = 2): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  group.name = 'soaring-eagles';

  const bodyMat = plushMat(0x523724, 0x8a6448, 0.82);
  const headMat = plushMat(0xf5f5f2, 0xffffff, 0.85);
  const wingGeo = new THREE.BoxGeometry(0.95, 0.04, 0.32);
  wingGeo.translate(0.46, 0, 0);

  const eagles: {
    root: THREE.Group;
    leftW: THREE.Mesh;
    rightW: THREE.Mesh;
    radius: number;
    altitude: number;
    speed: number;
    phase: number;
  }[] = [];

  for (let i = 0; i < count; i++) {
    const root = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 6, 8), bodyMat);
    torso.rotation.x = Math.PI / 2;
    root.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), headMat);
    head.position.set(0, 0.03, 0.24);
    root.add(head);

    const leftW = new THREE.Mesh(wingGeo, bodyMat);
    const rightW = new THREE.Mesh(wingGeo, bodyMat);
    rightW.scale.x = -1;
    root.add(leftW, rightW);
    upgradePropWithScannedGltf('flying_eagle', root, 2.25, 0, 0, true, {
      mode: 'eagle_soar',
      freq: 4.8,
      amp: 0.36,
      phase: i * 1.9,
      torsoWidthRatio: 0.16,
    });
    group.add(root);

    eagles.push({
      root,
      leftW,
      rightW,
      radius: 9.5 + i * 3.8,
      altitude: 8.6 + i * 1.9,
      speed: 0.22 - i * 0.04,
      phase: i * Math.PI,
    });
  }

  return {
    group,
    update: (elapsed: number) => {
      for (const e of eagles) {
        const ang = elapsed * e.speed + e.phase;
        e.root.position.set(
          Math.cos(ang) * e.radius,
          e.altitude + Math.sin(elapsed * 0.7 + e.phase) * 0.45,
          Math.sin(ang) * e.radius,
        );
        e.root.rotation.y = -ang;
        // Bank gracefully inward toward the mountain peaks while circling
        e.root.rotation.z = 0.22 + Math.sin(elapsed * 1.6 + e.phase) * 0.07;
        const glide = 0.08 + Math.sin(elapsed * 2.2 + e.phase) * 0.14;
        e.leftW.rotation.z = glide;
        e.rightW.rotation.z = -glide;
      }
    },
  };
}

/**
 * Graceful deep-blue & ivory manta ray gliding smoothly above the coral reef.
 */
export function createGlidingMantaRay(): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  group.name = 'gliding-manta-ray';

  const topMat = clearcoatMat(0x1e3a5f, 0.28, 0.1);
  const bellyMat = clearcoatMat(0xe2eef8, 0.32, 0.05);

  const root = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), topMat);
  body.scale.set(1.15, 0.26, 1.45);
  root.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), bellyMat);
  belly.scale.set(1.05, 0.18, 1.32);
  belly.position.y = -0.05;
  root.add(belly);

  // Swept diamond pectoral wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.42);
  wingShape.quadraticCurveTo(0.85, 0.24, 1.32, -0.06);
  wingShape.quadraticCurveTo(0.62, -0.35, 0, -0.45);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const leftWing = new THREE.Mesh(wingGeo, topMat);
  const rightWing = new THREE.Mesh(wingGeo, topMat);
  rightWing.scale.x = -1;
  root.add(leftWing, rightWing);

  // Slender whip tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.03, 1.25, 8), topMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0, -1.1);
  root.add(tail);

  upgradePropWithScannedGltf('manta_ray', root, 2.85, 0, 0, true, {
    mode: 'manta_wave',
    freq: 2.5,
    amp: 0.24,
  });
  group.add(root);

  return {
    group,
    update: (elapsed: number) => {
      const ang = -elapsed * 0.24;
      const r = 6.2;
      root.position.set(
        Math.cos(ang) * r,
        3.6 + Math.sin(elapsed * 0.9) * 0.42,
        Math.sin(ang) * r,
      );
      root.rotation.y = -ang + Math.PI;
      root.rotation.z = -0.14 + Math.sin(elapsed * 1.1) * 0.05;
      const wave = Math.sin(elapsed * 2.4) * 0.24;
      leftWing.rotation.z = wave;
      rightWing.rotation.z = -wave;
    },
  };
}
