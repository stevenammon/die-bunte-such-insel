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
import { createCuteEye, createStarGeometry } from './parts';

export const REEF_OBJECT_BUILDERS: ObjectBuilderMap = {
  clownfish: () => {
    const g = new THREE.Group();
    const orange = clearcoatMat(0xf97316, 0.22, 0.08);
    const white = clearcoatMat(0xf8fafc, 0.24, 0.05);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), orange);
    body.scale.set(0.7, 0.92, 1.48);
    body.position.y = 0.28;
    g.add(body);

    for (const z of [-0.08, 0.12]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.042, 8, 18), white);
      stripe.scale.set(0.75, 1.0, 1.0);
      stripe.position.set(0, 0.28, z);
      g.add(stripe);
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 8), orange);
    tail.rotation.x = Math.PI / 2;
    tail.scale.set(0.35, 1, 1);
    tail.position.set(0, 0.28, -0.4);
    g.add(tail);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.044);
      eye.position.set(sx * 0.13, 0.33, 0.24);
      g.add(eye);
    }
    return g;
  },

  seahorse: () => {
    const g = new THREE.Group();
    const bodyMat = clearcoatMat(0xfacc15, 0.26, 0.1);
    const finMat = clearcoatMat(0xf97316, 0.3, 0.06);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), bodyMat);
    belly.scale.set(0.82, 1.35, 1.0);
    belly.position.set(0, 0.38, 0);
    g.add(belly);

    const tail = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.042, 8, 16, Math.PI * 1.4),
      bodyMat,
    );
    tail.rotation.y = Math.PI / 2;
    tail.position.set(0, 0.14, -0.02);
    g.add(tail);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), bodyMat);
    head.position.set(0, 0.64, 0.05);
    g.add(head);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.18, 10), bodyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.62, 0.2);
    g.add(snout);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.14), finMat);
    fin.position.set(0, 0.44, -0.15);
    g.add(fin);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.038);
      eye.position.set(sx * 0.1, 0.67, 0.1);
      g.add(eye);
    }
    return g;
  },

  octopus: () => {
    const g = new THREE.Group();
    const purple = clearcoatMat(0x9333ea, 0.26, 0.08);
    const spot = clearcoatMat(0xe879f9, 0.32, 0.05);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), purple);
    head.scale.set(1.0, 1.12, 1.0);
    head.position.y = 0.36;
    g.add(head);

    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.026, 0.36, 8), purple);
      arm.rotation.z = Math.PI / 2.5;
      arm.rotation.y = -a;
      arm.position.set(Math.cos(a) * 0.26, 0.1, Math.sin(a) * 0.26);
      g.add(arm);
    }
    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.052);
      eye.position.set(sx * 0.12, 0.36, 0.23);
      g.add(eye);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), spot);
      cheek.position.set(sx * 0.18, 0.28, 0.18);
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
    const gold = metalMat(0xfacc15, 0.22);
    const gem = glowMat(0x38bdf8, 1.4);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.62, 10), gold);
    shaft.position.y = 0.31;
    g.add(shaft);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), gold);
    bar.position.y = 0.56;
    g.add(bar);

    for (const px of [-0.18, 0, 0.18]) {
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 8), gold);
      prong.position.set(px, 0.72 + (px === 0 ? 0.06 : 0), 0);
      g.add(prong);
    }
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), gem);
    jewel.position.set(0, 0.56, 0.05);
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
    const coralMat = pbrSurfaceMat('stone', { tint: 0xfb7185, roughness: 0.65 });
    const star = new THREE.Mesh(createStarGeometry(5, 0.36, 0.16, 0.12), coralMat);
    star.rotation.x = -Math.PI / 2;
    star.position.y = 0.12;
    g.add(star);
    return g;
  },
};
