import * as THREE from 'three';
import {
  clearcoatMat,
  glossMat,
  glowMat,
  matteMat,
  metalMat,
  plushMat,
  toyMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import {
  createCuteEye,
  createOrganicLoftGeometry,
  createSpiralHornGeometry,
  createStarGeometry,
} from './parts';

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

  /** 25. Einhorn – anatomically sculpted pearlescent-white unicorn with helically fluted gold horn, flowing silk mane/tail & prancing articulated legs */
  unicorn: () => {
    const g = new THREE.Group();
    const coat = plushMat(0xf8f6f2, 0xffffff, 0.82);
    const muzzleMat = plushMat(0xf2dde0, 0xfff5f7, 0.78);
    const innerEarMat = plushMat(0xf4b8cc, 0xffe4ec, 0.75);
    const nostrilMat = clearcoatMat(0x47353d, 0.35, 0.05);
    const gold = metalMat(0xf5c838, 0.14);
    const hoofMat = metalMat(0xdca82e, 0.2);
    const maneRose = plushMat(0xec78b8, 0xffd4eb, 0.62);
    const maneLilac = plushMat(0xa78bfa, 0xe9ddff, 0.62);
    const maneAqua = plushMat(0x5eead4, 0xd9fff8, 0.62);

    // 1. Sculpted muscular equine torso (rounded hindquarters, sleek waist, proud barrel chest)
    const torsoGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.56, -0.35], rx: 0.125, ry: 0.135 },
        { pos: [0, 0.57, -0.22], rx: 0.19, ry: 0.195 },
        { pos: [0, 0.54, -0.03], rx: 0.165, ry: 0.175 },
        { pos: [0, 0.55, 0.13], rx: 0.19, ry: 0.205 },
        { pos: [0, 0.58, 0.26], rx: 0.15, ry: 0.165 },
      ],
      22,
      26,
    );
    g.add(new THREE.Mesh(torsoGeo, coat));

    // 2. Gracefully arched muscular equine neck (separate smooth loft — zero twist or pinch)
    const neckGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.56, 0.15], rx: 0.15, ry: 0.16 },
        { pos: [0, 0.69, 0.22], rx: 0.118, ry: 0.142 },
        { pos: [0, 0.83, 0.27], rx: 0.092, ry: 0.115 },
        { pos: [0, 0.95, 0.3], rx: 0.078, ry: 0.088 },
      ],
      20,
      20,
    );
    g.add(new THREE.Mesh(neckGeo, coat));

    // 3. Contoured equine head (broad cranium, brow ridge, sloped bridge & tapered velvet muzzle)
    const headGeo = createOrganicLoftGeometry(
      [
        { pos: [0, 0.98, 0.27], rx: 0.084, ry: 0.09 },
        { pos: [0, 0.955, 0.355], rx: 0.094, ry: 0.105 },
        { pos: [0, 0.905, 0.455], rx: 0.068, ry: 0.078 },
        { pos: [0, 0.855, 0.545], rx: 0.056, ry: 0.062 },
        { pos: [0, 0.84, 0.595], rx: 0.044, ry: 0.048 },
      ],
      20,
      20,
    );
    g.add(new THREE.Mesh(headGeo, coat));

    // Soft blush muzzle cushion & dark nostrils
    const muzzleTip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), muzzleMat);
    muzzleTip.scale.set(1.06, 0.95, 0.92);
    muzzleTip.position.set(0, 0.848, 0.565);
    g.add(muzzleTip);

    // 4. Helically fluted golden unicorn horn with delicate coronet collar
    const hornAnchor = new THREE.Group();
    hornAnchor.position.set(0, 0.995, 0.39);
    hornAnchor.rotation.x = 0.52;
    const hornCollar = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 10, 18), gold);
    hornCollar.rotation.x = Math.PI / 2;
    hornAnchor.add(hornCollar);
    hornAnchor.add(new THREE.Mesh(createSpiralHornGeometry(0.036, 0.34, 5.0, 3, 20, 28), gold));
    g.add(hornAnchor);

    // 5. Sculpted multi-strand flowing silk mane & sweeping forelock (curved ribbons, zero spheres)
    const maneStrands: [THREE.Vector3[], number, THREE.Material][] = [
      // Forelock sweeping past horn
      [
        [
          new THREE.Vector3(0, 1.03, 0.32),
          new THREE.Vector3(0.045, 0.99, 0.42),
          new THREE.Vector3(0.065, 0.92, 0.46),
        ],
        0.026,
        maneRose,
      ],
      [
        [
          new THREE.Vector3(0, 1.035, 0.28),
          new THREE.Vector3(0.065, 0.96, 0.22),
          new THREE.Vector3(0.105, 0.83, 0.16),
          new THREE.Vector3(0.115, 0.72, 0.13),
        ],
        0.032,
        maneRose,
      ],
      [
        [
          new THREE.Vector3(0, 0.98, 0.24),
          new THREE.Vector3(-0.055, 0.9, 0.19),
          new THREE.Vector3(-0.085, 0.78, 0.14),
          new THREE.Vector3(-0.09, 0.68, 0.1),
        ],
        0.03,
        maneLilac,
      ],
      [
        [
          new THREE.Vector3(0, 0.92, 0.21),
          new THREE.Vector3(0.07, 0.84, 0.15),
          new THREE.Vector3(0.115, 0.72, 0.08),
          new THREE.Vector3(0.125, 0.62, 0.04),
        ],
        0.032,
        maneAqua,
      ],
      [
        [
          new THREE.Vector3(0, 0.85, 0.18),
          new THREE.Vector3(0.05, 0.76, 0.12),
          new THREE.Vector3(0.095, 0.66, 0.04),
          new THREE.Vector3(0.1, 0.56, -0.02),
        ],
        0.03,
        maneRose,
      ],
      [
        [
          new THREE.Vector3(0, 0.78, 0.16),
          new THREE.Vector3(-0.04, 0.7, 0.1),
          new THREE.Vector3(-0.075, 0.61, 0.03),
        ],
        0.028,
        maneLilac,
      ],
      [
        [
          new THREE.Vector3(0, 0.72, 0.14),
          new THREE.Vector3(0.045, 0.65, 0.08),
          new THREE.Vector3(0.07, 0.58, 0.0),
        ],
        0.026,
        maneAqua,
      ],
    ];
    for (const [pts, r, mat] of maneStrands) {
      const curve = new THREE.CatmullRomCurve3(pts);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, r, 8, false), mat));
    }

    // 6. Lush flowing multi-strand wavy horse tail
    const tailStrands: [THREE.Vector3[], number, THREE.Material][] = [
      [
        [
          new THREE.Vector3(0, 0.6, -0.34),
          new THREE.Vector3(0, 0.55, -0.47),
          new THREE.Vector3(0.03, 0.36, -0.54),
          new THREE.Vector3(0.01, 0.16, -0.52),
        ],
        0.042,
        maneRose,
      ],
      [
        [
          new THREE.Vector3(0, 0.59, -0.34),
          new THREE.Vector3(0.05, 0.52, -0.46),
          new THREE.Vector3(0.08, 0.34, -0.52),
          new THREE.Vector3(0.06, 0.19, -0.48),
        ],
        0.032,
        maneLilac,
      ],
      [
        [
          new THREE.Vector3(0, 0.59, -0.34),
          new THREE.Vector3(-0.05, 0.52, -0.46),
          new THREE.Vector3(-0.075, 0.33, -0.53),
          new THREE.Vector3(-0.05, 0.18, -0.5),
        ],
        0.032,
        maneAqua,
      ],
      [
        [
          new THREE.Vector3(0, 0.58, -0.35),
          new THREE.Vector3(0.02, 0.44, -0.51),
          new THREE.Vector3(-0.03, 0.25, -0.56),
          new THREE.Vector3(0.02, 0.12, -0.55),
        ],
        0.026,
        maneRose,
      ],
    ];
    for (const [pts, r, mat] of tailStrands) {
      const curve = new THREE.CatmullRomCurve3(pts);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, r, 8, false), mat));
    }

    // 7. Facial features (jowls, nostrils, cupped equine ears, glossy eyes)
    for (const s of [-1, 1]) {
      // Sculpted rounded jaw/cheekbone
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), coat);
      cheek.scale.set(0.75, 1.05, 1.0);
      cheek.position.set(s * 0.056, 0.915, 0.335);
      g.add(cheek);

      // Subtle nostril recess
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), nostrilMat);
      nostril.scale.set(0.7, 1.15, 1.2);
      nostril.position.set(s * 0.032, 0.858, 0.578);
      g.add(nostril);

      // Sculpted cupped equine ear (outer white + blush inner hollow)
      const ear = new THREE.Group();
      const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.135, 12), coat);
      outerEar.scale.set(0.85, 1.0, 0.55);
      outerEar.position.y = 0.065;
      ear.add(outerEar);
      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.105, 10), innerEarMat);
      innerEar.scale.set(0.8, 1.0, 0.35);
      innerEar.position.set(0, 0.058, 0.014);
      ear.add(innerEar);
      ear.position.set(s * 0.062, 1.01, 0.285);
      ear.rotation.set(0.18, s * 0.25, -s * 0.22);
      g.add(ear);

      // Glossy natural eye
      const eye = createCuteEye(0.032);
      eye.position.set(s * 0.076, 0.948, 0.388);
      eye.rotation.y = s * 0.52;
      g.add(eye);
    }

    // 8. Articulated 2-segment equine legs (upper thigh/shoulder, knee/hock, slender cannon, fetlock & golden hooves)
    const buildLeg = (pts: THREE.Vector3[], radii: number[], hoofPos: THREE.Vector3, hoofTilt = 0) => {
      const stations = pts.map((p, idx) => ({
        pos: [p.x, p.y, p.z] as [number, number, number],
        rx: radii[idx],
        ry: radii[idx] * 1.08,
      }));
      g.add(new THREE.Mesh(createOrganicLoftGeometry(stations, 12, 18), coat));

      // Flared sculpted golden hoof
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.065, 14), hoofMat);
      hoof.position.copy(hoofPos);
      hoof.rotation.x = hoofTilt;
      g.add(hoof);
    };

    // Rear hind legs (muscular gaskin + authentic backward-angled hock joint)
    for (const s of [-1, 1]) {
      buildLeg(
        [
          new THREE.Vector3(s * 0.125, 0.54, -0.23),
          new THREE.Vector3(s * 0.128, 0.38, -0.19),
          new THREE.Vector3(s * 0.122, 0.25, -0.265),
          new THREE.Vector3(s * 0.118, 0.09, -0.25),
          new THREE.Vector3(s * 0.118, 0.05, -0.23),
        ],
        [0.088, 0.058, 0.04, 0.034, 0.036],
        new THREE.Vector3(s * 0.118, 0.032, -0.225),
        0,
      );
    }

    // Front-left planted foreleg
    buildLeg(
      [
        new THREE.Vector3(-0.118, 0.52, 0.16),
        new THREE.Vector3(-0.118, 0.34, 0.175),
        new THREE.Vector3(-0.116, 0.23, 0.18),
        new THREE.Vector3(-0.115, 0.085, 0.178),
        new THREE.Vector3(-0.115, 0.05, 0.195),
      ],
      [0.075, 0.048, 0.038, 0.032, 0.035],
      new THREE.Vector3(-0.115, 0.032, 0.2),
      0,
    );

    // Front-right gracefully raised prancing foreleg
    buildLeg(
      [
        new THREE.Vector3(0.118, 0.52, 0.17),
        new THREE.Vector3(0.118, 0.42, 0.26),
        new THREE.Vector3(0.118, 0.34, 0.32),
        new THREE.Vector3(0.118, 0.21, 0.255),
        new THREE.Vector3(0.118, 0.16, 0.225),
      ],
      [0.075, 0.048, 0.038, 0.032, 0.035],
      new THREE.Vector3(0.118, 0.145, 0.215),
      0.55,
    );

    return g;
  },

  /** 26. Zauberstab – sculpted fairy wand with spiraling gold filigree, crystal pommel & jeweled star tip */
  wand: () => {
    const g = new THREE.Group();
    const wood = glossMat(0xdb2777);
    const gold = metalMat(0xfacc15, 0.18);
    const starGlow = glowMat(0xfde047, 0.85);

    // Lathe-turned sculpted wand shaft with ornamental handle swell
    const shaftPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.065, 0.05),
      new THREE.Vector2(0.044, 0.12),
      new THREE.Vector2(0.058, 0.24),
      new THREE.Vector2(0.042, 0.38),
      new THREE.Vector2(0.032, 0.68),
      new THREE.Vector2(0.056, 0.75),
      new THREE.Vector2(0.036, 0.79),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(shaftPts, 18), wood));

    // Spiraling golden filigree ribbon coiling up the shaft
    const spiralPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const angle = t * Math.PI * 6;
      const r = 0.055 - t * 0.015;
      spiralPts.push(new THREE.Vector3(Math.cos(angle) * r, 0.14 + t * 0.58, Math.sin(angle) * r));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 32, 0.012, 8, false), gold));

    // Collar crown cradling the star
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 10, 18), gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.76;
    g.add(collar);

    // Beveled glowing golden star + pink crystal centerpiece
    const star = new THREE.Mesh(createStarGeometry(5, 0.28, 0.125, 0.095), starGlow);
    star.position.y = 0.94;
    g.add(star);

    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1), glowMat(0xf472b6, 1.1));
    gem.position.set(0, 0.94, 0);
    g.add(gem);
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
