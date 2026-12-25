import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
} from './materials';

export type PathStyle =
  | 'cobble'
  | 'stepping_stones'
  | 'plank_boardwalk'
  | 'dirt_trail'
  | 'lunar_walkway';

export interface ConnectedPathOptions {
  style: PathStyle;
  width?: number;
  tint?: number;
  borderTint?: number;
  /** Slight vertical lift above getGroundY so paths never z-fight terrain */
  yLift?: number;
}

/**
 * Builds a complete, logical, terrain-hugging path network connecting doors,
 * bridges, piers, and landmarks into just 1-2 merged draw calls (30+ FPS mobile).
 */
export function createConnectedPath(
  branches: readonly (readonly [number, number][])[],
  getGroundY: (x: number, z: number) => number,
  opts: ConnectedPathOptions,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `connected-path-${opts.style}`;

  const width = opts.width ?? 0.92;
  const yLift = opts.yLift ?? 0.045;
  const mainGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];
  const dummy = new THREE.Object3D();

  const normalizeGeo = (raw: THREE.BufferGeometry): THREE.BufferGeometry => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    return g;
  };

  for (const pts of branches) {
    if (pts.length < 2) continue;
    const vecs = pts.map(([x, z]) => new THREE.Vector3(x, getGroundY(x, z), z));
    const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal', 0.45);
    const totalLen = Math.max(0.5, curve.getLength());

    if (opts.style === 'stepping_stones') {
      const stepDist = 0.62;
      const count = Math.max(2, Math.round(totalLen / stepDist));
      const baseStone = normalizeGeo(new THREE.CylinderGeometry(width * 0.44, width * 0.48, 0.07, 10));
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const p = curve.getPoint(t);
        const tang = curve.getTangent(t);
        const sideJitter = ((i % 2 === 0 ? 1 : -1) * 0.09);
        const nx = -tang.z;
        const nz = tang.x;
        const x = p.x + nx * sideJitter;
        const z = p.z + nz * sideJitter;
        const y = getGroundY(x, z) + yLift * 0.7;

        dummy.position.set(x, y, z);
        dummy.rotation.set(0, Math.atan2(tang.x, tang.z) + (i % 3) * 0.4, 0);
        const sx = 0.88 + (i % 3) * 0.14;
        const sz = 0.82 + ((i + 1) % 3) * 0.12;
        dummy.scale.set(sx, 1, sz);
        dummy.updateMatrix();
        const cloned = baseStone.clone();
        cloned.applyMatrix4(dummy.matrix);
        mainGeos.push(cloned);
      }
      baseStone.dispose();
    } else if (opts.style === 'plank_boardwalk') {
      const stepDist = 0.34;
      const count = Math.max(3, Math.round(totalLen / stepDist));
      const plankBase = normalizeGeo(new THREE.BoxGeometry(width, 0.075, 0.26));
      const railBase = normalizeGeo(new THREE.BoxGeometry(0.08, 0.06, stepDist * 1.06));
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const p = curve.getPoint(t);
        const tang = curve.getTangent(t);
        const yaw = Math.atan2(tang.x, tang.z);
        const y = getGroundY(p.x, p.z) + yLift + 0.01;

        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(0, yaw + ((i % 3) - 1) * 0.025, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        const pGeo = plankBase.clone();
        pGeo.applyMatrix4(dummy.matrix);
        mainGeos.push(pGeo);

        // Side stringer rails tying the boardwalk visually together
        if (i < count) {
          const nx = Math.cos(yaw);
          const nz = -Math.sin(yaw);
          for (const s of [-1, 1]) {
            dummy.position.set(p.x + nx * s * (width * 0.46), y - 0.02, p.z + nz * s * (width * 0.46));
            dummy.rotation.set(0, yaw, 0);
            dummy.updateMatrix();
            const rGeo = railBase.clone();
            rGeo.applyMatrix4(dummy.matrix);
            accentGeos.push(rGeo);
          }
        }
      }
      plankBase.dispose();
      railBase.dispose();
    } else if (opts.style === 'lunar_walkway') {
      const stepDist = 0.56;
      const count = Math.max(3, Math.round(totalLen / stepDist));
      const plateBase = normalizeGeo(new THREE.BoxGeometry(width, 0.065, stepDist * 0.94));
      const stripeBase = normalizeGeo(new THREE.BoxGeometry(0.07, 0.075, stepDist * 0.72));
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const p = curve.getPoint(t);
        const tang = curve.getTangent(t);
        const yaw = Math.atan2(tang.x, tang.z);
        const y = getGroundY(p.x, p.z) + yLift;

        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        const pg = plateBase.clone();
        pg.applyMatrix4(dummy.matrix);
        mainGeos.push(pg);

        const nx = Math.cos(yaw);
        const nz = -Math.sin(yaw);
        for (const s of [-1, 1]) {
          dummy.position.set(p.x + nx * s * (width * 0.43), y + 0.008, p.z + nz * s * (width * 0.43));
          dummy.rotation.set(0, yaw, 0);
          dummy.updateMatrix();
          const sg = stripeBase.clone();
          sg.applyMatrix4(dummy.matrix);
          accentGeos.push(sg);
        }
      }
      plateBase.dispose();
      stripeBase.dispose();
    } else {
      // Continuous smooth ribbon mesh for 'cobble' and 'dirt_trail'
      const segs = Math.max(10, Math.round(totalLen * 3.2));
      const hw = width * 0.5;
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = curve.getPoint(t);
        const tang = curve.getTangent(t);
        const len = Math.hypot(tang.x, tang.z) || 1;
        const nx = -tang.z / len;
        const nz = tang.x / len;

        const lx = p.x - nx * hw;
        const lz = p.z - nz * hw;
        const rx = p.x + nx * hw;
        const rz = p.z + nz * hw;
        const ly = getGroundY(lx, lz) + yLift;
        const ry = getGroundY(rx, rz) + yLift;
        const cy = Math.max(getGroundY(p.x, p.z) + yLift, (ly + ry) * 0.5 + 0.01);

        positions.push(lx, ly, lz, p.x, cy, p.z, rx, ry, rz);
        uvs.push(0, t * totalLen * 0.7, 0.5, t * totalLen * 0.7, 1, t * totalLen * 0.7);
      }

      for (let i = 0; i < segs; i++) {
        const a = i * 3;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        const e = a + 4;
        const f = a + 5;
        indices.push(a, d, b, b, d, e, b, e, c, c, e, f);
      }

      const ribbon = new THREE.BufferGeometry();
      ribbon.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      ribbon.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      ribbon.setIndex(indices);
      ribbon.computeVertexNormals();
      mainGeos.push(normalizeGeo(ribbon));
      ribbon.dispose();

      // Kerbstone edge pebbles along cobble/dirt trails so the path reads crisply
      const kerbCount = Math.max(4, Math.round(totalLen / 0.9));
      const kerbBase = normalizeGeo(new THREE.DodecahedronGeometry(0.085, 0));
      for (let i = 0; i <= kerbCount; i++) {
        const t = i / kerbCount;
        const p = curve.getPoint(t);
        const tang = curve.getTangent(t);
        const len = Math.hypot(tang.x, tang.z) || 1;
        const nx = -tang.z / len;
        const nz = tang.x / len;
        for (const s of [-1, 1]) {
          if ((i + (s > 0 ? 1 : 0)) % 2 !== 0) continue;
          const kx = p.x + nx * s * (hw + 0.05);
          const kz = p.z + nz * s * (hw + 0.05);
          dummy.position.set(kx, getGroundY(kx, kz) + 0.03, kz);
          dummy.rotation.set(0, i * 0.9, 0);
          dummy.scale.set(1.2, 0.55, 0.9);
          dummy.updateMatrix();
          const kg = kerbBase.clone();
          kg.applyMatrix4(dummy.matrix);
          accentGeos.push(kg);
        }
      }
      kerbBase.dispose();
    }
  }

  const mainMat =
    opts.style === 'cobble'
      ? pbrSurfaceMat('cobble', { tint: opts.tint ?? 0xc8c0b2, normalScale: 1.5, roughness: 0.9 })
      : opts.style === 'stepping_stones'
        ? pbrSurfaceMat('stone', { tint: opts.tint ?? 0xb8b4a8, normalScale: 1.45, roughness: 0.88 })
        : opts.style === 'plank_boardwalk'
          ? pbrSurfaceMat('wood', { tint: opts.tint ?? 0x9c7650, normalScale: 1.4, roughness: 0.85 })
          : opts.style === 'lunar_walkway'
            ? metalMat(opts.tint ?? 0x4b5563, 0.42)
            : pbrSurfaceMat('sand', { tint: opts.tint ?? 0xc9b086, normalScale: 1.25, roughness: 0.94 });

  if (mainGeos.length > 0) {
    const merged = mergeGeometries(mainGeos, false);
    for (const g of mainGeos) g.dispose();
    if (merged) {
      const m = new THREE.Mesh(merged, mainMat);
      m.receiveShadow = true;
      m.castShadow = false;
      m.userData.noShadowCast = true;
      group.add(m);
    }
  }

  if (accentGeos.length > 0) {
    const accentMat =
      opts.style === 'lunar_walkway'
        ? glowMat(opts.borderTint ?? 0xf59e0b, 0.85)
        : opts.style === 'plank_boardwalk'
          ? pbrSurfaceMat('wood', { tint: opts.borderTint ?? 0x6b4b2e, normalScale: 1.4 })
          : pbrSurfaceMat('stone', { tint: opts.borderTint ?? 0x9a968c, normalScale: 1.3 });
    const mergedAcc = mergeGeometries(accentGeos, false);
    for (const g of accentGeos) g.dispose();
    if (mergedAcc) {
      const m = new THREE.Mesh(mergedAcc, accentMat);
      m.receiveShadow = true;
      m.castShadow = false;
      m.userData.noShadowCast = true;
      group.add(m);
    }
  }

  return group;
}

/**
 * Playful sagging festival bunting garland stretched between buildings or poles.
 * Merged into 2 draw calls (1 rope + 1 vertex-colored pennant mesh).
 */
export function createBuntingLine(
  from: [number, number, number],
  to: [number, number, number],
  palette: readonly number[] = [0xef4444, 0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6],
  sag = 0.45,
): THREE.Group {
  const g = new THREE.Group();
  const p0 = new THREE.Vector3(...from);
  const p2 = new THREE.Vector3(...to);
  const p1 = p0.clone().lerp(p2, 0.5);
  p1.y -= sag;

  const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 14, 0.016, 6, false),
    pbrSurfaceMat('fabric', { tint: 0xd6c7a9, roughness: 0.9 }),
  );
  rope.userData.noShadowCast = true;
  g.add(rope);

  const count = Math.max(6, Math.min(14, Math.round(p0.distanceTo(p2) * 2.2)));
  const positions: number[] = [];
  const colors: number[] = [];
  const tmpCol = new THREE.Color();

  for (let i = 1; i < count; i++) {
    const t = i / count;
    const center = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const halfW = 0.11;
    const drop = 0.24;

    const a = center.clone().addScaledVector(tang, -halfW);
    const b = center.clone().addScaledVector(tang, halfW);
    const tip = center.clone();
    tip.y -= drop;
    // Slight playful breeze flutter
    tip.x += Math.sin(i * 1.7) * 0.04;
    tip.z += Math.cos(i * 1.3) * 0.04;

    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, tip.x, tip.y, tip.z);
    tmpCol.setHex(palette[i % palette.length]);
    for (let v = 0; v < 3; v++) {
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }
  }

  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  flagGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  flagGeo.computeVertexNormals();

  const flagMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const flags = new THREE.Mesh(flagGeo, flagMat);
  flags.userData.noShadowCast = true;
  g.add(flags);
  return g;
}

/**
 * Crackling stone-ringed campfire with crossed logs, glowing embers & optional
 * iron tripod with bubbling stew cauldron.
 */
export function createCampfireVignette(withCauldron = true): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const g = new THREE.Group();
  const stoneMat = pbrSurfaceMat('stone', { tint: 0x7b8088, normalScale: 1.5 });
  const logMat = pbrSurfaceMat('bark', { tint: 0x5c3a21, normalScale: 1.5 });
  const ironMat = metalMat(0x22262e, 0.36);

  // Stone fire-ring
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), stoneMat);
    st.scale.set(1.15, 0.68, 0.95);
    st.position.set(Math.cos(a) * 0.5, 0.07, Math.sin(a) * 0.5);
    st.rotation.y = a;
    g.add(st);
  }

  // Crossed firewood logs & glowing embers bed
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.68, 8), logMat);
    log.rotation.z = Math.PI / 2 - 0.22;
    log.rotation.y = (i * Math.PI) / 4;
    log.position.y = 0.12;
    g.add(log);
  }
  const embers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.06, 12),
    glowMat(0xea580c, 1.4),
  );
  embers.position.y = 0.04;
  g.add(embers);

  // Animated layered flame cones
  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.48, 10),
    glowMat(0xf97316, 1.8),
  );
  flameOuter.position.y = 0.28;
  g.add(flameOuter);

  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.3, 8),
    glowMat(0xfef08a, 2.2),
  );
  flameInner.position.y = 0.22;
  g.add(flameInner);

  const fireLight = new THREE.PointLight(0xff8c3a, 1.8, 5.8, 2);
  fireLight.position.y = 0.55;
  g.add(fireLight);

  if (withCauldron) {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.3;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.28, 8), logMat);
      pole.position.set(Math.cos(a) * 0.34, 0.58, Math.sin(a) * 0.34);
      pole.rotation.z = Math.cos(a) * 0.42;
      pole.rotation.x = -Math.sin(a) * 0.42;
      g.add(pole);
    }
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), ironMat);
    chain.position.y = 0.92;
    g.add(chain);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), ironMat);
    pot.scale.set(1.05, 0.85, 1.05);
    pot.position.y = 0.62;
    g.add(pot);
    const soup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12),
      glowMat(0x84cc16, 0.75),
    );
    soup.position.y = 0.75;
    g.add(soup);
  }

  return {
    group: g,
    update: (elapsed: number) => {
      const flicker = 0.88 + 0.2 * Math.sin(elapsed * 11.5) + 0.1 * Math.cos(elapsed * 17.3);
      flameOuter.scale.set(0.95 + (flicker - 1) * 0.25, flicker, 0.95 + (flicker - 1) * 0.25);
      flameInner.scale.setScalar(0.9 + (flicker - 0.88) * 0.5);
      fireLight.intensity = 1.65 * flicker;
    },
  };
}

/**
 * Charming wooden/iron path lantern post guiding players along logical walkways.
 */
export function createPathLantern(
  glowColor = 0xffdf82,
  style: 'wood' | 'iron' | 'coral' | 'tech' = 'wood',
): THREE.Group {
  const g = new THREE.Group();
  const postMat =
    style === 'iron'
      ? metalMat(0x28303b, 0.36)
      : style === 'tech'
        ? metalMat(0x94a3b8, 0.25)
        : style === 'coral'
          ? pbrSurfaceMat('stone', { tint: 0x3b8ea5, roughness: 0.65 })
          : pbrSurfaceMat('wood', { tint: 0x6b482c, normalScale: 1.4 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.058, 1.25, 10), postMat);
  post.position.y = 0.625;
  g.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.045), postMat);
  arm.position.set(0.14, 1.2, 0);
  g.add(arm);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 8), postMat);
  cap.position.set(0.26, 1.15, 0);
  g.add(cap);

  const bulb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.06, 0.16, 10),
    glowMat(glowColor, 1.6),
  );
  bulb.position.set(0.26, 1.03, 0);
  g.add(bulb);
  return g;
}

/**
 * Cute wooden mailbox with bright red flag beside cottages, mushroom houses & chalets.
 */
export function createMailboxVignette(boxColor = 0x2563eb): THREE.Group {
  const g = new THREE.Group();
  const postMat = pbrSurfaceMat('wood', { tint: 0x7c5434, normalScale: 1.3 });
  const boxMat = clearcoatMat(boxColor, 0.24, 0.28);
  const flagMat = clearcoatMat(0xef4444, 0.2, 0.2);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 10), postMat);
  post.position.y = 0.39;
  g.add(post);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.42), boxMat);
  box.position.y = 0.86;
  g.add(box);

  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12, 1, false, 0, Math.PI),
    boxMat,
  );
  roof.rotation.x = Math.PI / 2;
  roof.rotation.z = Math.PI / 2;
  roof.position.y = 0.97;
  g.add(roof);

  const flagStem = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.025), flagMat);
  flagStem.position.set(0.155, 0.94, 0.06);
  g.add(flagStem);
  const flagTip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.07, 0.09), flagMat);
  flagTip.position.set(0.155, 1.01, 0.09);
  g.add(flagTip);
  return g;
}

/**
 * Multi-arrow directional signpost at logical trail intersections.
 */
export function createDirectionSignpost(tint = 0x855a36): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('wood', { tint, normalScale: 1.4 });
  const boardMat = pbrSurfaceMat('wood', { tint: 0xc8a172, normalScale: 1.1 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.38, 10), wood);
  pole.position.y = 0.69;
  g.add(pole);

  const signs: [number, number, number][] = [
    [1.22, 0.3, 0.2],
    [0.98, -1.9, -0.15],
    [0.78, 1.5, 0.1],
  ];
  for (const [y, ry, rz] of signs) {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.17, 0.045), boardMat);
    sign.position.set(0, y, 0);
    sign.rotation.set(0, ry, rz * 0.25);
    g.add(sign);
  }
  return g;
}

/**
 * Connected functional fence enclosure (L-shaped garden fence, U-shaped farm paddock,
 * or bastion rail) with sturdy corner posts and optional wooden feeding trough!
 */
export function createFunctionalFenceEnclosure(
  points: readonly [number, number][],
  getGroundY: (x: number, z: number) => number,
  opts: { snowy?: boolean; withTrough?: boolean; height?: number } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 0.86;
  const wood = pbrSurfaceMat('wood', { tint: 0x7c5838, normalScale: 1.45 });
  const snowMat = opts.snowy ? pbrSurfaceMat('snow', { tint: 0xf4f8fc }) : null;

  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    const y = getGroundY(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, h + 0.12, 10), wood);
    post.position.set(x, y + (h + 0.12) * 0.5 - 0.04, z);
    g.add(post);

    if (i < points.length - 1) {
      const [nx, nz] = points[i + 1];
      const ny = getGroundY(nx, nz);
      const dx = nx - x;
      const dz = nz - z;
      const len = Math.hypot(dx, dz);
      const midX = (x + nx) * 0.5;
      const midZ = (z + nz) * 0.5;
      const midY = (y + ny) * 0.5;
      const yaw = Math.atan2(dx, dz);

      // Mid support post for longer runs
      if (len > 2.2) {
        const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, h, 8), wood);
        mp.position.set(midX, midY + h * 0.5 - 0.04, midZ);
        g.add(mp);
      }

      for (const ry of [h * 0.36, h * 0.76]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, len), wood);
        rail.position.set(midX, midY + ry, midZ);
        rail.rotation.y = yaw;
        g.add(rail);
      }
      if (snowMat) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, len), snowMat);
        cap.position.set(midX, midY + h * 0.84, midZ);
        cap.rotation.y = yaw;
        g.add(cap);
      }
    }
  }

  if (opts.withTrough && points.length >= 2) {
    const [x0, z0] = points[0];
    const [x1, z1] = points[1];
    const tx = (x0 + x1) * 0.5;
    const tz = (z0 + z1) * 0.5;
    const ty = getGroundY(tx, tz);
    const trough = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.42), wood);
    box.position.y = 0.2;
    trough.add(box);
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.06, 0.3),
      glassMat(0x38bdf8, 0.8, 0.08),
    );
    water.position.y = 0.34;
    trough.add(water);
    trough.position.set(tx, ty - 0.02, tz);
    trough.rotation.y = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2;
    g.add(trough);
  }

  return g;
}

/**
 * Functional sunken Atlantis temple archway (Coral Reef) or medieval gate wall —
 * replaces random isolated wall segments with readable architectural gateways!
 */
export function createAtlantisTempleGate(): THREE.Group {
  const g = new THREE.Group();
  const marble = pbrSurfaceMat('stone', { tint: 0x89b8bc, normalScale: 1.5, roughness: 0.76 });
  const runeGlow = glowMat(0x2dd4bf, 1.5);

  for (const sx of [-1.05, 1.05]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.56), marble);
    base.position.set(sx, 0.12, 0);
    g.add(base);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.95, 14), marble);
    col.position.set(sx, 1.18, 0);
    g.add(col);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.54), marble);
    cap.position.set(sx, 2.18, 0);
    g.add(cap);

    const rune = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 16), runeGlow);
    rune.rotation.x = Math.PI / 2;
    rune.position.set(sx, 1.35, 0);
    g.add(rune);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.32, 0.58), marble);
  lintel.position.set(0, 2.42, 0);
  g.add(lintel);

  // Pediment crown with glowing turquoise Atlantis crystal
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.42, 4), marble);
  crown.rotation.y = Math.PI / 4;
  crown.position.set(0, 2.75, 0);
  g.add(crown);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), runeGlow);
  gem.position.set(0, 2.44, 0.32);
  g.add(gem);
  return g;
}

/**
 * Playful Dinosaur Fossil Dig Site with roped boundary posts, sandy excavation pit,
 * exposed white dino ribs & explorer shovel!
 */
export function createFossilDigSite(): THREE.Group {
  const g = new THREE.Group();
  const sandMat = pbrSurfaceMat('sand', { tint: 0xd9be8c, normalScale: 1.3, roughness: 0.92 });
  const boneMat = clearcoatMat(0xf5f0e1, 0.34, 0.04);
  const woodMat = pbrSurfaceMat('wood', { tint: 0x7c5434, normalScale: 1.3 });
  const ropeMat = pbrSurfaceMat('fabric', { tint: 0xeab308, roughness: 0.8 });

  const pit = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.22, 0.1, 18), sandMat);
  pit.position.y = 0.04;
  g.add(pit);

  // Curved fossil spine & 5 emerging dinosaur ribs
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.35, 10), boneMat);
  spine.rotation.z = Math.PI / 2;
  spine.position.set(0, 0.11, -0.05);
  g.add(spine);

  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.32 - Math.abs(i) * 0.04, 0.036, 8, 16, Math.PI), boneMat);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(i * 0.24, 0.08, -0.05);
    g.add(rib);
  }

  // 4 corner stakes + yellow warning rope
  const corners: [number, number][] = [
    [-0.95, -0.78],
    [0.95, -0.78],
    [0.95, 0.78],
    [-0.95, 0.78],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cz] = corners[i];
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.62, 8), woodMat);
    stake.position.set(cx, 0.31, cz);
    g.add(stake);

    const [nx, nz] = corners[(i + 1) % corners.length];
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 0.52, cz),
      new THREE.Vector3((cx + nx) * 0.5, 0.44, (cz + nz) * 0.5),
      new THREE.Vector3(nx, 0.52, nz),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 8, 0.016, 6, false), ropeMat));
  }
  return g;
}

/**
 * Playful Sandcastle with flags & toy bucket for the Sunny Island beach/playground!
 */
export function createSandcastleVignette(): THREE.Group {
  const g = new THREE.Group();
  const sand = pbrSurfaceMat('sand', { tint: 0xeed4a0, normalScale: 1.35, roughness: 0.9 });
  const flagMat = clearcoatMat(0xef4444, 0.25, 0.15);
  const blueFlag = clearcoatMat(0x0ea5e9, 0.25, 0.15);

  const keep = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.68), sand);
  keep.position.y = 0.21;
  g.add(keep);

  for (const [tx, tz, idx] of [
    [-0.36, -0.36, 0],
    [0.36, -0.36, 1],
    [-0.36, 0.36, 2],
    [0.36, 0.36, 3],
  ] as [number, number, number][]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.58, 12), sand);
    tower.position.set(tx, 0.29, tz);
    g.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 12), sand);
    roof.position.set(tx, 0.69, tz);
    g.add(roof);
    if (idx === 0 || idx === 3) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 6), sand);
      pole.position.set(tx, 0.88, tz);
      g.add(pole);
      const flag = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.08, 0.015),
        idx === 0 ? flagMat : blueFlag,
      );
      flag.position.set(tx + 0.07, 0.96, tz);
      g.add(flag);
    }
  }
  return g;
}

/**
 * Playful Fairy Picnic Ring (stump table + 3 cute mushroom stools + glowing teapot) for Magic Forest!
 */
export function createFairyPicnicRing(): THREE.Group {
  const g = new THREE.Group();
  const bark = pbrSurfaceMat('bark', { tint: 0x6b4c34, normalScale: 1.5 });
  const topWood = pbrSurfaceMat('wood', { tint: 0xc29b6c, normalScale: 1.0 });
  const redCap = clearcoatMat(0xdc2626, 0.35, 0.05);
  const cream = plushMat(0xfef3c7, 0xffffff, 0.85);
  const gold = metalMat(0xf59e0b, 0.2);

  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.42, 14), bark);
  table.position.y = 0.21;
  g.add(table);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 14), topWood);
  tableTop.position.y = 0.43;
  g.add(tableTop);

  // Cute golden teapot + 2 tiny cups on the stump table
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), gold);
  pot.position.set(0, 0.55, 0);
  g.add(pot);
  for (const cx of [-0.22, 0.22]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.07, 10), cream);
    cup.position.set(cx, 0.49, 0.08);
    g.add(cup);
  }

  // 3 tiny mushroom stools encircling the table
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.5;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 10), cream);
    stem.position.set(Math.cos(a) * 0.72, 0.11, Math.sin(a) * 0.72);
    g.add(stem);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      redCap,
    );
    cap.position.set(Math.cos(a) * 0.72, 0.2, Math.sin(a) * 0.72);
    g.add(cap);
  }
  return g;
}

/**
 * Playful Pirate Treasure-Map Table with spread parchment map, red X & glowing candle!
 */
export function createPirateMapTable(): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('wood', { tint: 0x6e4728, normalScale: 1.4 });
  const mapMat = pbrSurfaceMat('fabric', { tint: 0xf4e4bc, roughness: 0.85 });
  const redX = clearcoatMat(0xdc2626, 0.3, 0.05);

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.78), wood);
  top.position.y = 0.68;
  g.add(top);
  for (const [lx, lz] of [
    [-0.5, -0.3],
    [0.5, -0.3],
    [-0.5, 0.3],
    [0.5, 0.3],
  ] as [number, number][]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.68, 8), wood);
    leg.position.set(lx, 0.34, lz);
    g.add(leg);
  }
  const map = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.02, 0.52), mapMat);
  map.position.set(-0.06, 0.73, 0);
  map.rotation.y = 0.08;
  g.add(map);
  for (const r of [0.78, -0.78]) {
    const xBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.045), redX);
    xBar.position.set(0.05, 0.742, -0.02);
    xBar.rotation.y = r;
    g.add(xBar);
  }
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.04, 0.16, 10),
    plushMat(0xfef9c3, 0xffffff, 0.8),
  );
  candle.position.set(0.42, 0.8, -0.2);
  g.add(candle);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 8), glowMat(0xf97316, 2.0));
  flame.position.set(0.42, 0.91, -0.2);
  g.add(flame);
  return g;
}

/**
 * Playful Bubble-Geyser Giant Clam for Coral Reef!
 */
export function createBubbleClamGeyser(): THREE.Group {
  const g = new THREE.Group();
  const shellMat = clearcoatMat(0x6366f1, 0.25, 0.15);
  const pearlMat = glowMat(0xe0f2fe, 1.35);

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.35, 0.18, 16), shellMat);
  lower.position.y = 0.09;
  g.add(lower);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.35, 0.16, 16), shellMat);
  upper.position.set(0, 0.42, -0.28);
  upper.rotation.x = 0.88;
  g.add(upper);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), pearlMat);
  pearl.position.set(0, 0.26, 0.04);
  g.add(pearl);
  return g;
}

/**
 * Cheerful colorful beehives beside the Sunny Farm vegetable garden!
 */
export function createBeehiveStand(): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('wood', { tint: 0x7a5434, normalScale: 1.3 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.48), wood);
  bench.position.y = 0.32;
  g.add(bench);
  for (const lx of [-0.55, 0.55]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.42), wood);
    leg.position.set(lx, 0.16, 0);
    g.add(leg);
  }
  const hiveColors = [0xf59e0b, 0x38bdf8];
  for (let i = 0; i < 2; i++) {
    const hx = i === 0 ? -0.32 : 0.32;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.48, 0.42),
      clearcoatMat(hiveColors[i], 0.32, 0.12),
    );
    body.position.set(hx, 0.6, 0);
    g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.5), wood);
    roof.position.set(hx, 0.87, 0);
    roof.rotation.x = 0.1;
    g.add(roof);
  }
  return g;
}

/**
 * Friendly greeting snowman with scarf & carrot nose beside the Alpine ice pond!
 */
export function createSnowmanGuard(): THREE.Group {
  const g = new THREE.Group();
  const snow = plushMat(0xf4f8fc, 0xffffff, 0.9);
  const scarfMat = clearcoatMat(0xdc2626, 0.35, 0.05);
  const noseMat = clearcoatMat(0xf97316, 0.28, 0.05);
  const hatMat = plushMat(0x1e293b, 0x475569, 0.85);

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), snow);
  b1.position.y = 0.32;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), snow);
  b2.position.y = 0.78;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), snow);
  b3.position.y = 1.14;
  g.add(b1, b2, b3);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.96;
  g.add(scarf);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 8), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.15, 0.24);
  g.add(nose);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), hatMat);
  brim.position.y = 1.3;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.22, 14), hatMat);
  top.position.y = 1.42;
  g.add(brim, top);
  return g;
}
