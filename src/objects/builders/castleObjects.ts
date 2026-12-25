import * as THREE from 'three';
import {
  glossMat,
  glowMat,
  matteMat,
  metalMat,
  toyMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import { createCuteEye, createOrganicLoftGeometry } from './parts';

export const CASTLE_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** 54. Goldkrone – royal gleaming golden crown with red & blue gems */
  crown: () => {
    const g = new THREE.Group();
    const gold = metalMat(0xfacc15, 0.18);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.24, 18), gold);
    band.position.y = 0.12;
    g.add(band);

    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), toyMat(0xdc2626));
    cushion.scale.set(1, 0.65, 1);
    cushion.position.y = 0.24;
    g.add(cushion);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), gold);
      tip.position.set(Math.cos(a) * 0.29, 0.34, Math.sin(a) * 0.29);
      g.add(tip);

      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 8, 8),
        glossMat(i % 2 === 0 ? 0xef4444 : 0x2563eb),
      );
      gem.position.set(Math.cos(a) * 0.32, 0.14, Math.sin(a) * 0.32);
      g.add(gem);
    }
    return g;
  },

  /** 55. Baby-Drache – sculpted organic emerald dragon with curved lofted body & arched webbed wings */
  dragon: () => {
    const g = new THREE.Group();
    const green = glossMat(0x0f8a62);
    const belly = toyMat(0xecc64b, { roughness: 0.62 });
    const wingMat = glossMat(0xd96318);
    const hornMat = glossMat(0xf4e3b8);

    // Seamless S-curved dragon body from tail tip -> chest -> graceful neck -> snout
    const bodyGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.18, -0.78], rx: 0.02, ry: 0.02 },
        { pos: [0, 0.24, -0.46], rx: 0.09, ry: 0.095 },
        { pos: [0, 0.38, -0.1], rx: 0.23, ry: 0.24 },
        { pos: [0, 0.48, 0.12], rx: 0.21, ry: 0.22 },
        { pos: [0, 0.7, 0.18], rx: 0.12, ry: 0.125 },
        { pos: [0, 0.84, 0.24], rx: 0.155, ry: 0.145 },
        { pos: [0, 0.81, 0.44], rx: 0.095, ry: 0.085 },
      ],
      18,
      32,
    );
    g.add(new THREE.Mesh(bodyGeo, green));

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), belly);
    chest.scale.set(0.82, 1.02, 0.64);
    chest.position.set(0, 0.43, 0.2);
    g.add(chest);

    // Sculpted arched dragon bat-wing silhouette
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.2, 0.28, 0.46, 0.24);
    wingShape.quadraticCurveTo(0.38, 0.04, 0.44, -0.14);
    wingShape.quadraticCurveTo(0.26, -0.06, 0.2, -0.16);
    wingShape.quadraticCurveTo(0.1, -0.05, 0, -0.12);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    wingGeo.translate(0, 0, -0.012);

    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 10), hornMat);
      horn.position.set(s * 0.1, 0.98, 0.16);
      horn.rotation.z = -s * 0.28;
      horn.rotation.x = -0.35;
      g.add(horn);

      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.scale.x = s;
      wing.position.set(s * 0.18, 0.56, -0.04);
      wing.rotation.y = -s * 0.45;
      wing.rotation.z = s * 0.18;
      g.add(wing);

      const eye = createCuteEye(0.046);
      eye.position.set(s * 0.115, 0.87, 0.35);
      g.add(eye);

      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.16, 6, 10), green);
      leg.position.set(s * 0.17, 0.16, 0.04);
      g.add(leg);
    }
    return g;
  },

  /** 56. Ritter-Schild – royal blue & gold heraldic shield */
  knight: () => {
    const g = new THREE.Group();
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 0.72, 6), glossMat(0x2563eb));
    shield.scale.set(1.0, 1.0, 0.24);
    shield.position.y = 0.4;
    g.add(shield);

    const gold = metalMat(0xfacc15, 0.22);
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.62, 0.18), gold);
    vBar.position.y = 0.4;
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.18), gold);
    hBar.position.y = 0.44;
    g.add(vBar, hBar);
    return g;
  },

  /** 57. Schwert – shiny toy knight sword standing upright in a small stone */
  sword: () => {
    const g = new THREE.Group();
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      matteMat(0x64748b),
    );
    stone.scale.set(1.2, 0.65, 1.1);
    stone.position.y = 0.16;
    g.add(stone);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.04), metalMat(0xe2e8f0, 0.16));
    blade.position.y = 0.56;
    g.add(blade);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.09), metalMat(0xfacc15, 0.22));
    guard.position.y = 0.9;
    g.add(guard);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.22, 10), matteMat(0x78350f));
    grip.position.y = 1.04;
    g.add(grip);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), metalMat(0xfacc15, 0.2));
    pommel.position.y = 1.18;
    g.add(pommel);
    return g;
  },

  /** 58. Ritterpferd – charming wooden knight horse with red saddle */
  horse: () => {
    const g = new THREE.Group();
    const brown = matteMat(0x92400e);
    const saddleMat = glossMat(0xef4444);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.44, 8, 12), brown);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.46;
    g.add(body);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.28), saddleMat);
    saddle.position.y = 0.62;
    g.add(saddle);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.36, 10), brown);
    neck.position.set(0, 0.72, 0.26);
    neck.rotation.x = 0.35;
    g.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.38), brown);
    head.position.set(0, 0.88, 0.4);
    g.add(head);

    for (const s of [-1, 1]) {
      const eye = createCuteEye(0.045);
      eye.position.set(s * 0.11, 0.92, 0.46);
      g.add(eye);
      for (const lz of [-0.2, 0.2]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.36, 8), brown);
        leg.position.set(s * 0.14, 0.18, lz);
        g.add(leg);
      }
    }
    return g;
  },

  /** 59. Goldkelch – gleaming royal golden goblet */
  goblet: () => {
    const g = new THREE.Group();
    const gold = metalMat(0xfacc15, 0.18);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.12, 16), gold);
    foot.position.y = 0.06;
    g.add(foot);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 12), gold);
    stem.position.y = 0.26;
    g.add(stem);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.14, 0.36, 18), gold);
    cup.position.y = 0.56;
    g.add(cup);

    const ruby = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glossMat(0xef4444));
    ruby.position.set(0, 0.56, 0.24);
    g.add(ruby);
    return g;
  },

  /** 60. Burgschlüssel – big antique golden skeleton key */
  key: () => {
    const g = new THREE.Group();
    const gold = metalMat(0xf59e0b, 0.22);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 18), gold);
    ring.position.y = 0.78;
    g.add(ring);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 10), gold);
    shaft.position.y = 0.32;
    g.add(shaft);

    const bit1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.06), gold);
    bit1.position.set(0.11, 0.12, 0);
    const bit2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.06), gold);
    bit2.position.set(0.09, 0.24, 0);
    g.add(bit1, bit2);
    return g;
  },

  /** 61. Schatzrolle – cream parchment scroll tied with red ribbon */
  scroll: () => {
    const g = new THREE.Group();
    const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.74, 16), matteMat(0xfef3c7));
    paper.rotation.z = Math.PI / 2;
    paper.position.y = 0.18;
    g.add(paper);

    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 16), glossMat(0xef4444));
    ribbon.rotation.y = Math.PI / 2;
    ribbon.position.y = 0.18;
    g.add(ribbon);

    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12), glossMat(0xdc2626));
    seal.position.set(0, 0.35, 0);
    g.add(seal);
    return g;
  },

  /** 62. Fackel – castle wooden torch with bright glowing flame */
  torch: () => {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.68, 10), matteMat(0x78350f));
    handle.position.y = 0.34;
    g.add(handle);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.14, 10), metalMat(0x334155));
    cup.position.y = 0.7;
    g.add(cup);

    const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 12), glowMat(0xf97316, 1.2));
    flameOuter.position.y = 0.94;
    g.add(flameOuter);

    const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 10), glowMat(0xfef08a, 1.4));
    flameInner.position.y = 0.88;
    g.add(flameInner);
    return g;
  },

  /** 63. Laute – charming wooden medieval lute */
  lute: () => {
    const g = new THREE.Group();
    const wood = toyMat(0xd97706, { roughness: 0.45 });
    const dark = matteMat(0x78350f);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), wood);
    body.scale.set(0.9, 1.15, 0.55);
    body.position.y = 0.32;
    g.add(body);

    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), dark);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(0, 0.34, 0.14);
    g.add(hole);

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.06), dark);
    neck.position.y = 0.82;
    g.add(neck);
    return g;
  },

  /** 64. Katapult – cute miniature wooden siege catapult with boulder */
  catapult: () => {
    const g = new THREE.Group();
    const wood = matteMat(0x92400e);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.76), wood);
    frame.position.y = 0.16;
    g.add(frame);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.72), matteMat(0xb45309));
    arm.position.set(0, 0.42, -0.04);
    arm.rotation.x = 0.55;
    g.add(arm);

    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.16, 0),
      matteMat(0x64748b),
    );
    boulder.position.set(0, 0.64, -0.32);
    g.add(boulder);

    for (const [wx, wz] of [
      [-0.34, 0.24],
      [0.34, 0.24],
      [-0.34, -0.24],
      [0.34, -0.24],
    ] as [number, number][]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), matteMat(0x451a03));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.13, wz);
      g.add(wheel);
    }
    return g;
  },
};
