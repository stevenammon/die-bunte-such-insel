import * as THREE from 'three';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import { createCuteEye, createOrganicLoftGeometry } from './parts';

export const DINO_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** Sculpted organic T-Rex with continuous lofted tail-torso-neck-snout & ivory teeth */
  trex: () => {
    const g = new THREE.Group();
    const skin = pbrSurfaceMat('rock', { tint: 0x357a42, roughness: 0.64, normalScale: 0.95 });
    const belly = pbrSurfaceMat('sand', { tint: 0xc2d496, roughness: 0.78, normalScale: 0.5 });
    const ridge = clearcoatMat(0xc46b1a, 0.34, 0.08);
    const toothMat = clearcoatMat(0xf8f5eb, 0.18, 0.04);

    // Seamless muscular T-Rex body: tail tip -> hips -> chest -> curved neck -> skull -> snout
    const bodyGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.24, -0.82], rx: 0.02, ry: 0.02 },
        { pos: [0, 0.3, -0.52], rx: 0.085, ry: 0.1 },
        { pos: [0, 0.38, -0.22], rx: 0.16, ry: 0.19 },
        { pos: [0, 0.44, 0.0], rx: 0.22, ry: 0.24 },
        { pos: [0, 0.52, 0.18], rx: 0.18, ry: 0.2 },
        { pos: [0, 0.66, 0.24], rx: 0.125, ry: 0.14 },
        { pos: [0, 0.78, 0.3], rx: 0.145, ry: 0.15 },
        { pos: [0, 0.77, 0.49], rx: 0.11, ry: 0.105 },
        { pos: [0, 0.75, 0.61], rx: 0.06, ry: 0.065 },
      ],
      18,
      34,
    );
    g.add(new THREE.Mesh(bodyGeo, skin));

    // Sculpted lower jaw & tiny visible ivory teeth
    const jawGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.67, 0.28], rx: 0.11, ry: 0.055 },
        { pos: [0, 0.64, 0.44], rx: 0.085, ry: 0.045 },
        { pos: [0, 0.65, 0.57], rx: 0.05, ry: 0.032 },
      ],
      12,
      14,
    );
    g.add(new THREE.Mesh(jawGeo, belly));

    for (const sx of [-1, 1]) {
      for (let ti = 0; ti < 3; ti++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.042, 6), toothMat);
        tooth.rotation.x = Math.PI;
        tooth.position.set(sx * 0.065, 0.695, 0.42 + ti * 0.052);
        g.add(tooth);
      }

      const eye = createCuteEye(0.042);
      eye.position.set(sx * 0.122, 0.82, 0.36);
      g.add(eye);

      // Muscular bent hind leg (thigh + shin + 3-toed foot)
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 8, 12), skin);
      thigh.position.set(sx * 0.17, 0.32, -0.04);
      thigh.rotation.x = -0.35;
      g.add(thigh);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 8, 10), skin);
      shin.position.set(sx * 0.17, 0.14, -0.06);
      shin.rotation.x = 0.22;
      g.add(shin);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skin);
      foot.scale.set(0.95, 0.42, 1.45);
      foot.position.set(sx * 0.17, 0.035, 0.01);
      g.add(foot);

      // Tiny curved T-Rex forelimb
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.12, 6, 8), skin);
      arm.rotation.x = Math.PI * 0.38;
      arm.position.set(sx * 0.16, 0.48, 0.22);
      g.add(arm);
    }

    // Organic sculpted dorsal ridge plates running down neck & spine
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 8), ridge);
      spike.scale.set(0.55, 1.0, 1.4);
      spike.position.set(0, 0.74 - i * 0.075, 0.16 - i * 0.14);
      spike.rotation.x = -0.42;
      g.add(spike);
    }
    return g;
  },

  /** Sculpted organic Triceratops with curved brow horns, scalloped crest & seamless body */
  triceratops: () => {
    const g = new THREE.Group();
    const skin = pbrSurfaceMat('rock', { tint: 0x2c5e9e, roughness: 0.66, normalScale: 0.9 });
    const frillMat = clearcoatMat(0x4c82c4, 0.38, 0.08);
    const hornMat = clearcoatMat(0xf5ead2, 0.24, 0.05);

    const bodyGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.26, -0.72], rx: 0.02, ry: 0.02 },
        { pos: [0, 0.31, -0.46], rx: 0.1, ry: 0.11 },
        { pos: [0, 0.37, -0.22], rx: 0.22, ry: 0.21 },
        { pos: [0, 0.4, 0.04], rx: 0.25, ry: 0.23 },
        { pos: [0, 0.42, 0.26], rx: 0.18, ry: 0.18 },
        { pos: [0, 0.45, 0.42], rx: 0.16, ry: 0.15 },
        { pos: [0, 0.41, 0.62], rx: 0.085, ry: 0.08 },
      ],
      18,
      30,
    );
    g.add(new THREE.Mesh(bodyGeo, skin));

    // Sculpted domed bony neck frill with scalloped hornlets around its rim
    const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.075, 22), frillMat);
    frill.scale.set(1.08, 1, 0.92);
    frill.rotation.x = Math.PI * 0.4;
    frill.position.set(0, 0.56, 0.28);
    g.add(frill);

    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.4;
      const stud = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.068, 6), hornMat);
      stud.position.set(
        Math.sin(ang) * 0.32,
        0.56 + Math.cos(ang) * 0.28,
        0.28 - Math.cos(ang) * 0.08,
      );
      stud.rotation.z = -ang;
      g.add(stud);
    }

    // Curved brow horns via CatmullRomCurve3 TubeGeometry
    for (const sx of [-1, 1]) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.11, 0.54, 0.42),
        new THREE.Vector3(sx * 0.13, 0.61, 0.55),
        new THREE.Vector3(sx * 0.11, 0.65, 0.69),
      ]);
      const hGeo = new THREE.TubeGeometry(hornCurve, 10, 0.032, 8, false);
      const hp = hGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < hp.count; i++) {
        const z = hp.getZ(i);
        const t = Math.max(0, Math.min(1, (z - 0.42) / 0.27));
        const c = hornCurve.getPoint(t);
        const taper = 1 - t * 0.85;
        hp.setXYZ(
          i,
          c.x + (hp.getX(i) - c.x) * taper,
          c.y + (hp.getY(i) - c.y) * taper,
          z,
        );
      }
      hGeo.computeVertexNormals();
      g.add(new THREE.Mesh(hGeo, hornMat));

      const eye = createCuteEye(0.038);
      eye.position.set(sx * 0.145, 0.48, 0.48);
      g.add(eye);
    }
    const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.15, 10), hornMat);
    noseHorn.rotation.x = Math.PI * 0.28;
    noseHorn.position.set(0, 0.5, 0.61);
    g.add(noseHorn);

    for (const [lx, lz] of [
      [-0.17, 0.14],
      [0.17, 0.14],
      [-0.17, -0.22],
      [0.17, -0.22],
    ]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.18, 6, 10), skin);
      leg.position.set(lx, 0.16, lz);
      g.add(leg);
    }
    return g;
  },

  dinoegg: () => {
    const g = new THREE.Group();
    const nest = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.075, 10, 20),
      pbrSurfaceMat('bark', { tint: 0x7c542e, roughness: 0.92 }),
    );
    nest.rotation.x = Math.PI / 2;
    nest.position.y = 0.075;
    g.add(nest);

    const shell = clearcoatMat(0xfef9c3, 0.26, 0.04);
    const spotMat = clearcoatMat(0x22c55e, 0.32, 0.05);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), shell);
    egg.scale.set(0.88, 1.24, 0.88);
    egg.position.y = 0.34;
    g.add(egg);

    for (const [x, y, z, r] of [
      [0.14, 0.42, 0.14, 0.06],
      [-0.15, 0.32, 0.13, 0.055],
      [0.05, 0.24, 0.2, 0.05],
      [-0.08, 0.48, -0.15, 0.06],
    ]) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), spotMat);
      spot.position.set(x, y, z);
      g.add(spot);
    }
    return g;
  },

  amber: () => {
    const g = new THREE.Group();
    const resinMat = glassMat(0xf59e0b, 0.68, 0.04);
    const stoneMat = pbrSurfaceMat('rock', { tint: 0x57534e, roughness: 0.86, normalScale: 1.1 });
    const inclusionMat = glowMat(0x92400e, 0.75);
    const glowCoreMat = glowMat(0xfde047, 1.3);

    // Natural mossy basalt rock cradle
    const basePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.35, 0.06),
      new THREE.Vector2(0.28, 0.13),
      new THREE.Vector2(0.18, 0.15),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(basePts, 14), stoneMat));

    // Smooth polished teardrop Baltic amber cabochon
    const dropPts = [
      new THREE.Vector2(0.0, 0.09),
      new THREE.Vector2(0.18, 0.13),
      new THREE.Vector2(0.29, 0.26),
      new THREE.Vector2(0.3, 0.42),
      new THREE.Vector2(0.22, 0.58),
      new THREE.Vector2(0.1, 0.7),
      new THREE.Vector2(0.0, 0.75),
    ];
    const amberBody = new THREE.Mesh(new THREE.LatheGeometry(dropPts, 24), resinMat);
    amberBody.scale.set(1.0, 1.0, 0.76);
    g.add(amberBody);

    // Glowing prehistoric insect silhouette suspended inside the amber
    const thorax = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.12, 8, 12), inclusionMat);
    thorax.position.set(0, 0.39, 0);
    thorax.rotation.z = 0.32;
    g.add(thorax);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), glowCoreMat);
      wing.scale.set(1.5, 0.32, 0.55);
      wing.position.set(s * 0.085, 0.43, 0);
      wing.rotation.z = s * 0.42;
      g.add(wing);
    }
    return g;
  },

  footprint: () => {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.14, 16),
      pbrSurfaceMat('stone', { tint: 0xc2b59b, roughness: 0.88 }),
    );
    slab.position.y = 0.07;
    g.add(slab);

    const boneMat = clearcoatMat(0xfaf5e8, 0.32, 0.04);
    const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 10, 20), boneMat);
    spiral.rotation.x = Math.PI / 2;
    spiral.position.y = 0.15;
    g.add(spiral);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.04, 8, 16), boneMat);
    inner.rotation.x = Math.PI / 2;
    inner.position.y = 0.16;
    g.add(inner);
    return g;
  },

  volcanogem: () => {
    const g = new THREE.Group();
    const rubyGlow = glowMat(0xef4444, 1.45);
    const brightCore = glowMat(0xfca5a5, 1.1);
    const gold = metalMat(0xeab308, 0.2);
    const obsidian = pbrSurfaceMat('rock', { tint: 0x1c1917, roughness: 0.52, normalScale: 1.2 });

    // Sculpted dark volcanic obsidian base rock
    const basePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.36, 0.07),
      new THREE.Vector2(0.28, 0.16),
      new THREE.Vector2(0.16, 0.19),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(basePts, 10), obsidian));

    // Ornate golden bezel ring with 4 curving claw prongs
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 22), gold);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.16;
    g.add(rim);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const clawCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.24, 0.15, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.26, 0.32, Math.sin(a) * 0.26),
        new THREE.Vector3(Math.cos(a) * 0.19, 0.44, Math.sin(a) * 0.19),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(clawCurve, 10, 0.02, 8, false), gold));
    }

    // Main central faceted hexagonal ruby spire + 3 angled volcanic satellite shards
    const addShard = (
      r: number,
      h: number,
      px: number,
      py: number,
      pz: number,
      rx: number,
      rz: number,
      mat: THREE.Material,
    ) => {
      const shard = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, h * 0.72, 6), mat);
      body.position.y = h * 0.36;
      shard.add(body);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, h * 0.32, 6), mat);
      tip.position.y = h * 0.88;
      shard.add(tip);
      shard.position.set(px, py, pz);
      shard.rotation.set(rx, 0, rz);
      g.add(shard);
    };

    addShard(0.17, 0.72, 0, 0.14, 0, 0.04, -0.04, rubyGlow);
    addShard(0.1, 0.46, 0.15, 0.13, 0.08, 0.22, -0.34, brightCore);
    addShard(0.095, 0.42, -0.14, 0.13, 0.07, 0.18, 0.38, rubyGlow);
    addShard(0.09, 0.4, 0.02, 0.13, -0.15, -0.36, 0.08, brightCore);
    return g;
  },

  fernleaf: () => {
    const g = new THREE.Group();
    const goldMat = clearcoatMat(0xfacc15, 0.24, 0.62);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.72, 8), goldMat);
    stem.position.y = 0.36;
    g.add(stem);

    for (let i = 0; i < 6; i++) {
      const y = 0.16 + i * 0.095;
      const w = 0.24 - i * 0.025;
      for (const sx of [-1, 1]) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, 0.08), goldMat);
        frond.position.set(sx * (w * 0.52), y, 0);
        frond.rotation.z = sx * 0.28;
        g.add(frond);
      }
    }
    return g;
  },

  drum: () => {
    const g = new THREE.Group();
    const wood = pbrSurfaceMat('wood', { tint: 0x9a5b2d, roughness: 0.82 });
    const head = plushMat(0xf7ebd2, 0xffffff, 0.88);
    const cord = clearcoatMat(0xdc2626, 0.36, 0.06);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.48, 18), wood);
    body.position.y = 0.24;
    g.add(body);

    const skin = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 18), head);
    skin.position.y = 0.49;
    g.add(skin);

    for (const y of [0.12, 0.44]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.026, 8, 20), cord);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      g.add(band);
    }
    return g;
  },

  binoculars: () => {
    const g = new THREE.Group();
    const body = clearcoatMat(0x334155, 0.28, 0.45);
    const brass = metalMat(0xd97706, 0.26);
    const lens = glassMat(0x38bdf8, 0.72, 0.06);

    for (const sx of [-1, 1]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.46, 16), body);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(sx * 0.14, 0.16, 0);
      g.add(tube);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 8, 16), brass);
      ring.position.set(sx * 0.14, 0.16, 0.22);
      g.add(ring);

      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), lens);
      glass.rotation.x = Math.PI / 2;
      glass.position.set(sx * 0.14, 0.16, 0.23);
      g.add(glass);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.2), brass);
    bridge.position.set(0, 0.18, 0);
    g.add(bridge);
    return g;
  },

  compassrose: () => {
    const g = new THREE.Group();
    const felt = plushMat(0xd6a96b, 0xfef3c7, 0.9);
    const band = clearcoatMat(0xb91c1c, 0.34, 0.06);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.045, 22), felt);
    brim.position.y = 0.04;
    g.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.28, 18), felt);
    crown.position.y = 0.18;
    g.add(crown);

    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 8, 22), band);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.1;
    g.add(ribbon);
    return g;
  },
};
