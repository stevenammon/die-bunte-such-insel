import * as THREE from 'three';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  toyMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import {
  createCuteEye,
  createOrganicLoftGeometry,
  createStarGeometry,
} from './parts';

export const REEF_OBJECT_BUILDERS: ObjectBuilderMap = {
  clownfish: () => {
    const g = new THREE.Group();
    const orange = clearcoatMat(0xf97316, 0.2, 0.08);
    const white = clearcoatMat(0xf8fafc, 0.22, 0.05);
    const black = clearcoatMat(0x18181b, 0.25, 0.05);

    const bodyGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.28, -0.34], rx: 0.025, ry: 0.05 },
        { pos: [0, 0.28, -0.16], rx: 0.11, ry: 0.18 },
        { pos: [0, 0.28, 0.06], rx: 0.165, ry: 0.22 },
        { pos: [0, 0.28, 0.26], rx: 0.115, ry: 0.15 },
        { pos: [0, 0.27, 0.36], rx: 0.045, ry: 0.065 },
      ],
      18,
      24,
    );
    g.add(new THREE.Mesh(bodyGeo, orange));

    for (const [z, r] of [
      [-0.08, 0.155],
      [0.14, 0.16],
    ] as [number, number][]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(r, 0.036, 10, 20), white);
      stripe.scale.set(0.76, 1.12, 1.0);
      stripe.position.set(0, 0.28, z);
      g.add(stripe);
    }

    // Fan-shaped caudal tail & dorsal fin
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.quadraticCurveTo(-0.18, 0.16, -0.22, 0.14);
    tailShape.quadraticCurveTo(-0.16, 0, -0.22, -0.14);
    tailShape.quadraticCurveTo(-0.18, -0.16, 0, 0);
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.025, bevelEnabled: false });
    tailGeo.rotateY(Math.PI / 2);
    tailGeo.translate(-0.012, 0.28, -0.32);
    g.add(new THREE.Mesh(tailGeo, orange));

    const dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), black);
    dorsal.scale.set(0.18, 0.72, 1.45);
    dorsal.position.set(0, 0.48, -0.02);
    g.add(dorsal);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.042);
      eye.position.set(sx * 0.11, 0.33, 0.24);
      g.add(eye);
      const pec = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), orange);
      pec.scale.set(0.25, 0.62, 1.1);
      pec.position.set(sx * 0.15, 0.23, 0.08);
      pec.rotation.y = sx * 0.45;
      g.add(pec);
    }
    return g;
  },

  /** Sculpted seamless S-curved golden seahorse */
  seahorse: () => {
    const g = new THREE.Group();
    const bodyMat = clearcoatMat(0xeab308, 0.24, 0.1);
    const finMat = clearcoatMat(0xf97316, 0.28, 0.06);

    const bodyGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.13, 0.06], rx: 0.015, ry: 0.015 },
        { pos: [0, 0.06, -0.03], rx: 0.032, ry: 0.032 },
        { pos: [0, 0.16, -0.09], rx: 0.055, ry: 0.055 },
        { pos: [0, 0.34, 0.02], rx: 0.115, ry: 0.14 },
        { pos: [0, 0.5, -0.04], rx: 0.075, ry: 0.085 },
        { pos: [0, 0.64, 0.04], rx: 0.1, ry: 0.115 },
        { pos: [0, 0.61, 0.24], rx: 0.032, ry: 0.036 },
      ],
      16,
      36,
    );
    g.add(new THREE.Mesh(bodyGeo, bodyMat));

    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), finMat);
    fin.scale.set(0.2, 1.15, 0.9);
    fin.position.set(0, 0.42, -0.11);
    g.add(fin);

    // Tiny royal crest spikes on seahorse crown
    for (let i = 0; i < 3; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), finMat);
      crest.position.set(0, 0.74 - i * 0.03, 0.02 - i * 0.045);
      crest.rotation.x = -0.35 - i * 0.25;
      g.add(crest);
    }

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.036);
      eye.position.set(sx * 0.085, 0.67, 0.09);
      g.add(eye);
    }
    return g;
  },

  /** Sculpted purple octopus with 8 gracefully curling TubeGeometry tentacles */
  octopus: () => {
    const g = new THREE.Group();
    const purple = clearcoatMat(0x8b2fc9, 0.24, 0.08);
    const spot = clearcoatMat(0xe879f9, 0.3, 0.05);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), purple);
    head.scale.set(1.0, 1.18, 1.04);
    head.position.y = 0.38;
    g.add(head);

    // 8 gracefully waving, curled organic tentacles
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const curlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.12, 0.22, sa * 0.12),
        new THREE.Vector3(ca * 0.26, 0.08, sa * 0.26),
        new THREE.Vector3(ca * 0.4, 0.07, sa * 0.4),
        new THREE.Vector3(ca * 0.46, 0.17, sa * 0.46),
      ]);
      const armGeo = new THREE.TubeGeometry(curlCurve, 14, 0.042, 8, false);
      const ap = armGeo.attributes.position as THREE.BufferAttribute;
      for (let vi = 0; vi < ap.count; vi++) {
        const vx = ap.getX(vi);
        const vz = ap.getZ(vi);
        const rad = Math.hypot(vx, vz);
        const t = Math.max(0, Math.min(1, (rad - 0.1) / 0.38));
        const c = curlCurve.getPoint(t);
        const taper = 1 - t * 0.65;
        ap.setXYZ(
          vi,
          c.x + (vx - c.x) * taper,
          c.y + (ap.getY(vi) - c.y) * taper,
          c.z + (vz - c.z) * taper,
        );
      }
      armGeo.computeVertexNormals();
      g.add(new THREE.Mesh(armGeo, purple));
    }

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.05);
      eye.position.set(sx * 0.12, 0.36, 0.23);
      g.add(eye);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), spot);
      cheek.position.set(sx * 0.17, 0.28, 0.18);
      g.add(cheek);
    }
    return g;
  },

  turtle: () => {
    const g = new THREE.Group();
    const shellMat = toyMat(0x15803d, { roughness: 0.45, surface: 'stone', normalScale: 0.35 });
    const skin = clearcoatMat(0x4ade80, 0.36, 0.05);

    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      shellMat,
    );
    shell.scale.set(0.95, 0.85, 1.2);
    shell.position.y = 0.14;
    g.add(shell);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), skin);
    head.position.set(0, 0.22, 0.42);
    g.add(head);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.036);
      eye.position.set(sx * 0.08, 0.26, 0.5);
      g.add(eye);
      const frontFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.14), skin);
      frontFin.position.set(sx * 0.32, 0.12, 0.14);
      frontFin.rotation.y = sx * -0.35;
      g.add(frontFin);
      const backFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.12), skin);
      backFin.position.set(sx * 0.24, 0.1, -0.26);
      g.add(backFin);
    }
    return g;
  },

  pearl: () => {
    const g = new THREE.Group();
    const shellMat = clearcoatMat(0xf472b6, 0.26, 0.18);
    const pearlMat = clearcoatMat(0xfefce8, 0.08, 0.22);

    const bot = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      shellMat,
    );
    bot.scale.set(1.1, 0.55, 1.0);
    bot.position.y = 0.2;
    g.add(bot);

    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      shellMat,
    );
    top.scale.set(1.1, 0.55, 1.0);
    top.position.set(0, 0.28, -0.22);
    top.rotation.x = -0.95;
    g.add(top);

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), pearlMat);
    pearl.position.y = 0.26;
    g.add(pearl);
    return g;
  },

  submarine: () => {
    const g = new THREE.Group();
    const yellow = clearcoatMat(0xfacc15, 0.2, 0.28);
    const steel = metalMat(0x475569, 0.32);
    const windowGlass = glassMat(0x38bdf8, 0.65, 0.05);

    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 10, 18), yellow);
    hull.rotation.x = Math.PI / 2;
    hull.position.y = 0.24;
    g.add(hull);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 14), yellow);
    tower.position.set(0, 0.48, 0.04);
    g.add(tower);

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), steel);
    scope.position.set(0, 0.64, 0.06);
    g.add(scope);

    const noseGlass = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), windowGlass);
    noseGlass.position.set(0, 0.24, 0.34);
    g.add(noseGlass);

    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.04), steel);
    prop.position.set(0, 0.24, -0.46);
    g.add(prop);
    return g;
  },

  divinghelmet: () => {
    const g = new THREE.Group();
    const bronze = metalMat(0xd97706, 0.24);
    const glass = glassMat(0x7dd3fc, 0.62, 0.06);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 18), bronze);
    collar.position.y = 0.06;
    g.add(collar);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), bronze);
    dome.position.y = 0.36;
    g.add(dome);

    for (const [x, z, ry] of [
      [0, 0.25, 0],
      [0.24, 0.05, Math.PI / 2],
      [-0.24, 0.05, -Math.PI / 2],
    ]) {
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14), glass);
      port.rotation.x = Math.PI / 2;
      port.rotation.z = ry;
      port.position.set(x, 0.38, z);
      g.add(port);
    }
    return g;
  },

  seacrown: () => {
    const g = new THREE.Group();
    const gold = metalMat(0xfacc15, 0.18);
    const pearl = clearcoatMat(0xf8fafc, 0.14, 0.08);
    const gem = glowMat(0x38bdf8, 1.4);

    // Lathe-turned royal trident shaft with decorative rings and finial base
    const shaftPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.068, 0.05),
      new THREE.Vector2(0.036, 0.11),
      new THREE.Vector2(0.042, 0.42),
      new THREE.Vector2(0.075, 0.48),
      new THREE.Vector2(0.048, 0.54),
      new THREE.Vector2(0.072, 0.58),
      new THREE.Vector2(0.0, 0.6),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(shaftPts, 18), gold));

    // Graceful sweeping curved outer trident prongs via TubeGeometry
    for (const s of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.52, 0),
        new THREE.Vector3(s * 0.14, 0.55, 0),
        new THREE.Vector3(s * 0.22, 0.68, 0),
        new THREE.Vector3(s * 0.19, 0.84, 0),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(prongCurve, 14, 0.026, 10, false), gold));

      const sideTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 12), gold);
      sideTip.position.set(s * 0.19, 0.89, 0);
      sideTip.rotation.z = s * 0.15;
      g.add(sideTip);

      // Decorative pearl stud at curve elbow
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), pearl);
      stud.position.set(s * 0.16, 0.56, 0.028);
      g.add(stud);
    }

    // Central spearhead prong
    const centerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.24, 14), gold);
    centerStem.position.y = 0.68;
    g.add(centerStem);
    const centerTip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.2, 12), gold);
    centerTip.position.y = 0.89;
    g.add(centerTip);

    // Filigree bezel ring + glowing turquoise ocean gem
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 10, 18), gold);
    bezel.position.set(0, 0.55, 0.045);
    g.add(bezel);
    const jewel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.078, 1), gem);
    jewel.scale.set(1, 1.18, 0.62);
    jewel.position.set(0, 0.55, 0.05);
    g.add(jewel);
    return g;
  },

  jellyfish: () => {
    const g = new THREE.Group();
    const bellMat = glowMat(0xf472b6, 1.35);
    const tentacleMat = glassMat(0xfbcfe8, 0.72, 0.1);

    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      bellMat,
    );
    bell.position.y = 0.44;
    g.add(bell);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.42, 6), tentacleMat);
      t.position.set(Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14);
      g.add(t);
    }
    return g;
  },

  coralstar: () => {
    const g = new THREE.Group();
    const coralMat = pbrSurfaceMat('stone', { tint: 0xfb7185, roughness: 0.62, normalScale: 1.0 });
    const noduleMat = clearcoatMat(0xfda4af, 0.35, 0.08);

    const star = new THREE.Mesh(createStarGeometry(5, 0.38, 0.165, 0.11), coralMat);
    star.rotation.x = -Math.PI / 2;
    star.position.y = 0.085;
    g.add(star);

    // Organic raised calcified nodules (tubercles) radiating down each of the 5 arms
    const centerBead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), noduleMat);
    centerBead.scale.set(1, 0.65, 1);
    centerBead.position.y = 0.16;
    g.add(centerBead);

    const beadGeo = new THREE.SphereGeometry(0.028, 10, 8);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i * Math.PI * 2) / 5;
      for (let k = 1; k <= 4; k++) {
        const dist = 0.075 * k;
        const sc = 1.15 - k * 0.18;
        const bead = new THREE.Mesh(beadGeo, noduleMat);
        bead.scale.set(sc, sc * 0.7, sc);
        bead.position.set(Math.cos(a) * dist, 0.155 - k * 0.008, -Math.sin(a) * dist);
        g.add(bead);
      }
    }
    return g;
  },
};
