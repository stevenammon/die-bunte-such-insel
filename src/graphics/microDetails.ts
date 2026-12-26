import * as THREE from 'three';
import type { WorldObstacle } from '../types/game';
import { pbrSurfaceMat } from '../worlds/shared/materials';

/**
 * Deterministic PRNG (Mulberry32) so instanced grass, pebbles, and shells
 * are 100% reproducible across sessions and tests.
 */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isInsideObstacles(
  x: number,
  z: number,
  obstacles: readonly WorldObstacle[],
  margin = 0.25,
): boolean {
  for (const obs of obstacles) {
    if (
      x >= obs.box.min.x - margin &&
      x <= obs.box.max.x + margin &&
      z >= obs.box.min.z - margin &&
      z <= obs.box.max.z + margin
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Builds a single 3-blade crossed grass tuft geometry (curved & tapered)
 * suitable for GPU InstancedMesh rendering.
 */
function buildGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const bladeAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

  for (const ang of bladeAngles) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const w = 0.032;
    const hMid = 0.14;
    const hTop = 0.28;
    const lean = 0.075;

    const px = -sa;
    const pz = ca;

    // Lower quad (2 triangles)
    const b0x = -px * w;
    const b0z = -pz * w;
    const b1x = px * w;
    const b1z = pz * w;

    const m0x = ca * (lean * 0.35) - px * (w * 0.65);
    const m0z = sa * (lean * 0.35) - pz * (w * 0.65);
    const m1x = ca * (lean * 0.35) + px * (w * 0.65);
    const m1z = sa * (lean * 0.35) + pz * (w * 0.65);

    const tx = ca * lean;
    const tz = sa * lean;

    // Tri 1
    positions.push(b0x, 0, b0z, b1x, 0, b1z, m1x, hMid, m1z);
    // Tri 2
    positions.push(b0x, 0, b0z, m1x, hMid, m1z, m0x, hMid, m0z);
    // Tip tri
    positions.push(m0x, hMid, m0z, m1x, hMid, m1z, tx, hTop, tz);

    for (let k = 0; k < 9; k++) {
      normals.push(ca * 0.25, 0.94, sa * 0.25);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

export interface InstancedGrassOptions {
  count: number;
  centerX?: number;
  centerZ?: number;
  maxRadius: number;
  minRadius?: number;
  getGroundY: (x: number, z: number) => number;
  obstacles: readonly WorldObstacle[];
  baseColor?: number;
  tipTint?: number;
  scaleRange?: [number, number];
  seed?: number;
  filter?: (x: number, z: number, y: number) => boolean;
}

/**
 * GPU-instanced 3D wind-swaying grass tufts that automatically respect
 * terrain elevation and avoid every obstacle Box3 footprint.
 */
export function createInstancedGrass(opts: InstancedGrassOptions): {
  mesh: THREE.InstancedMesh;
  update: (elapsed: number) => void;
} {
  const {
    count,
    centerX = 0,
    centerZ = 0,
    maxRadius,
    minRadius = 0,
    getGroundY,
    obstacles,
    baseColor = 0x5c8a3e,
    tipTint = 0x8db358,
    scaleRange = [0.72, 1.35],
    seed = 42,
    filter,
  } = opts;

  const rng = createRng(seed);
  const geo = buildGrassTuftGeometry();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const placements: { x: number; y: number; z: number; rotY: number; scale: number; phase: number }[] = [];
  const attempts = count * 4;
  for (let i = 0; i < attempts && placements.length < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * (maxRadius - minRadius) + minRadius;
    const x = centerX + Math.cos(a) * r;
    const z = centerZ + Math.sin(a) * r;
    const y = getGroundY(x, z);
    if (y < 0.34) continue;
    if (filter && !filter(x, z, y)) continue;
    if (isInsideObstacles(x, z, obstacles, 0.2)) continue;

    placements.push({
      x,
      y: y - 0.02,
      z,
      rotY: rng() * Math.PI * 2,
      scale: scaleRange[0] + rng() * (scaleRange[1] - scaleRange[0]),
      phase: x * 0.6 + z * 0.5,
    });
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, placements.length));
  inst.castShadow = false;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cA = new THREE.Color(baseColor);
  const cB = new THREE.Color(tipTint);
  const tmpColor = new THREE.Color();

  placements.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.scale, p.scale, p.scale);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);

    tmpColor.copy(cA).lerp(cB, rng());
    inst.setColorAt(idx, tmpColor);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

  return {
    mesh: inst,
    update: (elapsed: number) => {
      // Lightweight subtle collective breeze sway
      inst.rotation.z = Math.sin(elapsed * 1.6) * 0.008;
      inst.rotation.x = Math.cos(elapsed * 1.2) * 0.006;
    },
  };
}

/**
 * GPU-instanced realistic small shoreline pebbles and stones for photographic scale.
 */
export function createInstancedPebbles(opts: {
  count: number;
  minRadius: number;
  maxRadius: number;
  getGroundY: (x: number, z: number) => number;
  obstacles: readonly WorldObstacle[];
  colorA?: number;
  colorB?: number;
  seed?: number;
}): THREE.InstancedMesh {
  const {
    count,
    minRadius,
    maxRadius,
    getGroundY,
    obstacles,
    colorA = 0x8f8a80,
    colorB = 0xc9c2b2,
    seed = 108,
  } = opts;

  const rng = createRng(seed);
  const geo = new THREE.IcosahedronGeometry(0.11, 1);
  const mat = pbrSurfaceMat('rock', { tint: 0xffffff, normalScale: 1.0, roughness: 0.86 });

  const items: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }[] = [];
  for (let i = 0; i < count * 3 && items.length < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = minRadius + rng() * (maxRadius - minRadius);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getGroundY(x, z);
    if (y < -0.02) continue;
    if (isInsideObstacles(x, z, obstacles, 0.15)) continue;
    const baseS = 0.45 + rng() * 1.15;
    items.push({
      x,
      y: y + 0.015 * baseS,
      z,
      sx: baseS * (0.9 + rng() * 0.45),
      sy: baseS * (0.38 + rng() * 0.25),
      sz: baseS * (0.85 + rng() * 0.45),
      ry: rng() * Math.PI * 2,
    });
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const c1 = new THREE.Color(colorA);
  const c2 = new THREE.Color(colorB);
  const cTmp = new THREE.Color();

  items.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(p.sx, p.sy, p.sz);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    cTmp.copy(c1).lerp(c2, rng());
    inst.setColorAt(idx, cTmp);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Translucent coastal surf foam ring that tracks the organic coastline
 * contour and gently breathes in and out on the water surface.
 */
export function createCoastalFoamRing(
  radius: number,
  seed: number,
  waterY = -0.06,
): { mesh: THREE.Mesh; update: (elapsed: number) => void } {
  const segs = 96;
  const innerOffset = -0.18;
  const outerOffset = 0.58;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const getCoastR = (angle: number): number =>
    radius *
    (1.0 +
      0.06 * Math.sin(angle * 3 + seed) +
      0.04 * Math.cos(angle * 5 - seed * 1.7) +
      0.025 * Math.sin(angle * 7 + seed * 2.3));

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = t * Math.PI * 2;
    const r = getCoastR(angle);
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);

    positions.push(ca * (r + innerOffset), waterY, sa * (r + innerOffset));
    uvs.push(t * 10, 0);
    positions.push(ca * (r + outerOffset), waterY, sa * (r + outerOffset));
    uvs.push(t * 10, 1);

    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Soft radial foam alpha texture
  let foamTex: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0.0, 'rgba(245, 252, 255, 0)');
      grad.addColorStop(0.28, 'rgba(245, 252, 255, 0.72)');
      grad.addColorStop(0.62, 'rgba(235, 248, 255, 0.32)');
      grad.addColorStop(1.0, 'rgba(235, 248, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 64);
      foamTex = new THREE.CanvasTexture(c);
      foamTex.wrapS = THREE.RepeatWrapping;
      foamTex.wrapT = THREE.ClampToEdgeWrapping;
    }
  }

  const mat = new THREE.MeshBasicMaterial({
    color: 0xf4fbff,
    map: foamTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return {
    mesh,
    update: (elapsed: number) => {
      const wave = Math.sin(elapsed * 1.45);
      mesh.scale.setScalar(1.0 + wave * 0.016);
      mat.opacity = 0.42 + (wave * 0.5 + 0.5) * 0.28;
    },
  };
}

/**
 * Graceful soaring & actively flapping coastal seagulls gliding head-first above the island.
 * Uses sculpted aerodynamic bodies + 2-joint articulated wings (inner arm + lagging outer
 * primary feathers) so every wingbeat looks fluid and natural (never a static perched gull!).
 */
export function createCirclingSeagulls(
  count = 4,
  altitude = 7.4,
  orbitRadius = 6.2,
): { group: THREE.Group; update: (elapsed: number) => void } {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const mantleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.68 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });

  const birds: {
    pivot: THREE.Group;
    innerL: THREE.Group;
    outerL: THREE.Group;
    innerR: THREE.Group;
    outerR: THREE.Group;
    speed: number;
    radius: number;
    baseY: number;
    phase: number;
  }[] = [];

  for (let i = 0; i < count; i++) {
    const pivot = new THREE.Group();
    const bird = new THREE.Group();

    // Streamlined aerodynamic gull torso facing +Z
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), whiteMat);
    body.scale.set(0.85, 0.72, 2.35);
    bird.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), whiteMat);
    head.position.set(0, 0.025, 0.21);
    bird.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.11, 8), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.015, 0.29);
    bird.add(beak);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), whiteMat);
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(1.2, 0.18, 1);
    tail.position.set(0, 0.01, -0.25);
    bird.add(tail);

    const makeArticulatedWing = (side: number) => {
      const inner = new THREE.Group();
      inner.position.set(side * 0.05, 0.03, 0.03);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.16), mantleMat);
      arm.position.set(side * 0.18, 0, -0.01);
      inner.add(arm);

      const outer = new THREE.Group();
      outer.position.set(side * 0.35, 0, -0.02);
      const midFeather = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.12), whiteMat);
      midFeather.position.set(side * 0.12, 0, -0.02);
      midFeather.rotation.y = -side * 0.16;
      const tipFeather = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.075), tipMat);
      tipFeather.position.set(side * 0.3, 0, -0.05);
      tipFeather.rotation.y = -side * 0.26;
      outer.add(midFeather, tipFeather);

      inner.add(outer);
      return { inner, outer };
    };

    const left = makeArticulatedWing(-1);
    const right = makeArticulatedWing(1);
    bird.add(left.inner, right.inner);
    bird.scale.setScalar(1.18);
    pivot.add(bird);
    group.add(pivot);

    birds.push({
      pivot,
      innerL: left.inner,
      outerL: left.outer,
      innerR: right.inner,
      outerR: right.outer,
      speed: 0.28 + i * 0.055,
      radius: orbitRadius + (i % 3) * 1.4,
      baseY: altitude + (i % 2) * 1.15,
      phase: (i * Math.PI * 2) / count,
    });
  }

  return {
    group,
    update: (elapsed: number) => {
      for (const b of birds) {
        const ang = elapsed * b.speed + b.phase;
        // Periodic flap bursts interspersed with coastal gliding
        const cycle = (elapsed * 0.42 + b.phase) % 2.6;
        const flapEnv = cycle < 1.35 ? Math.sin((cycle / 1.35) * Math.PI) : 0.08;
        const flapPhase = elapsed * 7.2 + b.phase * 3;
        const innerAngle = (0.12 + Math.sin(flapPhase) * 0.48) * flapEnv + 0.08 * (1 - flapEnv);
        // Outer wingtip lags behind inner arm for natural aerodynamic whip!
        const outerAngle = Math.sin(flapPhase - 0.85) * 0.46 * flapEnv - 0.12;

        b.pivot.position.set(
          Math.cos(ang) * b.radius,
          b.baseY + Math.sin(elapsed * 0.9 + b.phase) * 0.35 - Math.cos(flapPhase) * 0.06 * flapEnv,
          Math.sin(ang) * b.radius,
        );
        // Tangent of (cos a, sin a) for increasing a is (-sin a, cos a) -> matches rotation.y = -ang (+Z head-first!)
        b.pivot.rotation.y = -ang;
        b.pivot.rotation.z = 0.2 + Math.sin(elapsed * 2.0 + b.phase) * 0.07;

        b.innerL.rotation.z = -innerAngle;
        b.outerL.rotation.z = -outerAngle;
        b.innerR.rotation.z = innerAngle;
        b.outerR.rotation.z = outerAngle;
      }
    },
  };
}

let cachedSoftSmokeTex: THREE.CanvasTexture | null = null;

function getSoftSmokeTexture(): THREE.CanvasTexture | null {
  if (cachedSoftSmokeTex) return cachedSoftSmokeTex;
  if (typeof document === 'undefined') return null;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  // Multi-lobe soft feathered cloud puff so smoke NEVER looks like solid spheres!
  const lobes: [number, number, number, number][] = [
    [64, 64, 54, 0.55],
    [48, 56, 36, 0.42],
    [78, 58, 34, 0.38],
    [62, 76, 36, 0.36],
  ];
  for (const [cx, cy, r, a] of lobes) {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    grad.addColorStop(0, `rgba(255,255,255,${a})`);
    grad.addColorStop(0.5, `rgba(240,244,248,${a * 0.48})`);
    grad.addColorStop(1, 'rgba(240,244,248,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSoftSmokeTex = tex;
  return tex;
}

/**
 * Gentle rising wisps of soft feathered translucent chimney smoke (detached & airy).
 */
export function createChimneySmoke(origin: THREE.Vector3): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  const tex = getSoftSmokeTexture();

  const puffs: { sprite: THREE.Sprite; offset: number; driftSeed: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex ?? null,
      color: 0xeef2f6,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.raycast = () => {};
    group.add(sprite);
    puffs.push({ sprite, offset: i / 7, driftSeed: i * 1.9 });
  }

  return {
    group,
    update: (elapsed: number) => {
      for (const p of puffs) {
        const cycle = (elapsed * 0.22 + p.offset) % 1;
        // Start slightly above chimney lip so smoke floats freely and expands downwind
        p.sprite.position.set(
          origin.x + Math.sin(cycle * 4.5 + p.driftSeed) * 0.24 + cycle * 0.65,
          origin.y + 0.16 + cycle * 2.15,
          origin.z + Math.cos(cycle * 3.8 + p.driftSeed) * 0.18 + cycle * 0.22,
        );
        const s = 0.45 + cycle * 1.35;
        p.sprite.scale.set(s, s, 1);
        p.sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.38;
      }
    },
  };
}

/**
 * Realistic detached volumetric volcano smoke plume + rising glowing volcanic embers!
 * Floats freely above the open crater with wind curl and seamless fade-out.
 */
export function createVolcanoPlume(origin: THREE.Vector3): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  const tex = getSoftSmokeTexture();

  const puffs: { sprite: THREE.Sprite; offset: number; seed: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex ?? null,
      color: i % 3 === 0 ? 0x6b6866 : 0x8a8580,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.raycast = () => {};
    group.add(sprite);
    puffs.push({ sprite, offset: i / 12, seed: i * 2.3 });
  }

  // Tiny glowing orange lava embers drifting lazily up out of the caldera
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0xff8c2b,
    transparent: true,
    opacity: 0.9,
  });
  const emberGeo = new THREE.OctahedronGeometry(0.055, 0);
  const embers: { mesh: THREE.Mesh; offset: number; angle: number; spread: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(emberGeo, emberMat);
    m.raycast = () => {};
    group.add(m);
    embers.push({
      mesh: m,
      offset: i / 10,
      angle: i * 1.618 * Math.PI * 2,
      spread: 0.22 + (i % 3) * 0.14,
    });
  }

  return {
    group,
    update: (elapsed: number) => {
      for (const p of puffs) {
        const cycle = (elapsed * 0.17 + p.offset) % 1;
        // Rise cleanly ABOVE the open crater (start +0.35m above rim) and curl gently downwind
        const wind = cycle * cycle * 2.1;
        p.sprite.position.set(
          origin.x + wind + Math.sin(cycle * 5.2 + p.seed) * (0.2 + cycle * 0.38),
          origin.y + 0.38 + cycle * 3.85,
          origin.z + cycle * 0.55 + Math.cos(cycle * 4.1 + p.seed) * (0.16 + cycle * 0.28),
        );
        const s = 0.85 + cycle * 2.85;
        p.sprite.scale.set(s * 1.15, s, 1);
        // Smooth fade-in after leaving crater + gradual airy dissipation
        const fadeIn = Math.min(1, cycle * 4.5);
        const fadeOut = Math.pow(1 - cycle, 1.35);
        p.sprite.material.opacity = fadeIn * fadeOut * 0.48;
      }

      for (const e of embers) {
        const cycle = (elapsed * 0.42 + e.offset) % 1;
        const r = e.spread * (0.5 + cycle * 1.6);
        e.mesh.position.set(
          origin.x + Math.cos(e.angle + cycle * 3.2) * r + cycle * 0.55,
          origin.y + 0.12 + cycle * 2.6,
          origin.z + Math.sin(e.angle + cycle * 3.2) * r + cycle * 0.18,
        );
        const s = Math.sin(cycle * Math.PI) * 1.15;
        e.mesh.scale.setScalar(Math.max(0.01, s));
      }
    },
  };
}

/**
 * Tier-2 Vegetation: GPU-instanced leafy multi-lobed bushes/shrubs.
 */
export function createInstancedBushes(opts: {
  count: number;
  maxRadius: number;
  minRadius?: number;
  centerX?: number;
  centerZ?: number;
  getGroundY: (x: number, z: number) => number;
  obstacles: readonly WorldObstacle[];
  colorA?: number;
  colorB?: number;
  scaleRange?: [number, number];
  seed?: number;
  filter?: (x: number, z: number, y: number) => boolean;
}): THREE.InstancedMesh {
  const {
    count,
    maxRadius,
    minRadius = 0.6,
    centerX = 0,
    centerZ = 0,
    getGroundY,
    obstacles,
    colorA = 0x3b6a34,
    colorB = 0x628c42,
    scaleRange = [0.65, 1.2],
    seed = 711,
    filter,
  } = opts;

  const rng = createRng(seed);
  const geo = new THREE.IcosahedronGeometry(0.24, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + 0.18 * Math.sin(x * 16 + z * 12) + 0.12 * Math.cos(y * 14);
    pos.setXYZ(i, x * 1.15 * n, Math.max(-0.08, y * 0.78 * n), z * 1.15 * n);
  }
  geo.computeVertexNormals();

  const mat = pbrSurfaceMat('foliage', { tint: 0xffffff, normalScale: 1.4, roughness: 0.84 });

  const spots: { x: number; y: number; z: number; s: number; ry: number }[] = [];
  for (let i = 0; i < count * 5 && spots.length < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * (maxRadius - minRadius) + minRadius;
    const x = centerX + Math.cos(a) * r;
    const z = centerZ + Math.sin(a) * r;
    const y = getGroundY(x, z);
    if (y < 0.36) continue;
    if (filter && !filter(x, z, y)) continue;
    if (isInsideObstacles(x, z, obstacles, 0.38)) continue;
    spots.push({
      x,
      y: y + 0.08,
      z,
      s: scaleRange[0] + rng() * (scaleRange[1] - scaleRange[0]),
      ry: rng() * Math.PI * 2,
    });
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const c1 = new THREE.Color(colorA);
  const c2 = new THREE.Color(colorB);
  const cTmp = new THREE.Color();

  spots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    cTmp.copy(c1).lerp(c2, rng());
    inst.setColorAt(idx, cTmp);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Tier-2 Vegetation: GPU-instanced 5-frond rosette forest & coastal ferns.
 */
export function createInstancedFerns(opts: {
  count: number;
  maxRadius: number;
  minRadius?: number;
  centerX?: number;
  centerZ?: number;
  getGroundY: (x: number, z: number) => number;
  obstacles: readonly WorldObstacle[];
  colorA?: number;
  colorB?: number;
  seed?: number;
  filter?: (x: number, z: number, y: number) => boolean;
}): THREE.InstancedMesh {
  const {
    count,
    maxRadius,
    minRadius = 0.4,
    centerX = 0,
    centerZ = 0,
    getGroundY,
    obstacles,
    colorA = 0x356934,
    colorB = 0x5c9446,
    seed = 733,
    filter,
  } = opts;

  const rng = createRng(seed);
  // Build a 5-frond arching rosette fern geometry
  const positions: number[] = [];
  const normals: number[] = [];
  for (let f = 0; f < 5; f++) {
    const ang = (f * Math.PI * 2) / 5;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const px = -sa;
    const pz = ca;

    const len1 = 0.2;
    const len2 = 0.42;
    const w0 = 0.03;
    const w1 = 0.085;
    const y1 = 0.16;
    const y2 = 0.12;

    const b0x = -px * w0;
    const b0z = -pz * w0;
    const b1x = px * w0;
    const b1z = pz * w0;

    const m0x = ca * len1 - px * w1;
    const m0z = sa * len1 - pz * w1;
    const m1x = ca * len1 + px * w1;
    const m1z = sa * len1 + pz * w1;

    const tx = ca * len2;
    const tz = sa * len2;

    positions.push(b0x, 0.01, b0z, b1x, 0.01, b1z, m1x, y1, m1z);
    positions.push(b0x, 0.01, b0z, m1x, y1, m1z, m0x, y1, m0z);
    positions.push(m0x, y1, m0z, m1x, y1, m1z, tx, y2, tz);
    for (let k = 0; k < 9; k++) normals.push(0, 1, 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const spots: { x: number; y: number; z: number; s: number; ry: number }[] = [];
  for (let i = 0; i < count * 5 && spots.length < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * (maxRadius - minRadius) + minRadius;
    const x = centerX + Math.cos(a) * r;
    const z = centerZ + Math.sin(a) * r;
    const y = getGroundY(x, z);
    if (y < 0.34) continue;
    if (filter && !filter(x, z, y)) continue;
    if (isInsideObstacles(x, z, obstacles, 0.22)) continue;
    spots.push({
      x,
      y: y - 0.01,
      z,
      s: 0.75 + rng() * 0.65,
      ry: rng() * Math.PI * 2,
    });
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
  inst.castShadow = false;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const c1 = new THREE.Color(colorA);
  const c2 = new THREE.Color(colorB);
  const cTmp = new THREE.Color();

  spots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    cTmp.copy(c1).lerp(c2, rng());
    inst.setColorAt(idx, cTmp);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Delicate GPU-instanced meadow wildflowers (daisies, buttercups, lavender).
 */
export function createInstancedWildflowers(opts: {
  count: number;
  maxRadius: number;
  getGroundY: (x: number, z: number) => number;
  obstacles: readonly WorldObstacle[];
  palette?: number[];
  seed?: number;
  filter?: (x: number, z: number, y: number) => boolean;
}): THREE.InstancedMesh {
  const {
    count,
    maxRadius,
    getGroundY,
    obstacles,
    palette = [0xfef3c7, 0xfde047, 0xf9a8d4, 0xddd6fe, 0xffffff],
    seed = 757,
    filter,
  } = opts;

  const rng = createRng(seed);
  const geo = new THREE.DodecahedronGeometry(0.055, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.65,
    metalness: 0.02,
  });

  const spots: { x: number; y: number; z: number; s: number; col: number }[] = [];
  for (let i = 0; i < count * 4 && spots.length < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * maxRadius;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getGroundY(x, z);
    if (y < 0.36) continue;
    if (filter && !filter(x, z, y)) continue;
    if (isInsideObstacles(x, z, obstacles, 0.22)) continue;
    spots.push({
      x,
      y: y + 0.12 + rng() * 0.06,
      z,
      s: 0.7 + rng() * 0.65,
      col: palette[Math.floor(rng() * palette.length)],
    });
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();

  spots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(p.s, p.s * 0.55, p.s);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    c.setHex(p.col);
    inst.setColorAt(idx, c);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Slender waterfront reed / cattail cluster for ponds, brooks, and castle moats.
 */
export function createShoreReedCluster(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.8 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.9 });

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const h = 0.52 + (i % 3) * 0.14;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, h, 6), stalkMat);
    stalk.position.set(Math.cos(a) * 0.09, h * 0.5, Math.sin(a) * 0.09);
    stalk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.12;
    g.add(stalk);

    if (i % 2 === 0) {
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 6), tipMat);
      head.position.set(Math.cos(a) * 0.11, h - 0.08, Math.sin(a) * 0.11);
      g.add(head);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

