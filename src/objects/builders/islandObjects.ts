import * as THREE from 'three';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
} from '../../worlds/shared/materials';
import {
  createCuteEye,
  createOrganicLoftGeometry,
  createStarGeometry,
  createWheel,
} from './parts';

export type ObjectBuilderMap = Record<string, () => THREE.Group>;

export const ISLAND_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** 1. Rotes Auto – sculpted clearcoat metallic vintage/sports car with smoked glass & chrome */
  car: () => {
    const g = new THREE.Group();
    const paint = clearcoatMat(0xa81c22, 0.14, 0.52);
    const chrome = metalMat(0xe2e8f0, 0.14);
    const glass = glassMat(0x1e2c3a, 0.72, 0.04);

    // Sculpted side-profile extruded chassis
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-0.58, 0.12);
    bodyShape.lineTo(0.58, 0.12);
    bodyShape.quadraticCurveTo(0.64, 0.24, 0.54, 0.34);
    bodyShape.lineTo(0.28, 0.38);
    bodyShape.quadraticCurveTo(0.14, 0.62, -0.06, 0.62);
    bodyShape.lineTo(-0.28, 0.6);
    bodyShape.quadraticCurveTo(-0.46, 0.42, -0.58, 0.36);
    bodyShape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    bodyGeo.translate(0, 0, -0.31);
    bodyGeo.rotateY(-Math.PI / 2);
    g.add(new THREE.Mesh(bodyGeo, paint));

    // Recessed tinted glass greenhouse
    const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.5), glass);
    cabinGlass.position.set(0, 0.48, -0.05);
    g.add(cabinGlass);

    // Chrome bumpers & grille
    for (const bz of [0.64, -0.62]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.07), chrome);
      bumper.position.set(0, 0.18, bz);
      g.add(bumper);
    }

    const headlightMat = glowMat(0xfff6d1, 1.3);
    for (const hx of [-0.21, 0.21]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 16), chrome);
      ring.position.set(hx, 0.27, 0.63);
      g.add(ring);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 8), headlightMat);
      lamp.position.set(hx, 0.27, 0.61);
      g.add(lamp);
    }

    for (const [wx, wz] of [
      [-0.36, 0.35],
      [0.36, 0.35],
      [-0.36, -0.34],
      [0.36, -0.34],
    ] as [number, number][]) {
      const w = createWheel(0.155, 0.105);
      w.position.set(wx, 0.155, wz);
      g.add(w);
    }
    return g;
  },

  /** 2. Gelbe Ente – realistic sculpted porcelain/glossy duckling with anatomical curvature */
  duck: () => {
    const g = new THREE.Group();
    const feathers = plushMat(0xdca928, 0xffe89e, 0.58);
    const billMat = clearcoatMat(0xc85a1c, 0.28, 0.04);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 16), feathers);
    body.scale.set(0.95, 0.78, 1.28);
    body.position.set(0, 0.28, 0);
    g.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 14), feathers);
    tail.rotation.x = -0.95;
    tail.position.set(0, 0.4, -0.44);
    g.add(tail);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.26, 14), feathers);
    neck.position.set(0, 0.48, 0.22);
    neck.rotation.x = 0.2;
    g.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), feathers);
    head.position.set(0, 0.64, 0.27);
    g.add(head);

    const bill = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), billMat);
    bill.scale.set(1.1, 0.4, 1.4);
    bill.position.set(0, 0.6, 0.5);
    g.add(bill);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), feathers);
      wing.scale.set(0.32, 0.68, 1.24);
      wing.position.set(side * 0.33, 0.33, -0.02);
      g.add(wing);

      const eye = createCuteEye(0.042);
      eye.position.set(side * 0.13, 0.69, 0.42);
      g.add(eye);
    }
    return g;
  },

  /** 3. Blauer Ball – realistic stitched leather soccer/beach ball */
  ball: () => {
    const g = new THREE.Group();
    const leatherBlue = pbrSurfaceMat('fabric', {
      tint: 0x1d4e89,
      roughness: 0.46,
      normalScale: 0.6,
      clearcoat: 0.25,
    });
    const leatherWhite = pbrSurfaceMat('fabric', {
      tint: 0xebe8e0,
      roughness: 0.48,
      normalScale: 0.6,
      clearcoat: 0.2,
    });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 22), leatherBlue);
    core.position.y = 0.38;
    g.add(core);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const patch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.135, 0.04, 5),
        leatherWhite,
      );
      patch.position.set(Math.cos(a) * 0.36, 0.38, Math.sin(a) * 0.36);
      patch.lookAt(0, 0.38, 0);
      patch.rotateX(Math.PI / 2);
      g.add(patch);
    }
    const topPatch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 5), leatherWhite);
    topPatch.position.y = 0.75;
    g.add(topPatch);
    return g;
  },

  /** 4. Grüner Dino – seamless sculpted organic dinosaur figurine with dorsal plates */
  dino: () => {
    const g = new THREE.Group();
    const skin = pbrSurfaceMat('rock', {
      tint: 0x457d44,
      normalScale: 0.85,
      roughness: 0.7,
    });
    const underbelly = pbrSurfaceMat('sand', {
      tint: 0xb2bc84,
      normalScale: 0.5,
      roughness: 0.8,
    });
    const ridgeMat = pbrSurfaceMat('bark', { tint: 0xc49c48, normalScale: 0.85 });

    const bodyGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.25, -0.88], rx: 0.02, ry: 0.02 },
        { pos: [0, 0.34, -0.54], rx: 0.11, ry: 0.12 },
        { pos: [0, 0.46, -0.18], rx: 0.23, ry: 0.26 },
        { pos: [0, 0.52, 0.08], rx: 0.25, ry: 0.27 },
        { pos: [0, 0.74, 0.2], rx: 0.14, ry: 0.15 },
        { pos: [0, 0.98, 0.26], rx: 0.14, ry: 0.15 },
        { pos: [0, 1.02, 0.44], rx: 0.15, ry: 0.14 },
        { pos: [0, 0.99, 0.62], rx: 0.09, ry: 0.085 },
      ],
      18,
      34,
    );
    g.add(new THREE.Mesh(bodyGeo, skin));

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), underbelly);
    belly.scale.set(0.84, 1.0, 0.68);
    belly.position.set(0, 0.48, 0.18);
    g.add(belly);

    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), ridgeMat);
      spike.scale.set(0.55, 1, 1.35);
      spike.position.set(0, 0.92 - i * 0.13, 0.08 - i * 0.17);
      spike.rotation.x = -0.42 - i * 0.1;
      g.add(spike);
    }

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.2, 8, 12), skin);
      leg.position.set(side * 0.19, 0.19, -0.02);
      g.add(leg);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), skin);
      foot.scale.set(1.0, 0.45, 1.35);
      foot.position.set(side * 0.19, 0.04, 0.03);
      g.add(foot);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.13, 6, 10), skin);
      arm.position.set(side * 0.22, 0.6, 0.21);
      arm.rotation.x = 0.72;
      g.add(arm);

      const eye = createCuteEye(0.044);
      eye.position.set(side * 0.13, 1.06, 0.46);
      g.add(eye);
    }
    return g;
  },

  /** 5. Rakete – photorealistic brushed aerospace aluminum retro rocket with brass/steel porthole */
  rocket: () => {
    const g = new THREE.Group();
    const hullMetal = metalMat(0xdce2ea, 0.22);
    const noseRed = clearcoatMat(0xa82424, 0.18, 0.45);
    const darkNozzle = metalMat(0x2d3540, 0.35);

    const pts = [
      new THREE.Vector2(0.16, 0.16),
      new THREE.Vector2(0.28, 0.36),
      new THREE.Vector2(0.31, 0.68),
      new THREE.Vector2(0.24, 0.98),
      new THREE.Vector2(0.01, 1.34),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), hullMetal));

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.242, 0.38, 24), noseRed);
    nose.position.y = 1.16;
    g.add(nose);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.16, 18), darkNozzle);
    nozzle.position.y = 0.1;
    g.add(nozzle);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 12, 24), metalMat(0x525e6c, 0.24));
    frame.position.set(0, 0.68, 0.285);
    g.add(frame);

    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), glassMat(0x64b5f6, 0.65, 0.04));
    glass.scale.set(1, 1, 0.42);
    glass.position.set(0, 0.68, 0.275);
    g.add(glass);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.38, 0.3), noseRed);
      fin.position.set(Math.sin(a) * 0.28, 0.24, Math.cos(a) * 0.28);
      fin.rotation.y = a;
      fin.rotation.x = 0.28;
      g.add(fin);
    }

    return g;
  },

  /** 6. Teddybär – realistic woven mohair plush bear with velvet sheen & satin bow */
  teddy: () => {
    const g = new THREE.Group();
    const fur = plushMat(0x8c5a32, 0xd8b084, 0.92);
    const cream = plushMat(0xdfd0b4, 0xfff5e4, 0.9);
    const ribbon = pbrSurfaceMat('fabric', { tint: 0x9c2028, roughness: 0.45, sheen: 0.6 });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), fur);
    torso.scale.set(1.0, 1.12, 0.92);
    torso.position.y = 0.38;
    g.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), cream);
    belly.scale.set(0.95, 1.05, 0.5);
    belly.position.set(0, 0.36, 0.23);
    g.add(belly);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), fur);
    head.position.set(0, 0.82, 0.02);
    g.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), cream);
    muzzle.scale.set(1.15, 0.88, 0.9);
    muzzle.position.set(0, 0.77, 0.24);
    g.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), clearcoatMat(0x1f1916, 0.22, 0.05));
    nose.position.set(0, 0.81, 0.34);
    g.add(nose);

    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), ribbon);
    bowCenter.position.set(0, 0.58, 0.26);
    g.add(bowCenter);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 10), ribbon);
      wing.rotation.z = s * (Math.PI / 2);
      wing.position.set(s * 0.08, 0.58, 0.26);
      g.add(wing);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), fur);
      ear.position.set(s * 0.21, 1.04, 0);
      g.add(ear);
      const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), cream);
      innerEar.position.set(s * 0.21, 1.04, 0.055);
      g.add(innerEar);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.18, 8, 12), fur);
      arm.position.set(s * 0.32, 0.46, 0.08);
      arm.rotation.z = s * 0.5;
      g.add(arm);

      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.18, 8, 12), fur);
      leg.rotation.x = Math.PI / 2;
      leg.position.set(s * 0.18, 0.12, 0.22);
      g.add(leg);

      const eye = createCuteEye(0.04);
      eye.position.set(s * 0.1, 0.88, 0.24);
      g.add(eye);
    }
    return g;
  },

  /** 7. Goldstern – cast solid polished gold 5-point star with inlaid medallion bezel */
  star: () => {
    const g = new THREE.Group();
    const gold = metalMat(0xe5b83b, 0.16);
    const brightGold = metalMat(0xfde047, 0.12);
    const gemMat = glowMat(0xfffbeb, 0.65);

    const starMesh = new THREE.Mesh(createStarGeometry(5, 0.44, 0.2, 0.13), gold);
    starMesh.position.y = 0.44;
    g.add(starMesh);

    // Double-sided raised medallion bezel & polished crystal center
    for (const sz of [-1, 1]) {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.024, 10, 22), brightGold);
      bezel.position.set(0, 0.44, sz * 0.078);
      g.add(bezel);

      const jewel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), gemMat);
      jewel.scale.set(1, 1, 0.48);
      jewel.position.set(0, 0.44, sz * 0.082);
      g.add(jewel);
    }
    return g;
  },

  /** 8. Oranger LKW – realistic die-cast metallic orange construction truck */
  truck: () => {
    const g = new THREE.Group();
    const orange = clearcoatMat(0xc85818, 0.2, 0.45);
    const yellow = clearcoatMat(0xd4a428, 0.24, 0.4);
    const steel = metalMat(0x3a424d, 0.38);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 1.25), steel);
    frame.position.y = 0.2;
    g.add(frame);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.45), orange);
    cab.position.set(0, 0.48, 0.36);
    g.add(cab);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.47), glassMat(0x223344, 0.72, 0.05));
    glass.position.set(0, 0.56, 0.36);
    g.add(glass);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.68), yellow);
    bed.position.set(0, 0.46, -0.25);
    g.add(bed);

    for (const [wx, wz] of [
      [-0.36, 0.38],
      [0.36, 0.38],
      [-0.36, -0.34],
      [0.36, -0.34],
    ] as [number, number][]) {
      const w = createWheel(0.16, 0.11);
      w.position.set(wx, 0.16, wz);
      g.add(w);
    }
    return g;
  },

  /** 9. Rosa Eis – textured waffle cone with realistic strawberry & vanilla scoops */
  icecream: () => {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.64, 20),
      pbrSurfaceMat('fabric', { tint: 0xc28a46, normalScale: 1.3, roughness: 0.82 }),
    );
    cone.rotation.x = Math.PI;
    cone.position.y = 0.32;
    g.add(cone);

    const scoop1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.27, 20, 16),
      plushMat(0xdc7694, 0xffd1de, 0.68),
    );
    scoop1.position.y = 0.72;
    g.add(scoop1);

    const scoop2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 18, 14),
      plushMat(0xf4ead6, 0xffffff, 0.65),
    );
    scoop2.position.y = 0.99;
    g.add(scoop2);

    const cherry = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 14, 12),
      clearcoatMat(0x9e1824, 0.1, 0.05),
    );
    cherry.position.set(0.04, 1.2, 0);
    g.add(cherry);
    return g;
  },

  /** 10. Lila Blume – botanical flower with velvet petals & natural green foliage */
  flower: () => {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.06, 0.68, 12),
      pbrSurfaceMat('foliage', { tint: 0x427a38, normalScale: 1.0 }),
    );
    stem.position.y = 0.34;
    g.add(stem);

    const leafMat = pbrSurfaceMat('foliage', { tint: 0x4f8c42, normalScale: 1.2 });
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), leafMat);
      leaf.scale.set(1.3, 0.26, 0.7);
      leaf.position.set(side * 0.18, 0.25, 0);
      leaf.rotation.z = side * 0.35;
      g.add(leaf);
    }

    const center = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), plushMat(0xdca928, 0xffe896, 0.82));
    center.position.y = 0.76;
    g.add(center);

    const petalMat = plushMat(0x884ea8, 0xe8c4ff, 0.65);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), petalMat);
      petal.scale.set(1.2, 0.38, 0.88);
      petal.position.set(Math.cos(a) * 0.24, 0.76, Math.sin(a) * 0.24);
      petal.rotation.y = -a;
      g.add(petal);
    }
    return g;
  },
};
