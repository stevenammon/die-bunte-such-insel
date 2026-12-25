import * as THREE from 'three';
import {
  glossMat,
  glowMat,
  matteMat,
  metalMat,
  toyMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import { createCuteEye, createStarGeometry } from './parts';

export const FOREST_OBJECT_BUILDERS: ObjectBuilderMap = {
  /** 22. Eule – wise woodland owl with ear tufts, big golden eyes & scalloped belly */
  owl: () => {
    const g = new THREE.Group();
    const brown = matteMat(0x92400e);
    const cream = matteMat(0xfef3c7);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), brown);
    body.scale.set(1.0, 1.25, 0.92);
    body.position.y = 0.42;
    g.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), cream);
    belly.scale.set(0.95, 1.15, 0.45);
    belly.position.set(0, 0.36, 0.22);
    g.add(belly);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), glossMat(0xf59e0b));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.56, 0.32);
    g.add(beak);

    for (const s of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 8), brown);
      tuft.position.set(s * 0.18, 0.84, 0.02);
      tuft.rotation.z = -s * 0.28;
      g.add(tuft);

      const eyeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14), cream);
      eyeRing.rotation.x = Math.PI / 2;
      eyeRing.position.set(s * 0.12, 0.64, 0.25);
      g.add(eyeRing);

      const eye = createCuteEye(0.068);
      eye.position.set(s * 0.12, 0.64, 0.28);
      g.add(eye);

      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), matteMat(0x78350f));
      wing.scale.set(0.35, 1.1, 0.85);
      wing.position.set(s * 0.32, 0.4, 0);
      g.add(wing);
    }
    return g;
  },

  /** 23. Fuchs – cute orange forest fox with white-tipped bushy tail & pointed ears */
  fox: () => {
    const g = new THREE.Group();
    const orange = toyMat(0xf97316, { roughness: 0.65 });
    const white = matteMat(0xf8fafc);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 8, 12), orange);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.34, 0);
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), orange);
    head.position.set(0, 0.54, 0.32);
    g.add(head);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 10), white);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.49, 0.56);
    g.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), glossMat(0x0f172a));
    nose.position.set(0, 0.5, 0.68);
    g.add(nose);

    // Bushy tail with white tip
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 6, 10), orange);
    tail.rotation.x = -0.8;
    tail.position.set(0, 0.4, -0.44);
    g.add(tail);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), white);
    tailTip.position.set(0, 0.54, -0.58);
    g.add(tailTip);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), orange);
      ear.position.set(s * 0.14, 0.78, 0.3);
      g.add(ear);

      const eye = createCuteEye(0.05);
      eye.position.set(s * 0.11, 0.59, 0.48);
      g.add(eye);

      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.26, 8), matteMat(0x1e293b));
        leg.position.set(s * 0.14, 0.13, lz);
        g.add(leg);
      }
    }
    return g;
  },

  /** 24. Frosch – happy bright-green frog perched on a lily pad */
  frog: () => {
    const g = new THREE.Group();
    const green = glossMat(0x22c55e);
    const belly = toyMat(0xbef264);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 18), matteMat(0x15803d));
    pad.position.y = 0.03;
    g.add(pad);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), green);
    body.scale.set(1.15, 0.82, 1.05);
    body.position.y = 0.26;
    g.add(body);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), belly);
    chin.position.set(0, 0.22, 0.15);
    g.add(chin);

    for (const s of [-1, 1]) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), green);
      bump.position.set(s * 0.15, 0.46, 0.12);
      g.add(bump);

      const eye = createCuteEye(0.075);
      eye.position.set(s * 0.15, 0.48, 0.19);
      g.add(eye);

      const leg = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), green);
      leg.scale.set(0.75, 0.7, 1.3);
      leg.position.set(s * 0.28, 0.16, -0.06);
      g.add(leg);
    }
    return g;
  },

  /** 25. Einhorn – sparkling white baby unicorn with golden horn & pastel mane */
  unicorn: () => {
    const g = new THREE.Group();
    const white = glossMat(0xffffff);
    const pink = glossMat(0xf472b6);
    const gold = metalMat(0xfacc15, 0.2);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.38, 8, 14), white);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.44, 0);
    g.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.36, 12), white);
    neck.position.set(0, 0.68, 0.24);
    neck.rotation.x = 0.3;
    g.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), white);
    head.scale.set(0.88, 0.92, 1.35);
    head.position.set(0, 0.84, 0.34);
    g.add(head);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 10), gold);
    horn.position.set(0, 1.08, 0.44);
    horn.rotation.x = 0.45;
    g.add(horn);

    // Rainbow pastel mane tufts
    const maneCols = [0xf472b6, 0xa855f7, 0x38bdf8];
    maneCols.forEach((c, idx) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), glossMat(c));
      m.position.set(0, 0.88 - idx * 0.13, 0.18 - idx * 0.05);
      g.add(m);
    });

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 10), pink);
    tail.rotation.x = -0.6;
    tail.position.set(0, 0.42, -0.44);
    g.add(tail);

    for (const s of [-1, 1]) {
      const eye = createCuteEye(0.048);
      eye.position.set(s * 0.13, 0.88, 0.44);
      g.add(eye);
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 8), white);
        leg.position.set(s * 0.14, 0.17, lz);
        g.add(leg);
      }
    }
    return g;
  },

  /** 26. Zauberstab – fairy wand with beveled golden star tip */
  wand: () => {
    const g = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 0.78, 10),
      glossMat(0xec4899),
    );
    stick.position.y = 0.39;
    g.add(stick);

    const star = new THREE.Mesh(
      createStarGeometry(5, 0.28, 0.12, 0.1),
      glowMat(0xfacc15, 0.75),
    );
    star.position.y = 0.92;
    g.add(star);
    return g;
  },

  /** 27. Zaubertrank – glowing violet potion flask with cork */
  potion: () => {
    const g = new THREE.Group();
    const flask = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      glowMat(0xa855f7, 0.7),
    );
    flask.position.y = 0.28;
    g.add(flask);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.13, 0.26, 12),
      toyMat(0xe0f2fe, { roughness: 0.15, transparent: true, opacity: 0.72 }),
    );
    neck.position.y = 0.62;
    g.add(neck);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 14), glossMat(0xe0f2fe));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.74;
    g.add(rim);

    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.12, 10), matteMat(0xb45309));
    cork.position.y = 0.8;
    g.add(cork);
    return g;
  },

  /** 28. Laterne – warm glowing forest lantern with metal frame */
  lantern: () => {
    const g = new THREE.Group();
    const metal = metalMat(0x334155, 0.35);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.12, 8), metal);
    base.position.y = 0.06;
    g.add(base);

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.46, 8),
      glowMat(0xfde047, 1.15),
    );
    glass.position.y = 0.35;
    g.add(glass);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 8), metal);
    roof.position.y = 0.7;
    g.add(roof);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 14), metal);
    handle.position.y = 0.88;
    g.add(handle);
    return g;
  },

  /** 29. Schmetterling – bright sky-blue & pink butterfly */
  butterfly: () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 8), matteMat(0x1e293b));
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.28;
    g.add(body);

    const upperMat = glossMat(0x38bdf8);
    const lowerMat = glossMat(0xf472b6);
    for (const s of [-1, 1]) {
      const upper = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), upperMat);
      upper.scale.set(1.2, 0.14, 1.0);
      upper.position.set(s * 0.28, 0.35, 0.1);
      upper.rotation.z = s * 0.32;
      g.add(upper);

      const lower = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), lowerMat);
      lower.scale.set(1.1, 0.14, 0.9);
      lower.position.set(s * 0.22, 0.28, -0.15);
      lower.rotation.z = s * 0.25;
      g.add(lower);
    }
    return g;
  },

  /** 30. Gold-Eichel – shiny golden acorn with textured brown cap */
  acorn: () => {
    const g = new THREE.Group();
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), metalMat(0xf59e0b, 0.26));
    nut.scale.set(0.95, 1.25, 0.95);
    nut.position.y = 0.34;
    g.add(nut);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      matteMat(0x78350f),
    );
    cap.position.y = 0.45;
    g.add(cap);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 8), matteMat(0x451a03));
    stem.position.y = 0.82;
    stem.rotation.z = 0.2;
    g.add(stem);
    return g;
  },

  /** 31. Schnecke – friendly garden snail with pink spiral shell */
  snail: () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.46, 6, 10), toyMat(0xfde047));
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.12, 0.06);
    g.add(body);

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 18), glossMat(0xec4899));
    shell.rotation.z = Math.PI / 2;
    shell.position.set(0, 0.34, -0.06);
    g.add(shell);

    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 16), glossMat(0xfef08a));
    swirl.rotation.y = Math.PI / 2;
    swirl.position.set(0.12, 0.34, -0.06);
    g.add(swirl);

    for (const s of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), toyMat(0xfde047));
      stalk.position.set(s * 0.07, 0.28, 0.32);
      g.add(stalk);
      const eye = createCuteEye(0.04);
      eye.position.set(s * 0.07, 0.38, 0.34);
      g.add(eye);
    }
    return g;
  },

  /** 32. Zauberbuch – thick purple spellbook with cream pages & gold star */
  spellbook: () => {
    const g = new THREE.Group();
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.8), toyMat(0x7c3aed));
    cover.position.y = 0.1;
    g.add(cover);

    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.72), matteMat(0xfef9c3));
    pages.position.set(0.04, 0.1, 0);
    g.add(pages);

    const emblem = new THREE.Mesh(
      createStarGeometry(5, 0.18, 0.08, 0.04),
      metalMat(0xfacc15, 0.2),
    );
    emblem.rotation.x = -Math.PI / 2;
    emblem.position.set(0, 0.21, 0);
    g.add(emblem);
    return g;
  },
};
