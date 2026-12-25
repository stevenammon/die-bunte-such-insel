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
import { createCuteEye } from './parts';

export const ALPS_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** 43. Pinguin – anatomically contoured Emperor Penguin with velvet plumage & knitted wool scarf */
  penguin: () => {
    const g = new THREE.Group();
    const plumageDark = plushMat(0x161c26, 0x475569, 0.72);
    const plumageWhite = plushMat(0xf2f4f8, 0xffffff, 0.78);
    const beakOrange = clearcoatMat(0xd46a20, 0.26, 0.04);
    const woolRed = pbrSurfaceMat('fabric', { tint: 0xa82828, normalScale: 1.4, sheen: 0.7 });

    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), beakOrange);
      foot.scale.set(0.88, 0.32, 1.42);
      foot.position.set(s * 0.12, 0.035, 0.08);
      g.add(foot);
    }

    // Smooth LatheGeometry emperor penguin silhouette
    const pts = [
      new THREE.Vector2(0.08, 0.06),
      new THREE.Vector2(0.24, 0.18),
      new THREE.Vector2(0.27, 0.42),
      new THREE.Vector2(0.22, 0.66),
      new THREE.Vector2(0.18, 0.78),
      new THREE.Vector2(0.2, 0.88),
      new THREE.Vector2(0.14, 0.99),
      new THREE.Vector2(0.01, 1.04),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), plumageDark));

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), plumageWhite);
    belly.scale.set(0.92, 1.38, 0.62);
    belly.position.set(0, 0.42, 0.13);
    g.add(belly);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.052, 12, 24), woolRed);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.7;
    g.add(scarf);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.24, 0.04), woolRed);
    scarfTail.position.set(0.16, 0.56, 0.21);
    scarfTail.rotation.z = 0.22;
    g.add(scarfTail);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.19, 12), beakOrange);
    beak.rotation.x = Math.PI * 0.54;
    beak.position.set(0, 0.84, 0.24);
    g.add(beak);

    for (const s of [-1, 1]) {
      const flipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.3, 8, 12), plumageDark);
      flipper.scale.set(0.62, 1, 1.15);
      flipper.position.set(s * 0.27, 0.46, 0);
      flipper.rotation.z = s * 0.28;
      g.add(flipper);

      const eye = createCuteEye(0.04);
      eye.position.set(s * 0.1, 0.9, 0.17);
      g.add(eye);
    }
    return g;
  },

  /** 44. Schneemann – realistic crystalline snow snowman with wool hat & carrot */
  snowman: () => {
    const g = new THREE.Group();
    const snow = pbrSurfaceMat('snow', { tint: 0xf4f8fc, normalScale: 1.0 });
    const felt = plushMat(0x1f242c, 0x525c6b, 0.9);
    const wool = pbrSurfaceMat('fabric', { tint: 0xa82828, normalScale: 1.3, sheen: 0.7 });

    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), snow);
    b1.position.y = 0.28;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), snow);
    b2.position.y = 0.68;
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), snow);
    b3.position.y = 1.02;
    g.add(b1, b2, b3);

    const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 10), pbrSurfaceMat('sand', { tint: 0xd8621c }));
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 1.01, 0.22);
    g.add(carrot);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 18), felt);
    hatBrim.position.y = 1.18;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.24, 18), felt);
    hatTop.position.y = 1.3;
    g.add(hatBrim, hatTop);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 18), wool);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.85;
    g.add(scarf);

    for (const s of [-1, 1]) {
      const eye = createCuteEye(0.034);
      eye.position.set(s * 0.07, 1.06, 0.16);
      g.add(eye);
    }
    return g;
  },

  /** 45. Schlitten – classic bentwood & lacquered-steel alpine toboggan */
  sled: () => {
    const g = new THREE.Group();
    const wood = pbrSurfaceMat('wood', { tint: 0xa47448, normalScale: 1.4 });
    const runnerMat = metalMat(0x9e2424, 0.26);

    for (const s of [-1, 1]) {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.96), runnerMat);
      runner.position.set(s * 0.24, 0.06, 0);
      g.add(runner);
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16, Math.PI), runnerMat);
      curl.rotation.y = Math.PI / 2;
      curl.position.set(s * 0.24, 0.16, 0.48);
      g.add(curl);
      for (const pz of [-0.25, 0.22]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8), wood);
        post.position.set(s * 0.24, 0.16, pz);
        g.add(post);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.82), wood);
    deck.position.set(0, 0.26, -0.04);
    g.add(deck);
    return g;
  },

  /** 46. Eisbär – soft plush polar bear cub */
  polarbear: () => {
    const g = new THREE.Group();
    const fur = plushMat(0xeceff4, 0xffffff, 0.92);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.4, 10, 18), fur);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.4, 0);
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), fur);
    head.position.set(0, 0.56, 0.34);
    g.add(head);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), clearcoatMat(0x161a20, 0.18, 0.05));
    nose.position.set(0, 0.54, 0.56);
    g.add(nose);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), fur);
      ear.position.set(s * 0.16, 0.74, 0.3);
      g.add(ear);
      const eye = createCuteEye(0.038);
      eye.position.set(s * 0.1, 0.61, 0.51);
      g.add(eye);
      for (const lz of [-0.2, 0.2]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.28, 12), fur);
        leg.position.set(s * 0.15, 0.14, lz);
        g.add(leg);
      }
    }
    return g;
  },

  /** 47. Handschuh – chunky knitted wool winter mitten */
  mitten: () => {
    const g = new THREE.Group();
    const wool = pbrSurfaceMat('fabric', { tint: 0xa82828, normalScale: 1.5, sheen: 0.75 });
    const cuff = plushMat(0xf2f0ea, 0xffffff, 0.94);

    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.26, 10, 16), wool);
    palm.scale.set(1.0, 1.0, 0.58);
    palm.position.y = 0.42;
    g.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.14, 8, 12), wool);
    thumb.position.set(0.22, 0.38, 0);
    thumb.rotation.z = -0.7;
    g.add(thumb);

    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.15, 16), cuff);
    trim.scale.set(1.0, 1.0, 0.65);
    trim.position.y = 0.1;
    g.add(trim);
    return g;
  },

  /** 48. Kakao – glazed ceramic mug with rich hot chocolate & marshmallows */
  mug: () => {
    const g = new THREE.Group();
    const ceramic = clearcoatMat(0x1e5c8a, 0.14, 0.08);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.48, 22), ceramic);
    cup.position.y = 0.24;
    g.add(cup);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 10, 18), ceramic);
    handle.position.set(0.24, 0.26, 0);
    g.add(handle);

    const cocoa = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 20), clearcoatMat(0x4a2812, 0.18, 0.04));
    cocoa.position.y = 0.46;
    g.add(cocoa);

    for (const [mx, mz] of [
      [-0.07, 0.04],
      [0.08, -0.05],
      [0.02, 0.08],
    ] as [number, number][]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12), plushMat(0xfaf6f0, 0xffffff, 0.86));
      m.position.set(mx, 0.5, mz);
      g.add(m);
    }
    return g;
  },

  /** 49. Blaue Ski – carved alpine skis with upturned tips, step-in bindings & crossed poles */
  skis: () => {
    const g = new THREE.Group();
    const blue = clearcoatMat(0x1e4c8a, 0.16, 0.35);
    const stripe = metalMat(0xdca832, 0.22);
    const steel = metalMat(0x28313e, 0.3);
    const gripMat = pbrSurfaceMat('bark', { tint: 0x1e293b, roughness: 0.78 });

    // Side-profile curved ski shape extruded across width for an authentic upturned tip
    const skiShape = new THREE.Shape();
    skiShape.moveTo(-0.014, 0.0);
    skiShape.lineTo(0.014, 0.0);
    skiShape.lineTo(0.016, 0.76);
    skiShape.quadraticCurveTo(0.022, 0.9, 0.085, 0.98);
    skiShape.quadraticCurveTo(0.078, 1.0, 0.056, 0.99);
    skiShape.quadraticCurveTo(0.0, 0.91, -0.014, 0.76);
    skiShape.closePath();

    const skiGeo = new THREE.ExtrudeGeometry(skiShape, {
      depth: 0.105,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 10,
    });
    skiGeo.translate(0, 0, -0.0525);
    skiGeo.rotateY(Math.PI / 2);

    for (const s of [-1, 1]) {
      const ski = new THREE.Group();
      const board = new THREE.Mesh(skiGeo, blue);
      ski.add(board);

      // Gold racing chevron & metallic edge stripes
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.16, 0.044), stripe);
      band.position.set(0, 0.66, 0.004);
      ski.add(band);

      // Step-in ski binding (toe piece, heel piece, base plate)
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.26, 0.03), steel);
      plate.position.set(0, 0.44, 0.024);
      ski.add(plate);
      const toeBind = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.06, 12), steel);
      toeBind.rotation.x = Math.PI / 2;
      toeBind.position.set(0, 0.54, 0.045);
      ski.add(toeBind);
      const heelBind = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.08, 0.055), stripe);
      heelBind.position.set(0, 0.34, 0.044);
      ski.add(heelBind);

      ski.position.x = s * 0.11;
      ski.rotation.z = s * 0.14;
      g.add(ski);

      // Crossed ski pole with grip & round snow basket
      const pole = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.009, 0.88, 10), steel);
      shaft.position.y = 0.44;
      pole.add(shaft);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.14, 12), gripMat);
      handle.position.y = 0.86;
      pole.add(handle);
      const basket = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 8, 14), stripe);
      basket.rotation.x = Math.PI / 2;
      basket.position.y = 0.1;
      pole.add(basket);
      pole.position.set(s * 0.19, 0, -0.04);
      pole.rotation.z = -s * 0.24;
      g.add(pole);
    }
    return g;
  },

  /** 50. Rentier – realistic velvety reindeer with bark-textured antlers */
  reindeer: () => {
    const g = new THREE.Group();
    const fur = plushMat(0x7c5030, 0xc49c74, 0.9);
    const antlerMat = pbrSurfaceMat('bark', { tint: 0x6b523c, normalScale: 1.2 });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.38, 10, 14), fur);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.44, 0);
    g.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.34, 12), fur);
    neck.position.set(0, 0.66, 0.24);
    neck.rotation.x = 0.25;
    g.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), fur);
    head.scale.set(0.88, 0.9, 1.3);
    head.position.set(0, 0.82, 0.34);
    g.add(head);

    const redNose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), glowMat(0xdc2626, 0.9));
    redNose.position.set(0, 0.8, 0.56);
    g.add(redNose);

    for (const s of [-1, 1]) {
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 8), antlerMat);
      antler.position.set(s * 0.12, 1.06, 0.28);
      antler.rotation.z = -s * 0.35;
      g.add(antler);

      const eye = createCuteEye(0.038);
      eye.position.set(s * 0.12, 0.86, 0.44);
      g.add(eye);

      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.34, 10), fur);
        leg.position.set(s * 0.13, 0.17, lz);
        g.add(leg);
      }
    }
    return g;
  },

  /** 51. Eiskristall – multi-faceted dendritic 6-pointed ice crystal star */
  snowflake: () => {
    const g = new THREE.Group();
    const ice = glassMat(0x9ee0ff, 0.78, 0.04);
    const frostGlow = glowMat(0xe0f2fe, 0.7);
    const cy = 0.44;

    // Beveled hexagonal crystal centerplate
    const hexShape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * 0.14;
      const y = Math.sin(a) * 0.14;
      if (i === 0) hexShape.moveTo(x, y);
      else hexShape.lineTo(x, y);
    }
    hexShape.closePath();
    const hexGeo = new THREE.ExtrudeGeometry(hexShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    });
    hexGeo.translate(0, 0, -0.022);
    const hexMesh = new THREE.Mesh(hexGeo, ice);
    hexMesh.position.y = cy;
    g.add(hexMesh);

    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), frostGlow);
    core.scale.set(1, 1, 0.55);
    core.position.y = cy;
    g.add(core);

    // 6 radial crystal arms with dendritic side chevrons and diamond crystal tips
    const armGeo = new THREE.CylinderGeometry(0.02, 0.028, 0.36, 8);
    const branchGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.14, 6);
    const tipGeo = new THREE.OctahedronGeometry(0.052, 0);

    for (let i = 0; i < 6; i++) {
      const armGrp = new THREE.Group();
      armGrp.position.y = cy;
      armGrp.rotation.z = (i * Math.PI) / 3;

      const arm = new THREE.Mesh(armGeo, ice);
      arm.position.y = 0.21;
      armGrp.add(arm);

      for (const s of [-1, 1]) {
        const b1 = new THREE.Mesh(branchGeo, ice);
        b1.position.set(s * 0.055, 0.22, 0);
        b1.rotation.z = -s * 0.85;
        armGrp.add(b1);

        const b2 = new THREE.Mesh(branchGeo, ice);
        b2.scale.setScalar(0.75);
        b2.position.set(s * 0.042, 0.32, 0);
        b2.rotation.z = -s * 0.85;
        armGrp.add(b2);
      }

      const tip = new THREE.Mesh(tipGeo, frostGlow);
      tip.scale.set(0.85, 1.35, 0.6);
      tip.position.y = 0.41;
      armGrp.add(tip);

      g.add(armGrp);
    }
    return g;
  },

  /** 52. Geschenk – linen-wrapped holiday gift with satin gold ribbon */
  gift: () => {
    const g = new THREE.Group();
    const wrap = pbrSurfaceMat('fabric', { tint: 0xb03052, normalScale: 0.9 });
    const ribbonMat = metalMat(0xdca832, 0.24);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 0.62), wrap);
    box.position.y = 0.27;
    g.add(box);

    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.56, 0.12), ribbonMat);
    r1.position.y = 0.27;
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.65), ribbonMat);
    r2.position.y = 0.27;
    g.add(r1, r2);

    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 10, 16), ribbonMat);
      loop.position.set(s * 0.11, 0.62, 0);
      loop.rotation.z = -s * 0.35;
      g.add(loop);
    }
    return g;
  },

  /** 53. Glocke – cast bronze alpine cowbell with leather strap */
  bell: () => {
    const g = new THREE.Group();
    const bronze = metalMat(0xd4a438, 0.24);

    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.52, 20), bronze);
    dome.position.y = 0.32;
    g.add(dome);

    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), metalMat(0x524030, 0.38));
    clapper.position.y = 0.1;
    g.add(clapper);

    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.04, 10, 18),
      pbrSurfaceMat('bark', { tint: 0x7c2824 }),
    );
    strap.position.y = 0.66;
    g.add(strap);
    return g;
  },
};
