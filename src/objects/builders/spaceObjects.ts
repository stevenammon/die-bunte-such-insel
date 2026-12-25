import * as THREE from 'three';
import {
  glossMat,
  glowMat,
  matteMat,
  metalMat,
  toyMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import { createCuteEye, createWheel } from './parts';

export const SPACE_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** 33. Astronaut – chunky white spacesuit with golden visor & backpack */
  astronaut: () => {
    const g = new THREE.Group();
    const suit = glossMat(0xf8fafc);
    const accent = glossMat(0xef4444);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.28, 8, 14), suit);
    torso.position.y = 0.48;
    g.add(torso);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), matteMat(0xcbd5e1));
    pack.position.set(0, 0.52, -0.22);
    g.add(pack);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), suit);
    helmet.position.y = 0.92;
    g.add(helmet);

    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      metalMat(0xf59e0b, 0.12),
    );
    visor.scale.set(1.05, 0.85, 0.72);
    visor.position.set(0, 0.92, 0.13);
    g.add(visor);

    const chestBadge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.05), accent);
    chestBadge.position.set(0, 0.54, 0.21);
    g.add(chestBadge);

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 10), suit);
      leg.position.set(s * 0.12, 0.16, 0);
      g.add(leg);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 6, 10), suit);
      arm.position.set(s * 0.3, 0.52, 0.04);
      arm.rotation.z = s * 0.45;
      g.add(arm);
    }
    return g;
  },

  /** 34. Kleiner Alien – friendly lime-green 3-eyed alien with bobbing antennae */
  alien: () => {
    const g = new THREE.Group();
    const lime = glossMat(0x84cc16);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.3, 8, 14), lime);
    body.position.y = 0.42;
    g.add(body);

    // 3 cute cartoon eyes
    for (const [ex, ey] of [
      [-0.12, 0.64],
      [0, 0.71],
      [0.12, 0.64],
    ] as [number, number][]) {
      const eye = createCuteEye(0.058);
      eye.position.set(ex, ey, 0.22);
      g.add(eye);
    }

    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), lime);
      ant.position.set(s * 0.14, 0.86, 0);
      ant.rotation.z = -s * 0.3;
      g.add(ant);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(0xfacc15, 0.9));
      ball.position.set(s * 0.2, 0.98, 0);
      g.add(ball);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lime);
      foot.position.set(s * 0.14, 0.09, 0.08);
      g.add(foot);
    }
    return g;
  },

  /** 35. Mini-UFO – chrome saucer with glowing rim lights & clear dome */
  ufo: () => {
    const g = new THREE.Group();
    const saucer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.42, 0.16, 24),
      metalMat(0xcbd5e1, 0.2),
    );
    saucer.position.y = 0.22;
    g.add(saucer);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      toyMat(0x38bdf8, { roughness: 0.12, transparent: true, opacity: 0.78 }),
    );
    dome.position.y = 0.3;
    g.add(dome);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        glowMat(i % 2 === 0 ? 0xfacc15 : 0x4ade80, 1.1),
      );
      bulb.position.set(Math.cos(a) * 0.46, 0.24, Math.sin(a) * 0.46);
      g.add(bulb);
    }
    return g;
  },

  /** 36. Roboter – cheerful retro toy robot with glowing face screen & antenna */
  robot: () => {
    const g = new THREE.Group();
    const metal = metalMat(0x38bdf8, 0.28);
    const silver = metalMat(0xe2e8f0, 0.25);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.32), metal);
    torso.position.y = 0.48;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.32), silver);
    head.position.y = 0.92;
    g.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.05), glowMat(0x22c55e, 1.0));
    visor.position.set(0, 0.93, 0.16);
    g.add(visor);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), silver);
    ant.position.y = 1.18;
    g.add(ant);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(0xef4444, 1.2));
    bulb.position.y = 1.3;
    g.add(bulb);

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.16), silver);
      leg.position.set(s * 0.13, 0.13, 0);
      g.add(leg);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 8), silver);
      arm.position.set(s * 0.32, 0.52, 0);
      g.add(arm);
    }
    return g;
  },

  /** 37. Mini-Saturn – glowing golden-orange ringed planet */
  saturn: () => {
    const g = new THREE.Group();
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), glossMat(0xf59e0b));
    sphere.position.y = 0.36;
    g.add(sphere);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.055, 8, 28),
      glossMat(0xfef08a),
    );
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = 0.35;
    ring.position.y = 0.36;
    g.add(ring);
    return g;
  },

  /** 38. Meteorit – glowing fiery space rock */
  meteor: () => {
    const g = new THREE.Group();
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.36, 1),
      toyMat(0x7c2d12, { roughness: 0.8, flatShading: true }),
    );
    rock.position.y = 0.36;
    g.add(rock);

    const glow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      glowMat(0xf97316, 1.15),
    );
    glow.position.set(0.14, 0.44, 0.18);
    g.add(glow);
    return g;
  },

  /** 39. Mond-Rover – 4-wheeled lunar buggy with radar dish */
  rover: () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.96), metalMat(0xf8fafc, 0.28));
    body.position.y = 0.28;
    g.add(body);

    const solar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.42), glossMat(0x2563eb));
    solar.position.set(0, 0.43, -0.2);
    g.add(solar);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), metalMat(0x94a3b8));
    mast.position.set(0, 0.56, 0.28);
    g.add(mast);

    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.14), glowMat(0x38bdf8, 0.8));
    cam.position.set(0, 0.74, 0.28);
    g.add(cam);

    for (const [wx, wz] of [
      [-0.35, 0.3],
      [0.35, 0.3],
      [-0.35, -0.3],
      [0.35, -0.3],
    ] as [number, number][]) {
      const w = createWheel(0.15, 0.11);
      w.position.set(wx, 0.15, wz);
      g.add(w);
    }
    return g;
  },

  /** 40. Kristall – multi-shard faceted quartz cluster on mineral basalt base */
  crystal: () => {
    const g = new THREE.Group();
    const baseMat = matteMat(0x334155);
    const pinkGem = glowMat(0xec4899, 0.95);
    const cyanGem = glowMat(0x38bdf8, 0.9);
    const goldRim = metalMat(0xe2e8f0, 0.22);

    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), baseMat);
    base.scale.set(1.25, 0.46, 1.15);
    base.position.y = 0.12;
    g.add(base);

    const shards: [number, number, number, number, number, number, number, boolean][] = [
      [0, 0.46, 0, 0.16, 0.72, 0.05, 0.04, true],
      [0.2, 0.34, 0.09, 0.11, 0.52, -0.34, 0.14, false],
      [-0.19, 0.32, 0.06, 0.105, 0.48, 0.32, 0.12, false],
      [0.05, 0.3, -0.18, 0.1, 0.44, -0.12, -0.36, true],
      [-0.12, 0.26, -0.14, 0.085, 0.38, 0.28, -0.26, false],
    ];
    for (const [x, y, z, r, h, rz, rx, isPink] of shards) {
      const shard = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.85, r, h * 0.72, 6),
        isPink ? pinkGem : cyanGem,
      );
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.85, h * 0.34, 6),
        isPink ? pinkGem : cyanGem,
      );
      tip.position.y = h * 0.52;
      shard.add(shaft, tip);
      shard.position.set(x, y, z);
      shard.rotation.set(rx, x * 2.5, rz);
      g.add(shard);
    }

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 10, 24), goldRim);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    g.add(ring);
    return g;
  },

  /** 41. Laser – sculpted retro sci-fi blaster with cooling fins & glowing plasma core */
  laser: () => {
    const g = new THREE.Group();
    const red = glossMat(0xef4444);
    const chrome = metalMat(0xe2e8f0, 0.18);
    const gold = glossMat(0xfacc15);
    const plasma = glowMat(0x38bdf8, 1.2);

    // Tapered lathe-turned raygun barrel
    const barrelPts = [
      new THREE.Vector2(0.01, -0.3),
      new THREE.Vector2(0.11, -0.26),
      new THREE.Vector2(0.13, -0.05),
      new THREE.Vector2(0.1, 0.18),
      new THREE.Vector2(0.065, 0.38),
      new THREE.Vector2(0.095, 0.44),
      new THREE.Vector2(0.01, 0.46),
    ];
    const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 20), red);
    barrel.rotation.z = -Math.PI / 2;
    barrel.position.set(0.06, 0.36, 0);
    g.add(barrel);

    // Three chrome cooling rings along barrel
    for (const rx of [0.06, 0.18, 0.3]) {
      const fin = new THREE.Mesh(new THREE.TorusGeometry(0.115 - rx * 0.12, 0.022, 10, 20), chrome);
      fin.rotation.y = Math.PI / 2;
      fin.position.set(rx, 0.36, 0);
      g.add(fin);
    }

    // Ergonomic sculpted grip & trigger guard
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 8, 12), gold);
    grip.position.set(-0.18, 0.17, 0);
    grip.rotation.z = -0.26;
    g.add(grip);

    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16, Math.PI), chrome);
    guard.rotation.z = Math.PI;
    guard.position.set(-0.04, 0.25, 0);
    g.add(guard);

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 12), chrome);
    scope.rotation.z = Math.PI / 2;
    scope.position.set(0.02, 0.51, 0);
    g.add(scope);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), plasma);
    tip.position.set(0.52, 0.36, 0);
    g.add(tip);
    return g;
  },

  /** 42. Mond-Flagge – Apollo-style wavy space mission flag on telescopic mast */
  flag: () => {
    const g = new THREE.Group();
    const steel = metalMat(0xe2e8f0, 0.2);
    const gold = metalMat(0xfacc15, 0.22);

    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 18), steel);
    basePlate.position.y = 0.03;
    g.add(basePlate);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 1.08, 12), steel);
    pole.position.y = 0.54;
    g.add(pole);

    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 10), steel);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0.31, 1.04, 0);
    g.add(topBar);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), gold);
    finial.position.y = 1.1;
    g.add(finial);

    // Sculpted wavy corrugated flag cloth (double-sided so it reads cleanly from 360 degrees!)
    const clothGeo = new THREE.PlaneGeometry(0.58, 0.38, 14, 6);
    const pos = clothGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); // -0.29..+0.29
      const t = (x + 0.29) / 0.58;
      pos.setZ(i, Math.sin(t * Math.PI * 2.5) * 0.048 * t);
    }
    clothGeo.computeVertexNormals();
    const banner = new THREE.Mesh(
      clothGeo,
      toyMat(0xef4444, { roughness: 0.48, side: THREE.DoubleSide }),
    );
    banner.position.set(0.31, 0.84, 0);
    g.add(banner);

    const stripeGeo = new THREE.PlaneGeometry(0.58, 0.11, 14, 2);
    const sPos = stripeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sPos.count; i++) {
      const x = sPos.getX(i);
      const t = (x + 0.29) / 0.58;
      sPos.setZ(i, Math.sin(t * Math.PI * 2.5) * 0.048 * t + 0.008);
    }
    stripeGeo.computeVertexNormals();
    const stripe = new THREE.Mesh(
      stripeGeo,
      toyMat(0xfacc15, { roughness: 0.38, side: THREE.DoubleSide }),
    );
    stripe.position.set(0.31, 0.84, 0);
    g.add(stripe);

    return g;
  },
};
