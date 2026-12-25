import * as THREE from 'three';
import type { PbrSurfaceKind } from '../../graphics/pbrTextures';
import type { WorldObstacle } from '../../types/game';
import { metalMat, pbrSurfaceMat } from './materials';

export class WorldSceneBuilder {
  readonly group = new THREE.Group();
  readonly obstacles: WorldObstacle[] = [];
  readonly anchors: Record<string, THREE.Vector3> = {};

  addGround(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.receiveShadow = true;
      }
    });
    this.group.add(obj);
  }

  /**
   * Adds a decorative 3D prop and registers its world-space Box3 as an obstacle
   * for the deterministic anti-clipping placement solver.
   */
  addObstacle(
    id: string,
    obj: THREE.Object3D,
    shrinkXZ = 0,
  ): THREE.Box3 {
    obj.name = `obs-${id}`;
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    this.group.add(obj);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (shrinkXZ > 0) {
      box.min.x += shrinkXZ;
      box.max.x -= shrinkXZ;
      box.min.z += shrinkXZ;
      box.max.z -= shrinkXZ;
    }
    this.obstacles.push({ id, box });
    return box;
  }

  addDecorOnly(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    this.group.add(obj);
  }

  addAnchor(id: string, x: number, y: number, z: number): void {
    this.anchors[id] = new THREE.Vector3(x, y, z);
  }
}

export interface OrganicTerrainOptions {
  radius: number;
  surface: PbrSurfaceKind;
  innerColor: number;
  shoreColor: number;
  wetColor: number;
  hillAmp?: number;
  seed?: number;
  repeat?: [number, number];
}

/**
 * Generates an organic sculpted photorealistic island terrain mesh with natural
 * rolling hills, coastline variation, wet shoreline vertex-color blending, and
 * a matching deterministic getGroundY(x, z) query function.
 */
export function createOrganicIslandTerrain(opts: OrganicTerrainOptions): {
  mesh: THREE.Mesh;
  getGroundY: (x: number, z: number) => number;
} {
  const {
    radius,
    surface,
    innerColor,
    shoreColor,
    wetColor,
    hillAmp = 0.24,
    seed = 1.0,
    repeat = [8, 8],
  } = opts;

  const getCoastRadius = (angle: number): number =>
    radius *
    (1.0 +
      0.06 * Math.sin(angle * 3 + seed) +
      0.04 * Math.cos(angle * 5 - seed * 1.7) +
      0.025 * Math.sin(angle * 7 + seed * 2.3));

  const getGroundY = (x: number, z: number): number => {
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const coastR = getCoastRadius(angle);
    const t = r / coastR;

    // Gentle natural undulating terrain relief inside the island
    const relief =
      (Math.sin(x * 0.45 + seed) * Math.cos(z * 0.42 - seed * 0.7) * 0.65 +
        Math.sin((x + z) * 0.28 + seed * 2) * 0.35) *
      hillAmp;

    if (t < 0.72) {
      const dome = Math.cos((t / 0.72) * (Math.PI * 0.38)) * 0.28;
      return 0.46 + dome + relief * (1 - t * 0.5);
    }
    if (t < 1.05) {
      const k = (t - 0.72) / 0.33;
      const smooth = k * k * (3 - 2 * k);
      const edgeBase = 0.46 + Math.cos(Math.PI * 0.38) * 0.28 + relief * 0.6;
      return THREE.MathUtils.lerp(edgeBase, -0.04, smooth);
    }
    const sub = Math.min(1, (t - 1.05) / 0.35);
    return THREE.MathUtils.lerp(-0.04, -1.85, sub * sub);
  };

  // High-resolution grid displaced into an organic circular island
  const span = radius * 2.9;
  const segs = 92;
  const geo = new THREE.PlaneGeometry(span, span, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cInner = new THREE.Color(innerColor);
  const cShore = new THREE.Color(shoreColor);
  const cWet = new THREE.Color(wetColor);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getGroundY(x, z);
    pos.setY(i, y);

    const r = Math.hypot(x, z);
    const coastR = getCoastRadius(Math.atan2(z, x));
    const t = r / coastR;

    if (y < 0.04) {
      tmp.copy(cWet);
    } else if (t > 0.74) {
      const k = Math.min(1, (t - 0.74) / 0.22);
      tmp.copy(cInner).lerp(cShore, k);
      if (y < 0.16) {
        tmp.lerp(cWet, (0.16 - y) / 0.16);
      }
    } else {
      // Subtle organic variation across the turf/ground
      const v = 0.94 + 0.08 * Math.sin(x * 0.9 + z * 0.7);
      tmp.copy(cInner).multiplyScalar(v);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = pbrSurfaceMat(surface, {
    tint: 0xffffff,
    repeat,
    normalScale: 1.15,
    roughness: 0.96,
  });
  mat.vertexColors = true;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, getGroundY };
}

/**
 * Photorealistic curved palm tree with bark-textured curved trunk and gracefully
 * arching curved palm fronds (zero blocky boxes).
 */
export function createPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const barkMat = pbrSurfaceMat('bark', { tint: 0xb89678, normalScale: 1.4, repeat: [1, 4] });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.14, 1.0, 0.05),
    new THREE.Vector3(0.36, 2.05, 0.08),
    new THREE.Vector3(0.55, 3.15, 0.02),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 18, 0.16, 10, false);
  // Gently taper trunk radius along its height
  const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const center = curve.getPoint(Math.max(0, Math.min(1, y / 3.15)));
    const taper = THREE.MathUtils.lerp(1.38, 0.65, Math.max(0, Math.min(1, y / 3.15)));
    tPos.setX(i, center.x + (tPos.getX(i) - center.x) * taper);
    tPos.setZ(i, center.z + (tPos.getZ(i) - center.z) * taper);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  g.add(trunk);

  const crownPos = new THREE.Vector3(0.55, 3.15, 0.02);
  const frondMat = pbrSurfaceMat('foliage', {
    tint: 0x6ea652,
    normalScale: 1.2,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  // 8 naturally arching tapered palm fronds
  const frondGeo = buildCurvedPalmFrondGeometry();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI * 2) / 8 + (i % 2) * 0.18;
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.position.copy(crownPos);
    frond.rotation.y = angle;
    frond.rotation.z = (i % 2 === 0 ? 0.08 : -0.14);
    frond.scale.setScalar(0.9 + (i % 3) * 0.12);
    g.add(frond);
  }

  // Cluster of coconuts tucked under the crown
  const cocoMat = pbrSurfaceMat('bark', { tint: 0x6b4423, normalScale: 1.2 });
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), cocoMat);
    coco.scale.set(0.9, 1.15, 0.9);
    coco.position.set(
      crownPos.x + Math.cos(a) * 0.18,
      crownPos.y - 0.18,
      crownPos.z + Math.sin(a) * 0.18,
    );
    g.add(coco);
  }

  g.scale.setScalar(scale);
  return g;
}

function buildCurvedPalmFrondGeometry(): THREE.BufferGeometry {
  const segs = 10;
  const geo = new THREE.PlaneGeometry(1.85, 0.56, segs, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const xRaw = Math.max(0, pos.getX(i) + 0.925); // 0..1.85
    const t = Math.max(0, Math.min(1, xRaw / 1.85));
    const yRaw = pos.getY(i); // -0.28..0.28
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI) * 1.15;
    const archY = Math.sin(t * Math.PI * 0.78) * 0.42 - t * t * 0.68;
    const vFold = -Math.abs(yRaw) * 0.35;
    pos.setX(i, xRaw);
    pos.setY(i, archY + vFold);
    pos.setZ(i, yRaw * widthProfile);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Photorealistic layered alpine/forest conifer tree with bark trunk and
 * organic irregular needle boughs (never a smooth cartoon cone).
 */
export function createPineTree(
  scale = 1,
  snowy = false,
  foliageTint = 0x3b6e44,
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.24, 1.2, 12),
    pbrSurfaceMat('bark', { tint: 0x85644a, normalScale: 1.4 }),
  );
  trunk.position.y = 0.6;
  g.add(trunk);

  const needleMat = pbrSurfaceMat('foliage', {
    tint: foliageTint,
    normalScale: 1.45,
    roughness: 0.85,
  });
  const snowMat = pbrSurfaceMat('snow', { tint: 0xf4f8fc, normalScale: 0.9 });

  const layers = [
    { y: 1.25, r: 1.05, h: 1.05 },
    { y: 1.9, r: 0.86, h: 0.98 },
    { y: 2.5, r: 0.65, h: 0.92 },
    { y: 3.05, r: 0.42, h: 0.82 },
  ];

  layers.forEach((l, li) => {
    const geo = new THREE.ConeGeometry(l.r, l.h, 14, 3);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const ang = Math.atan2(vz, vx);
      const wobble = 1 + 0.16 * Math.sin(ang * 5 + li * 1.7) + 0.08 * Math.cos(ang * 9);
      if (vy < l.h * 0.35) {
        p.setX(i, vx * wobble);
        p.setZ(i, vz * wobble);
        p.setY(i, vy - Math.abs(Math.sin(ang * 5 + li)) * 0.08);
      }
    }
    geo.computeVertexNormals();
    const cone = new THREE.Mesh(geo, needleMat);
    cone.position.y = l.y;
    g.add(cone);

    if (snowy) {
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(l.r * 0.72, l.h * 0.44, 14),
        snowMat,
      );
      cap.position.y = l.y + l.h * 0.3;
      g.add(cap);
    }
  });

  g.scale.setScalar(scale);
  return g;
}

/**
 * Photorealistic deciduous oak tree with forked bark limbs and organic canopy clusters.
 */
export function createOakTree(scale = 1, leafTint = 0x5c9646): THREE.Group {
  const g = new THREE.Group();
  const bark = pbrSurfaceMat('bark', { tint: 0x8a6d55, normalScale: 1.5 });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.32, 1.45, 12),
    bark,
  );
  trunk.position.y = 0.72;
  g.add(trunk);

  // Forked boughs
  for (const [bx, bz, rz] of [
    [0.24, 0.1, -0.45],
    [-0.22, -0.12, 0.48],
  ] as [number, number, number][]) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 0.85, 8),
      bark,
    );
    branch.position.set(bx, 1.48, bz);
    branch.rotation.z = rz;
    g.add(branch);
  }

  const leafMat = pbrSurfaceMat('foliage', {
    tint: leafTint,
    normalScale: 1.6,
    roughness: 0.78,
  });

  const clusters: [number, number, number, number][] = [
    [0, 2.15, 0, 0.92],
    [0.62, 1.88, 0.34, 0.66],
    [-0.58, 1.92, -0.26, 0.7],
    [0.24, 2.58, -0.32, 0.62],
    [-0.28, 2.38, 0.42, 0.58],
    [0.45, 2.25, -0.45, 0.54],
  ];
  clusters.forEach(([x, y, z, r], ci) => {
    const geo = new THREE.SphereGeometry(r, 16, 12);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const d =
        1 +
        0.14 * Math.sin(vx * 5 + ci) * Math.cos(vy * 5) +
        0.1 * Math.sin(vz * 6 - ci);
      p.setXYZ(i, vx * d, vy * d * 0.88, vz * d);
    }
    geo.computeVertexNormals();
    const s = new THREE.Mesh(geo, leafMat);
    s.position.set(x, y, z);
    g.add(s);
  });

  g.scale.setScalar(scale);
  return g;
}

/**
 * Photorealistic weathered natural rock/boulder (high-segment displaced granite).
 */
export function createRock(scale = 1, tint = 0x9aa0a6): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.66, 20, 14);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n =
      1 +
      0.16 * Math.sin(x * 4.2 + z * 3.1) +
      0.12 * Math.cos(y * 5.3 - x * 2.8) +
      0.07 * Math.sin(z * 7.1 + y * 4.5);
    p.setXYZ(i, x * 1.18 * n, Math.max(-0.28, y * 0.72 * n), z * n);
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    pbrSurfaceMat('rock', { tint, normalScale: 1.5, roughness: 0.92 }),
  );
  mesh.position.y = 0.24;
  g.add(mesh);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Weathered oak barrel with plank wood PBR texture and riveted dark iron hoops.
 */
export function createBarrel(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.3, 0),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.38, 0.4),
    new THREE.Vector2(0.36, 0.58),
    new THREE.Vector2(0.3, 0.8),
    new THREE.Vector2(0.01, 0.8),
  ];
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 20),
    pbrSurfaceMat('wood', { tint: 0xa67c52, normalScale: 1.35, repeat: [2, 1] }),
  );
  g.add(body);

  const hoopMat = metalMat(0x2f3640, 0.42);
  for (const [y, r] of [
    [0.16, 0.345],
    [0.4, 0.382],
    [0.64, 0.345],
  ] as [number, number][]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 8, 22), hoopMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Weathered coastal mooring/perch post with timber texture, chamfered cap & coiled rope.
 */
export function createWoodenPerchPost(height = 1.72): THREE.Group {
  const g = new THREE.Group();
  const woodMat = pbrSurfaceMat('bark', { tint: 0xa88260, normalScale: 1.4, repeat: [1, 3] });

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.175, height, 18),
    woodMat,
  );
  post.position.y = height * 0.5;
  g.add(post);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.19, 0.11, 18),
    pbrSurfaceMat('wood', { tint: 0xb8906a, normalScale: 1.2 }),
  );
  cap.position.y = height;
  g.add(cap);

  // Braided hemp rope wrapped around upper post
  const ropeMat = pbrSurfaceMat('fabric', { tint: 0xc2a06b, normalScale: 1.4 });
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.028, 10, 20), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = height - 0.18 - i * 0.055;
    g.add(coil);
  }

  return g;
}

/**
 * Generates a soft feathered organic alphaMap texture so inner terrain zones
 * (like the Pirate Bay grass clearing or Castle cobblestone courtyard) melt
 * naturally into the surrounding sand/meadow with ZERO sharp geometric edges.
 */
function buildFeatheredPatchAlphaMap(seed: number): THREE.CanvasTexture | null {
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
      const dist = Math.hypot(nx, ny);
      const ang = Math.atan2(ny, nx);
      const edge =
        0.74 +
        0.09 * Math.sin(ang * 3 + seed) +
        0.06 * Math.cos(ang * 5 - seed * 1.4) +
        0.035 * Math.sin(ang * 8 + seed * 2.1);
      const fade = Math.max(0, Math.min(1, (edge - dist) / 0.22));
      const smooth = fade * fade * (3 - 2 * fade);
      const v = Math.round(smooth * 255);
      const idx = (y * size + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Terrain-conforming soft-blended surface patch (grass clearing, cobblestone courtyard)
 * that smoothly feathers at its edges with zero visible hard boundary.
 */
export function createSoftGroundPatch(opts: {
  centerX: number;
  centerZ: number;
  size: number;
  surface: PbrSurfaceKind;
  tint: number;
  repeat: [number, number];
  getGroundY: (x: number, z: number) => number;
  seed?: number;
}): THREE.Mesh {
  const { centerX, centerZ, size, surface, tint, repeat, getGroundY, seed = 1.1 } = opts;

  const geo = new THREE.PlaneGeometry(size, size, 44, 44);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const gx = pos.getX(i) + centerX;
    const gz = pos.getZ(i) + centerZ;
    pos.setY(i, getGroundY(gx, gz) + 0.022);
  }
  geo.computeVertexNormals();

  // Clone material instance so alphaMap stays private to this patch
  const mat = pbrSurfaceMat(surface, { tint, repeat, normalScale: 1.3 }).clone();
  const alphaMap = buildFeatheredPatchAlphaMap(seed);
  if (alphaMap) {
    mat.alphaMap = alphaMap;
    mat.transparent = true;
    mat.depthWrite = false;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(centerX, 0, centerZ);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Offshore layered granite coastal sea-cliffs / rock stacks rising from the water
 * to break up the island silhouette naturally (placed outside playRadius).
 */
export function createCoastalCliffCluster(
  scale = 1,
  tint = 0x7c8288,
): THREE.Group {
  const g = new THREE.Group();
  const r1 = createRock(1.65, tint);
  r1.scale.set(1.3, 1.55, 1.1);
  r1.position.set(0, -0.35, 0);

  const r2 = createRock(1.15, tint);
  r2.scale.set(1.2, 1.15, 1.0);
  r2.position.set(1.05, -0.42, 0.45);
  r2.rotation.y = 1.2;

  const r3 = createRock(0.95, tint);
  r3.scale.set(1.1, 0.85, 1.15);
  r3.position.set(-0.95, -0.45, 0.55);
  r3.rotation.y = 2.4;

  g.add(r1, r2, r3);
  g.scale.setScalar(scale);
  return g;
}

