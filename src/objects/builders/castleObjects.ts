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

  /** 60. Burgschlüssel – ornate gothic brass skeleton key with trefoil bow & ward bit */
  key: () => {
    const g = new THREE.Group();
    const gold = metalMat(0xeab308, 0.2);
    const bronze = metalMat(0xb45309, 0.32);

    // Ornate trefoil clover bow
    const mainBow = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.036, 12, 24), gold);
    mainBow.position.y = 0.78;
    g.add(mainBow);
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
      const lobe = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.028, 10, 18), gold);
      lobe.position.set(Math.cos(a) * 0.135, 0.78 + Math.sin(a) * 0.135, 0);
      g.add(lobe);
    }
    const centerStud = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), bronze);
    centerStud.position.set(0, 0.78, 0);
    g.add(centerStud);

    // Lathe-turned tapered key shaft with decorative collars
    const shaftPts = [
      new THREE.Vector2(0.0, 0.02),
      new THREE.Vector2(0.048, 0.04),
      new THREE.Vector2(0.042, 0.1),
      new THREE.Vector2(0.038, 0.44),
      new THREE.Vector2(0.068, 0.49),
      new THREE.Vector2(0.04, 0.54),
      new THREE.Vector2(0.062, 0.6),
      new THREE.Vector2(0.045, 0.65),
    ];
    const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftPts, 18), gold);
    g.add(shaft);

    // Sculpted warded bit with notch cutouts
    const bitShape = new THREE.Shape();
    bitShape.moveTo(0.02, 0.06);
    bitShape.lineTo(0.22, 0.06);
    bitShape.lineTo(0.22, 0.13);
    bitShape.lineTo(0.15, 0.13);
    bitShape.lineTo(0.15, 0.17);
    bitShape.lineTo(0.21, 0.17);
    bitShape.lineTo(0.21, 0.25);
    bitShape.lineTo(0.12, 0.25);
    bitShape.lineTo(0.12, 0.21);
    bitShape.lineTo(0.02, 0.21);
    bitShape.closePath();
    const bitGeo = new THREE.ExtrudeGeometry(bitShape, {
      depth: 0.046,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
    bitGeo.translate(0, 0, -0.023);
    g.add(new THREE.Mesh(bitGeo, gold));
    return g;
  },

  /** 61. Schatzrolle – rolled antique parchment scroll with finials, wavy flap & embossed wax seal */
  scroll: () => {
    const g = new THREE.Group();
    const paperMat = matteMat(0xfef3c7);
    const innerPaperMat = matteMat(0xe8d5a8);
    const gold = metalMat(0xd99b26, 0.22);
    const wax = glossMat(0xdc2626);
    const ribbonMat = glossMat(0xef4444);

    // Rolled parchment tube with recessed hollow core rings on both ends
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.72, 24), paperMat);
    roll.rotation.z = Math.PI / 2;
    roll.position.y = 0.16;
    g.add(roll);

    // Decorative turned wooden/gold scroll rod & finials peeking out each side
    const rodPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.052, 0.03),
      new THREE.Vector2(0.036, 0.06),
      new THREE.Vector2(0.058, 0.095),
      new THREE.Vector2(0.025, 0.12),
    ];
    const finialGeo = new THREE.LatheGeometry(rodPts, 16);
    for (const sx of [-1, 1]) {
      const recess = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 10, 20), innerPaperMat);
      recess.rotation.y = Math.PI / 2;
      recess.position.set(sx * 0.355, 0.16, 0);
      g.add(recess);

      const finial = new THREE.Mesh(finialGeo, gold);
      finial.rotation.z = sx * (Math.PI / 2);
      finial.position.set(sx * 0.48, 0.16, 0);
      g.add(finial);
    }

    // Gently curled parchment flap peeking beneath the scroll
    const flapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0.08),
      new THREE.Vector3(0, 0.035, 0.19),
      new THREE.Vector3(0, 0.065, 0.27),
    ]);
    const flapTube = new THREE.Mesh(new THREE.TubeGeometry(flapCurve, 12, 0.018, 8, false), innerPaperMat);
    flapTube.scale.set(16, 0.7, 1);
    g.add(flapTube);

    // Ribbon wrap + twin trailing ribbon tails
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.028, 12, 24), ribbonMat);
    ribbon.rotation.y = Math.PI / 2;
    ribbon.position.y = 0.16;
    g.add(ribbon);

    // Embossed royal wax seal with outer drip ring
    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 10, 18), wax);
    sealRing.rotation.x = Math.PI / 2;
    sealRing.position.set(0, 0.315, 0.02);
    g.add(sealRing);
    const sealCore = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.032, 18), wax);
    sealCore.position.set(0, 0.315, 0.02);
    g.add(sealCore);
    return g;
  },

  /** 62. Fackel – medieval forged-iron brazier torch with turned handle & layered flame */
  torch: () => {
    const g = new THREE.Group();
    const wood = matteMat(0x78350f);
    const iron = metalMat(0x334155, 0.34);

    // Lathe-turned wooden handle with pommel and flared grip
    const handlePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.065, 0.035),
      new THREE.Vector2(0.042, 0.08),
      new THREE.Vector2(0.056, 0.36),
      new THREE.Vector2(0.082, 0.62),
      new THREE.Vector2(0.105, 0.68),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(handlePts, 18), wood));

    // Forged iron rings + 6-bar brazier cage
    const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 10, 18), iron);
    lowerRing.rotation.x = Math.PI / 2;
    lowerRing.position.y = 0.64;
    g.add(lowerRing);

    const upperRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 10, 20), iron);
    upperRing.rotation.x = Math.PI / 2;
    upperRing.position.y = 0.84;
    g.add(upperRing);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const barCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.085, 0.64, Math.sin(a) * 0.085),
        new THREE.Vector3(Math.cos(a) * 0.145, 0.74, Math.sin(a) * 0.145),
        new THREE.Vector3(Math.cos(a) * 0.16, 0.85, Math.sin(a) * 0.16),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 8, 0.014, 8, false), iron));
    }

    // Layered lathe-sculpted teardrop flames
    const outerFlamePts = [
      new THREE.Vector2(0.0, 0.7),
      new THREE.Vector2(0.135, 0.78),
      new THREE.Vector2(0.155, 0.88),
      new THREE.Vector2(0.095, 1.02),
      new THREE.Vector2(0.025, 1.15),
      new THREE.Vector2(0.0, 1.2),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(outerFlamePts, 18), glowMat(0xf97316, 1.25)));

    const innerFlamePts = [
      new THREE.Vector2(0.0, 0.74),
      new THREE.Vector2(0.085, 0.82),
      new THREE.Vector2(0.072, 0.94),
      new THREE.Vector2(0.0, 1.06),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(innerFlamePts, 14), glowMat(0xfef08a, 1.45)));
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

  /** 64. Katapult – detailed medieval timber siege catapult with A-frame, torsion rope, spoked wheels & boulder */
  catapult: () => {
    const g = new THREE.Group();
    const darkWood = matteMat(0x6b3510);
    const oakWood = matteMat(0x9a5520);
    const iron = metalMat(0x334155, 0.38);
    const ropeMat = matteMat(0xc8a46e);
    const stoneMat = matteMat(0x64748b);

    // Heavy timber chassis rails + crossbeams
    for (const sx of [-0.26, 0.26]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.78), darkWood);
      rail.position.set(sx, 0.16, 0);
      g.add(rail);

      // Vertical & diagonal A-frame uprights
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.46, 0.075), darkWood);
      post.position.set(sx, 0.4, 0.12);
      g.add(post);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), oakWood);
      brace.position.set(sx, 0.36, -0.04);
      brace.rotation.x = 0.62;
      g.add(brace);
    }
    for (const sz of [-0.32, 0.0, 0.32]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.08), oakWood);
      beam.position.set(0, 0.16, sz);
      g.add(beam);
    }
    // Top padded crossbar stop
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.62, 12), oakWood);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 0.58, 0.12);
    g.add(crossbar);

    // Twisted torsion rope coil & iron ratchets
    const torsion = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.56, 14), ropeMat);
    torsion.rotation.z = Math.PI / 2;
    torsion.position.set(0, 0.24, 0.14);
    g.add(torsion);
    for (const sx of [-0.32, 0.32]) {
      const ratchet = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), iron);
      ratchet.rotation.z = Math.PI / 2;
      ratchet.position.set(sx, 0.24, 0.14);
      g.add(ratchet);
    }

    // Throwing arm with iron reinforcing bands & lathe-turned cupped spoon
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.72, 12), oakWood);
    arm.position.set(0, 0.44, -0.08);
    arm.rotation.x = -0.92;
    g.add(arm);

    const cupPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.11, 0.02),
      new THREE.Vector2(0.16, 0.09),
      new THREE.Vector2(0.135, 0.11),
      new THREE.Vector2(0.0, 0.04),
    ];
    const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 16), darkWood);
    cup.position.set(0, 0.58, -0.34);
    cup.rotation.x = 0.25;
    g.add(cup);

    // Multi-faceted granite boulder sitting in the catapult cup
    const boulder = new THREE.Mesh(new THREE.IcosahedronGeometry(0.145, 1), stoneMat);
    boulder.scale.set(1.05, 0.92, 0.98);
    boulder.position.set(0, 0.71, -0.36);
    g.add(boulder);

    // 4 spoked iron-rimmed wagon wheels on axles
    for (const sz of [-0.24, 0.24]) {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.74, 10), iron);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.14, sz);
      g.add(axle);

      for (const sx of [-0.34, 0.34]) {
        const w = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.024, 10, 18), iron);
        tire.rotation.y = Math.PI / 2;
        w.add(tire);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 10), darkWood);
        hub.rotation.z = Math.PI / 2;
        w.add(hub);
        for (let k = 0; k < 4; k++) {
          const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.23, 6), oakWood);
          spoke.rotation.x = (k * Math.PI) / 4;
          w.add(spoke);
        }
        w.position.set(sx, 0.14, sz);
        g.add(w);
      }
    }
    return g;
  },
};
