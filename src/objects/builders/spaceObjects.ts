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

  /** 40. Kristall – faceted glowing pink/cyan space gem */
  crystal: () => {
    const g = new THREE.Group();
    const main = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat(0xec4899, 0.9));
    main.scale.set(0.75, 1.45, 0.75);
    main.position.y = 0.46;
    g.add(main);

    const side = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glowMat(0x38bdf8, 0.85));
    side.scale.set(0.7, 1.35, 0.7);
    side.position.set(0.22, 0.28, 0.08);
    side.rotation.z = -0.35;
    g.add(side);
    return g;
  },

  /** 41. Laser – colorful retro toy raygun */
  laser: () => {
    const g = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.68, 12), glossMat(0xef4444));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.1, 0.34, 0);
    g.add(barrel);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.12), glossMat(0xfacc15));
    handle.position.set(-0.18, 0.17, 0);
    handle.rotation.z = -0.22;
    g.add(handle);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), glowMat(0x38bdf8, 1.1));
    tip.position.set(0.46, 0.34, 0);
    g.add(tip);
    return g;
  },

  /** 42. Mond-Flagge – planted space mission flag with star */
  flag: () => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.05, 8), metalMat(0xe2e8f0));
    pole.position.y = 0.525;
    g.add(pole);

    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.04), glossMat(0xef4444));
    banner.position.set(0.29, 0.84, 0);
    g.add(banner);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.05), glossMat(0xfacc15));
    stripe.position.set(0.29, 0.84, 0);
    g.add(stripe);
    return g;
  },
};
