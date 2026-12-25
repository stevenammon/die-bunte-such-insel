import * as THREE from 'three';
import {
  clearcoatMat,
  glassMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import {
  createCuteEye,
  createOrganicLoftGeometry,
  createSculptedBevelBox,
  createWheel,
} from './parts';

export const FARM_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** Sculpted clearcoat farm tractor with beveled hood, chrome grille, mudguards, and framed glass cab */
  tractor: () => {
    const g = new THREE.Group();
    const green = clearcoatMat(0x16803c, 0.2, 0.3);
    const yellow = clearcoatMat(0xeab308, 0.22, 0.2);
    const darkMetal = metalMat(0x28313d, 0.34);
    const chrome = metalMat(0xdce3ec, 0.16);
    const glass = glassMat(0xbae6fd, 0.56, 0.05);

    // Sculpted lower chassis frame
    const chassis = new THREE.Mesh(createSculptedBevelBox(0.32, 0.14, 0.74, 0.02), darkMetal);
    chassis.position.set(0, 0.2, 0.04);
    g.add(chassis);

    // Beveled engine hood + chrome radiator grille + headlights
    const hood = new THREE.Mesh(createSculptedBevelBox(0.34, 0.28, 0.48, 0.045), green);
    hood.position.set(0, 0.36, 0.2);
    g.add(hood);

    const grille = new THREE.Mesh(createSculptedBevelBox(0.24, 0.18, 0.04, 0.01), darkMetal);
    grille.position.set(0, 0.35, 0.44);
    g.add(grille);

    const stripe = new THREE.Mesh(createSculptedBevelBox(0.355, 0.045, 0.44, 0.01), yellow);
    stripe.position.set(0, 0.36, 0.18);
    g.add(stripe);

    const lampMat = clearcoatMat(0xfff7cc, 0.1, 0.1);
    for (const sx of [-0.14, 0.14]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12), lampMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(sx, 0.38, 0.44);
      g.add(lamp);

      // Curved mudguard fender over each rear wheel
      const fender = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.15, 16, 1, true, -0.9, 1.8),
        green,
      );
      fender.rotation.z = Math.PI / 2;
      fender.position.set(sx * 1.85, 0.24, -0.18);
      g.add(fender);
    }

    // Glass operator cab with dark metal corner A-pillars + beveled canopy roof
    const cab = new THREE.Mesh(createSculptedBevelBox(0.4, 0.36, 0.34, 0.025), glass);
    cab.position.set(0, 0.56, -0.14);
    g.add(cab);

    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.3, 0.02]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 6), darkMetal);
        pillar.position.set(sx, 0.56, sz);
        g.add(pillar);
      }
    }

    const roof = new THREE.Mesh(createSculptedBevelBox(0.48, 0.065, 0.42, 0.02), yellow);
    roof.position.set(0, 0.77, -0.14);
    g.add(roof);

    // Chrome curved exhaust stack
    const exhaustCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.15, 0.46, 0.32),
      new THREE.Vector3(0.16, 0.66, 0.32),
      new THREE.Vector3(0.19, 0.76, 0.28),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(exhaustCurve, 8, 0.024, 8, false), chrome));

    // Iconic big lugged rear wheels & smaller steerable front wheels
    for (const sx of [-1, 1]) {
      const rear = createWheel(0.22, 0.14);
      rear.position.set(sx * 0.26, 0.22, -0.18);
      g.add(rear);
      const front = createWheel(0.135, 0.1);
      front.position.set(sx * 0.22, 0.135, 0.32);
      g.add(front);
    }
    return g;
  },

  /** Sculpted organic Holstein dairy cow with curved spine, soft snout, horns & hooves */
  cow: () => {
    const g = new THREE.Group();
    const white = plushMat(0xf4f4f0, 0xffffff, 0.88);
    const black = plushMat(0x1f242c, 0x475569, 0.9);
    const pink = plushMat(0xe8a0b8, 0xffffff, 0.82);
    const hornMat = clearcoatMat(0xe6d6b8, 0.28, 0.05);
    const hoofMat = clearcoatMat(0x282624, 0.34, 0.08);

    // Seamless organic bovine torso -> shoulders -> neck -> head -> muzzle
    const bodyGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.38, -0.34], rx: 0.14, ry: 0.15 },
        { pos: [0, 0.41, -0.16], rx: 0.21, ry: 0.19 },
        { pos: [0, 0.4, 0.08], rx: 0.2, ry: 0.19 },
        { pos: [0, 0.44, 0.26], rx: 0.15, ry: 0.16 },
        { pos: [0, 0.52, 0.38], rx: 0.135, ry: 0.13 },
        { pos: [0, 0.48, 0.52], rx: 0.1, ry: 0.085 },
      ],
      18,
      28,
    );
    g.add(new THREE.Mesh(bodyGeo, white));

    // Rounded soft pink cow muzzle
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 12), pink);
    muzzle.scale.set(1.18, 0.78, 0.88);
    muzzle.position.set(0, 0.46, 0.53);
    g.add(muzzle);

    // Organic Holstein coat patches hugging the body
    for (const [x, y, z, sx, sy, sz] of [
      [0.16, 0.43, 0.04, 0.42, 0.85, 1.2],
      [-0.16, 0.39, -0.14, 0.42, 0.9, 1.15],
      [0.05, 0.52, -0.18, 0.85, 0.4, 0.95],
    ]) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), black);
      spot.scale.set(sx, sy, sz);
      spot.position.set(x, y, z);
      g.add(spot);
    }

    // Swishing curved tail with dark tuft
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, -0.32),
      new THREE.Vector3(0.04, 0.28, -0.4),
      new THREE.Vector3(0.06, 0.14, -0.38),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.018, 6, false), white));
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 8), black);
    tuft.rotation.x = Math.PI;
    tuft.position.set(0.06, 0.12, -0.38);
    g.add(tuft);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.034);
      eye.position.set(sx * 0.105, 0.54, 0.46);
      g.add(eye);

      // Curved ears & horns
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), black);
      ear.scale.set(1.4, 0.52, 0.68);
      ear.position.set(sx * 0.16, 0.57, 0.35);
      ear.rotation.z = sx * -0.25;
      g.add(ear);

      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 8), hornMat);
      horn.position.set(sx * 0.09, 0.65, 0.36);
      horn.rotation.z = sx * -0.32;
      g.add(horn);
    }

    for (const [lx, lz] of [
      [-0.12, 0.18],
      [0.12, 0.18],
      [-0.12, -0.22],
      [0.12, -0.22],
    ]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.19, 6, 10), white);
      leg.position.set(lx, 0.16, lz);
      g.add(leg);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.055, 10), hoofMat);
      hoof.position.set(lx, 0.028, lz);
      g.add(hoof);
    }
    return g;
  },

  pig: () => {
    const g = new THREE.Group();
    const pink = plushMat(0xf472b6, 0xfce7f3, 0.86);
    const snoutMat = clearcoatMat(0xf9a8d4, 0.34, 0.05);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), pink);
    body.scale.set(0.95, 0.88, 1.25);
    body.position.set(0, 0.3, 0);
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), pink);
    head.position.set(0, 0.38, 0.28);
    g.add(head);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.08, 14), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.35, 0.46);
    g.add(snout);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.036);
      eye.position.set(sx * 0.09, 0.43, 0.42);
      g.add(eye);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 6), pink);
      ear.position.set(sx * 0.12, 0.54, 0.26);
      g.add(ear);
    }
    for (const [lx, lz] of [
      [-0.12, 0.14],
      [0.12, 0.14],
      [-0.12, -0.16],
      [0.12, -0.16],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.18, 8), pink);
      leg.position.set(lx, 0.09, lz);
      g.add(leg);
    }
    return g;
  },

  sheep: () => {
    const g = new THREE.Group();
    const wool = plushMat(0xfaf8f2, 0xffffff, 0.96);
    const dark = plushMat(0x27272a, 0x52525b, 0.9);

    for (const [x, y, z, r] of [
      [0, 0.36, 0, 0.24],
      [0.14, 0.38, 0.12, 0.16],
      [-0.14, 0.38, 0.12, 0.16],
      [0.12, 0.36, -0.16, 0.17],
      [-0.12, 0.36, -0.16, 0.17],
      [0, 0.48, -0.02, 0.18],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), wool);
      puff.position.set(x, y, z);
      g.add(puff);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), dark);
    head.scale.set(0.88, 0.92, 1.15);
    head.position.set(0, 0.42, 0.32);
    g.add(head);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.034);
      eye.position.set(sx * 0.075, 0.46, 0.43);
      g.add(eye);
    }
    for (const [lx, lz] of [
      [-0.12, 0.14],
      [0.12, 0.14],
      [-0.12, -0.16],
      [0.12, -0.16],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.22, 8), dark);
      leg.position.set(lx, 0.11, lz);
      g.add(leg);
    }
    return g;
  },

  chicken: () => {
    const g = new THREE.Group();
    const feather = plushMat(0xfef9ee, 0xffffff, 0.9);
    const combMat = clearcoatMat(0xdc2626, 0.3, 0.05);
    const beakMat = clearcoatMat(0xf59e0b, 0.26, 0.06);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), feather);
    body.scale.set(0.88, 0.95, 1.2);
    body.position.set(0, 0.28, 0);
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), feather);
    head.position.set(0, 0.5, 0.16);
    g.add(head);

    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.14), combMat);
    comb.position.set(0, 0.63, 0.16);
    g.add(comb);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 8), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.49, 0.31);
    g.add(beak);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.032);
      eye.position.set(sx * 0.085, 0.53, 0.24);
      g.add(eye);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), beakMat);
      leg.position.set(sx * 0.08, 0.08, 0);
      g.add(leg);
    }
    return g;
  },

  pumpkin: () => {
    const g = new THREE.Group();
    const orange = clearcoatMat(0xea580c, 0.32, 0.05);
    const stemMat = pbrSurfaceMat('bark', { tint: 0x3f6212, roughness: 0.9 });

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), orange);
      lobe.scale.set(0.62, 0.95, 1.0);
      lobe.position.set(Math.cos(a) * 0.12, 0.24, Math.sin(a) * 0.12);
      lobe.rotation.y = -a;
      g.add(lobe);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 0.16, 8), stemMat);
    stem.position.y = 0.5;
    stem.rotation.z = 0.22;
    g.add(stem);
    return g;
  },

  sunflower: () => {
    const g = new THREE.Group();
    const stemMat = pbrSurfaceMat('foliage', { tint: 0x2f7a34, roughness: 0.8 });
    const petalMat = clearcoatMat(0xfacc15, 0.32, 0.05);
    const centerMat = plushMat(0x5c3a1e, 0x926238, 0.94);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.62, 10), stemMat);
    stem.position.y = 0.31;
    g.add(stem);

    const head = new THREE.Group();
    head.position.set(0, 0.68, 0);
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 18), centerMat);
    disk.rotation.x = Math.PI / 2;
    head.add(disk);

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), petalMat);
      p.scale.set(0.65, 1.55, 0.35);
      p.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, -0.01);
      p.rotation.z = a - Math.PI / 2;
      head.add(p);
    }
    g.add(head);
    return g;
  },

  milkcan: () => {
    const g = new THREE.Group();
    const steel = metalMat(0xdce4ec, 0.22);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.44, 18), steel);
    body.position.y = 0.22;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.16, 16), steel);
    neck.position.y = 0.52;
    g.add(neck);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 16), steel);
    lid.position.y = 0.62;
    g.add(lid);
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 12, Math.PI), steel);
      h.rotation.z = sx * -Math.PI / 2;
      h.position.set(sx * 0.19, 0.44, 0);
      g.add(h);
    }
    return g;
  },

  strawhat: () => {
    const g = new THREE.Group();
    const straw = plushMat(0xeab308, 0xfef08a, 0.92);
    const ribbon = clearcoatMat(0xdc2626, 0.34, 0.05);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 22), straw);
    brim.position.y = 0.04;
    g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.24, 18), straw);
    crown.position.y = 0.16;
    g.add(crown);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.028, 8, 20), ribbon);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.09;
    g.add(band);
    return g;
  },

  wheelbarrow: () => {
    const g = new THREE.Group();
    const red = clearcoatMat(0xdc2626, 0.24, 0.25);
    const wood = pbrSurfaceMat('wood', { tint: 0x8b5e34, roughness: 0.85 });

    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.24, 4), red);
    tub.rotation.y = Math.PI / 4;
    tub.position.set(0, 0.32, 0.05);
    g.add(tub);

    for (const sx of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), wood);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(sx * 0.14, 0.24, -0.14);
      g.add(handle);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6), wood);
      leg.position.set(sx * 0.14, 0.11, -0.16);
      g.add(leg);
    }
    const wheel = createWheel(0.13, 0.08);
    wheel.position.set(0, 0.13, 0.34);
    g.add(wheel);
    return g;
  },
};
