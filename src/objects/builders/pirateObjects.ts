import * as THREE from 'three';
import {
  clearcoatMat,
  glassMat,
  matteMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import { createCuteEye, createStarGeometry } from './parts';

export const PIRATE_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** 11. Papagei – photorealistic Scarlet Macaw with velvet plumage sheen, hooked keratin beak & gripping talons */
  parrot: () => {
    const g = new THREE.Group();
    const scarlet = plushMat(0xb82424, 0xff8070, 0.72);
    const cobalt = plushMat(0x1e4c9a, 0x7cb0ff, 0.68);
    const ochre = plushMat(0xdca424, 0xffe484, 0.72);
    const facialSkin = plushMat(0xeee8dc, 0xffffff, 0.82);
    const beakMat = clearcoatMat(0xd4b686, 0.28, 0.04);
    const darkKeratin = clearcoatMat(0x1f242c, 0.3, 0.06);

    // Gripping scaly feet sitting cleanly on the weathered wooden post
    const footMat = pbrSurfaceMat('rock', { tint: 0x5c6066, normalScale: 0.9 });
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.13, 10), footMat);
      leg.position.set(s * 0.09, 0.07, 0.03);
      g.add(leg);
      const talon = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.015, 6, 10, Math.PI), footMat);
      talon.rotation.y = Math.PI / 2;
      talon.position.set(s * 0.09, 0.02, 0.06);
      g.add(talon);
    }

    // Anatomically curved macaw torso via LatheGeometry
    const bodyPts = [
      new THREE.Vector2(0.06, 0.14),
      new THREE.Vector2(0.18, 0.26),
      new THREE.Vector2(0.23, 0.44),
      new THREE.Vector2(0.19, 0.62),
      new THREE.Vector2(0.13, 0.74),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 24), scarlet);
    body.rotation.x = 0.22;
    g.add(body);

    // Layered wing coverts (golden-ochre mid wing + cobalt primary flight feathers)
    for (const s of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), ochre);
      shoulder.scale.set(0.36, 0.95, 1.15);
      shoulder.position.set(s * 0.21, 0.48, -0.02);
      g.add(shoulder);

      const primaries = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 8, 12), cobalt);
      primaries.position.set(s * 0.19, 0.32, -0.1);
      primaries.rotation.x = 0.28;
      g.add(primaries);
    }

    // Long sculpted scarlet & cobalt tail feathers
    const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.62, 12), cobalt);
    tailMain.rotation.x = Math.PI - 0.36;
    tailMain.position.set(0, 0.16, -0.28);
    g.add(tailMain);

    // Sleek macaw head + bare white cheek patch
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), scarlet);
    head.scale.set(0.95, 0.96, 1.08);
    head.position.set(0, 0.8, 0.09);
    g.add(head);

    for (const s of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), facialSkin);
      cheek.scale.set(0.42, 0.82, 0.95);
      cheek.position.set(s * 0.145, 0.8, 0.14);
      g.add(cheek);

      const eye = createCuteEye(0.036);
      eye.position.set(s * 0.14, 0.82, 0.19);
      g.add(eye);
    }

    // Curved macaw hooked upper & lower beak
    const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 14), beakMat);
    upperBeak.rotation.x = Math.PI * 0.66;
    upperBeak.position.set(0, 0.76, 0.31);
    g.add(upperBeak);

    const lowerBeak = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), darkKeratin);
    lowerBeak.position.set(0, 0.7, 0.24);
    g.add(lowerBeak);

    return g;
  },

  /** 12. Schatztruhe – weathered planked oak treasure chest with hammered brass bands & gold hoard */
  chest: () => {
    const g = new THREE.Group();
    const oak = pbrSurfaceMat('wood', { tint: 0x6b4426, normalScale: 1.55 });
    const brass = metalMat(0xc89a34, 0.24);
    const gold = metalMat(0xe5b83b, 0.18);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.56), oak);
    base.position.y = 0.21;
    g.add(base);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.42, -0.28);
    lidPivot.rotation.x = -0.34;

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.84, 20, 1, false, 0, Math.PI),
      oak,
    );
    lid.rotation.z = Math.PI / 2;
    lid.position.set(0, 0, 0.28);
    lidPivot.add(lid);

    for (const sx of [-0.34, 0, 0.34]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.286, 0.026, 10, 20, Math.PI), brass);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 0, 0.28);
      lidPivot.add(strap);
    }
    g.add(lidPivot);

    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.06), brass);
    lock.position.set(0, 0.36, 0.29);
    g.add(lock);

    for (let i = 0; i < 10; i++) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.028, 14), gold);
      coin.position.set(
        ((i % 3) - 1) * 0.22 + (i % 2) * 0.04,
        0.43 + (i % 2) * 0.045,
        (Math.floor(i / 3) - 1) * 0.12,
      );
      coin.rotation.x = (i % 3) * 0.25;
      g.add(coin);
    }
    const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glassMat(0xb81828, 0.85, 0.06));
    ruby.position.set(0.12, 0.49, 0.08);
    g.add(ruby);
    return g;
  },

  /** 13. Anker – heavy forged iron ship anchor */
  anchor: () => {
    const g = new THREE.Group();
    const iron = metalMat(0x2d3540, 0.38);

    const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.86, 14), iron);
    shank.position.y = 0.5;
    g.add(shank);

    const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.54, 12), iron);
    stock.rotation.z = Math.PI / 2;
    stock.position.y = 0.78;
    g.add(stock);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 10, 20), iron);
    ring.position.y = 0.98;
    g.add(ring);

    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 12, 22, Math.PI), iron);
    curve.rotation.z = Math.PI;
    curve.position.y = 0.38;
    g.add(curve);

    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 8), iron);
      tip.position.set(s * 0.32, 0.42, 0);
      tip.rotation.z = -s * 0.25;
      g.add(tip);
    }
    return g;
  },

  /** 14. Rote Krabbe – realistic chitinous red coastal crab */
  crab: () => {
    const g = new THREE.Group();
    const chitin = clearcoatMat(0xb03024, 0.26, 0.08);

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), chitin);
    shell.scale.set(1.25, 0.54, 0.95);
    shell.position.y = 0.22;
    g.add(shell);

    for (const s of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.15, 8), chitin);
      stalk.position.set(s * 0.13, 0.38, 0.18);
      g.add(stalk);
      const eye = createCuteEye(0.042);
      eye.position.set(s * 0.13, 0.46, 0.2);
      g.add(eye);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 6, 10), chitin);
      arm.position.set(s * 0.38, 0.32, 0.24);
      arm.rotation.z = -s * 0.55;
      g.add(arm);

      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), chitin);
      claw.scale.set(1.2, 0.78, 0.9);
      claw.position.set(s * 0.44, 0.45, 0.32);
      g.add(claw);

      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.28, 8), chitin);
        leg.position.set(s * 0.44, 0.14, -0.14 + i * 0.14);
        leg.rotation.z = s * 0.85;
        g.add(leg);
      }
    }
    return g;
  },

  /** 15. Flaschenpost – blown refractive sea-glass bottle with rolled lip, cork & miniature ship/scroll */
  shipbottle: () => {
    const g = new THREE.Group();
    const glass = glassMat(0x4ea89c, 0.44, 0.04);
    const corkMat = pbrSurfaceMat('bark', { tint: 0xb68a5c, normalScale: 1.2 });
    const woodMat = pbrSurfaceMat('wood', { tint: 0x6b3f20 });
    const sailMat = pbrSurfaceMat('fabric', { tint: 0xf4ecd8 });
    const ropeMat = pbrSurfaceMat('bark', { tint: 0xc8a46e, roughness: 0.9 });

    // Smooth blown glass profile with indented punt, sloped shoulders, and rolled lip
    const bottlePts = [
      new THREE.Vector2(0.0, 0.02),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.245, 0.05),
      new THREE.Vector2(0.235, 0.46),
      new THREE.Vector2(0.2, 0.56),
      new THREE.Vector2(0.105, 0.66),
      new THREE.Vector2(0.092, 0.8),
      new THREE.Vector2(0.118, 0.835),
      new THREE.Vector2(0.095, 0.86),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 28), glass));

    // Hemp twine wrapped around the bottle neck
    for (let i = 0; i < 2; i++) {
      const twine = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.015, 8, 18), ropeMat);
      twine.rotation.x = Math.PI / 2;
      twine.position.y = 0.72 + i * 0.032;
      g.add(twine);
    }

    // Tapered natural cork stopper
    const corkPts = [
      new THREE.Vector2(0.0, 0.8),
      new THREE.Vector2(0.075, 0.8),
      new THREE.Vector2(0.096, 0.93),
      new THREE.Vector2(0.088, 0.955),
      new THREE.Vector2(0.0, 0.96),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(corkPts, 16), corkMat));

    // Rolled parchment message + miniature wooden brigantine inside
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.42, 16), sailMat);
    scroll.position.set(-0.06, 0.28, 0);
    scroll.rotation.z = 0.24;
    g.add(scroll);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.012, 8, 14), clearcoatMat(0xb91c1c, 0.22));
    ribbon.position.set(-0.06, 0.28, 0);
    ribbon.rotation.set(Math.PI / 2, 0.24, 0);
    g.add(ribbon);

    // Tiny wooden ship hull & mast beside the message
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 8, 12), woodMat);
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(1, 0.65, 0.72);
    hull.position.set(0.06, 0.13, 0.04);
    g.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.26, 8), woodMat);
    mast.position.set(0.06, 0.27, 0.04);
    g.add(mast);
    const sail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.15, 10, 1, true, -0.7, 1.4), sailMat);
    sail.position.set(0.04, 0.29, 0.04);
    g.add(sail);
    return g;
  },

  /** 16. Kompass – antique nautical brass compass with glass cover */
  compass: () => {
    const g = new THREE.Group();
    const brass = metalMat(0xc89a34, 0.22);

    const caseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.16, 26), brass);
    caseMesh.position.y = 0.08;
    g.add(caseMesh);

    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.04, 24),
      pbrSurfaceMat('plaster', { tint: 0xf4ecd8 }),
    );
    dial.position.y = 0.16;
    g.add(dial);

    const needleRed = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), clearcoatMat(0xa82020, 0.2, 0.3));
    needleRed.rotation.x = Math.PI / 2;
    needleRed.position.set(0, 0.205, 0.1);
    g.add(needleRed);

    const needleBlue = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), metalMat(0x28303a, 0.22));
    needleBlue.rotation.x = -Math.PI / 2;
    needleBlue.position.set(0, 0.205, -0.1);
    g.add(needleBlue);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 24), glassMat(0xffffff, 0.3, 0.04));
    lens.position.y = 0.22;
    g.add(lens);

    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 10, 18), brass);
    loop.position.set(0, 0.12, -0.42);
    g.add(loop);
    return g;
  },

  /** 17. Fernrohr – 4-stage telescoping brass & leather nautical spyglass on hardwood tripod */
  spyglass: () => {
    const g = new THREE.Group();
    const brass = metalMat(0xd4a438, 0.18);
    const darkBrass = metalMat(0x9a7220, 0.28);
    const leather = pbrSurfaceMat('bark', { tint: 0x6b4428, normalScale: 1.0, roughness: 0.72 });
    const wood = pbrSurfaceMat('wood', { tint: 0x5c3c24 });

    const tube = new THREE.Group();
    // Main leather-wrapped outer barrel
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.112, 0.36, 24), leather);
    seg1.rotation.z = Math.PI / 2;
    seg1.position.x = 0.2;
    tube.add(seg1);

    // Objective brass hood & stepped draw tubes
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.132, 0.09, 24), brass);
    hood.rotation.z = Math.PI / 2;
    hood.position.x = 0.41;
    tube.add(hood);

    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.088, 0.22, 22), brass);
    seg2.rotation.z = Math.PI / 2;
    seg2.position.x = -0.07;
    tube.add(seg2);

    const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.068, 0.18, 20), brass);
    seg3.rotation.z = Math.PI / 2;
    seg3.position.x = -0.25;
    tube.add(seg3);

    // Flared brass eyepiece cup
    const eyeCup = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.02, 10, 20), darkBrass);
    eyeCup.rotation.y = Math.PI / 2;
    eyeCup.position.x = -0.35;
    tube.add(eyeCup);

    // Knurled brass transition rings
    for (const [rx, rr] of [
      [0.37, 0.136],
      [0.03, 0.116],
      [-0.17, 0.092],
    ] as [number, number][]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.016, 10, 22), darkBrass);
      collar.rotation.y = Math.PI / 2;
      collar.position.x = rx;
      tube.add(collar);
    }

    // Domed refractive blue-tinted objective glass lens
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.42),
      glassMat(0x52a8d8, 0.65, 0.04),
    );
    lens.rotation.z = -Math.PI / 2;
    lens.position.x = 0.39;
    tube.add(lens);

    tube.position.y = 0.34;
    tube.rotation.z = 0.24;
    g.add(tube);

    // Brass U-yoke pivot + sculpted 3-leg hardwood tripod stand
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 10, 18, Math.PI), brass);
    yoke.rotation.z = Math.PI;
    yoke.position.set(0.08, 0.32, 0);
    g.add(yoke);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 14), darkBrass);
    hub.position.set(0.08, 0.19, 0);
    g.add(hub);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.26, 10), wood);
      leg.position.set(0.08 + Math.cos(a) * 0.085, 0.1, Math.sin(a) * 0.085);
      leg.rotation.z = -Math.cos(a) * 0.48;
      leg.rotation.x = Math.sin(a) * 0.48;
      g.add(leg);
    }
    return g;
  },

  /** 18. Piratenhut – weathered dark felt captain's tricorn with gold braid */
  piratehat: () => {
    const g = new THREE.Group();
    const felt = plushMat(0x22262e, 0x555c68, 0.9);
    const gold = metalMat(0xd4a438, 0.26);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.08, 22), felt);
    brim.scale.set(1.25, 1, 0.78);
    brim.position.y = 0.06;
    g.add(brim);

    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), felt);
    crown.position.y = 0.08;
    g.add(crown);

    const frontFlap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.09), felt);
    frontFlap.position.set(0, 0.26, 0.24);
    frontFlap.rotation.x = -0.18;
    g.add(frontFlap);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.045, 0.11), gold);
    trim.position.set(0, 0.42, 0.21);
    g.add(trim);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), matteMat(0xeae6dc));
    skull.position.set(0, 0.26, 0.3);
    g.add(skull);
    return g;
  },

  /** 19. Muschel – mother-of-pearl scallop seashell with lustrous pearl */
  shell: () => {
    const g = new THREE.Group();
    const nacre = clearcoatMat(0xdba8b8, 0.24, 0.12);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.2, 0.09, 20), nacre);
    lower.position.y = 0.08;
    g.add(lower);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.2, 0.09, 20), nacre);
    upper.position.set(0, 0.32, -0.2);
    upper.rotation.x = 0.95;
    g.add(upper);

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), clearcoatMat(0xf8f3e6, 0.08, 0.15));
    pearl.position.set(0, 0.21, 0.02);
    g.add(pearl);
    return g;
  },

  /** 20. Seestern – textured organic coral sea star */
  starfish: () => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(
      createStarGeometry(5, 0.46, 0.19, 0.1),
      pbrSurfaceMat('sand', { tint: 0xd96b58, normalScale: 1.4, roughness: 0.78 }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.1;
    g.add(mesh);

    const dotMat = matteMat(0xe8cba0);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), dotMat);
      dot.position.set(Math.cos(a) * 0.22, 0.16, Math.sin(a) * 0.22);
      g.add(dot);
    }
    return g;
  },

  /** 21. Goldmünze – minted antique gold doubloon */
  goldcoin: () => {
    const g = new THREE.Group();
    const gold = metalMat(0xe0b234, 0.2);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.09, 28), gold);
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 0.4;
    g.add(disc);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.042, 12, 28), metalMat(0xc49228, 0.22));
    rim.position.y = 0.4;
    g.add(rim);

    const emblem = new THREE.Mesh(createStarGeometry(5, 0.2, 0.09, 0.12), metalMat(0xf0cc58, 0.18));
    emblem.position.y = 0.4;
    g.add(emblem);
    return g;
  },
};
