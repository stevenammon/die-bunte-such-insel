import * as THREE from 'three';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
  toyMat,
} from '../../worlds/shared/materials';
import type { ObjectBuilderMap } from './islandObjects';
import { createCuteEye } from './parts';

export const DINO_OBJECT_BUILDERS: ObjectBuilderMap = {
  trex: () => {
    const g = new THREE.Group();
    const skin = toyMat(0x2e8b46, { roughness: 0.56, surface: 'bark', normalScale: 0.25 });
    const belly = toyMat(0xcce29e, { roughness: 0.65 });
    const ridge = clearcoatMat(0xd97706, 0.35, 0.06);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), skin);
    torso.scale.set(0.92, 1.15, 1.15);
    torso.position.set(0, 0.42, 0);
    g.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), belly);
    chest.scale.set(0.85, 1.0, 0.72);
    chest.position.set(0, 0.38, 0.14);
    g.add(chest);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.38), skin);
    head.position.set(0, 0.74, 0.18);
    g.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.2), skin);
    snout.position.set(0, 0.71, 0.42);
    g.add(snout);

    for (const sx of [-1, 1]) {
      const eye = createCuteEye(0.044);
      eye.position.set(sx * 0.125, 0.78, 0.3);
      g.add(eye);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.3, 12), skin);
      leg.position.set(sx * 0.13, 0.15, -0.02);
      g.add(leg);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.14, 8), skin);
      arm.rotation.x = Math.PI / 3;
      arm.position.set(sx * 0.18, 0.48, 0.2);
      g.add(arm);
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 12), skin);
    tail.rotation.x = -Math.PI / 2.2;
    tail.position.set(0, 0.34, -0.44);
    g.add(tail);

    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 6), ridge);
      spike.position.set(0, 0.72 - i * 0.11, -0.05 - i * 0.13);
      spike.rotation.x = -0.35;
      g.add(spike);
    }
    return g;
  },

  triceratops: () => {
    const g = new THREE.Group();
    const skin = toyMat(0x2563eb, { roughness: 0.55, surface: 'bark', normalScale: 0.22 });
    const frillMat = clearcoatMat(0x60a5fa, 0.34, 0.08);
    const hornMat = clearcoatMat(0xfef3c7, 0.25, 0.05);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), skin);
    body.scale.set(1.0, 0.88, 1.38);
    body.position.set(0, 0.36, -0.04);
    g.add(body);

    const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.08, 18), frillMat);
    frill.rotation.x = Math.PI / 2.5;
    frill.position.set(0, 0.54, 0.26);
    g.add(frill);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), skin);
    head.scale.set(0.95, 0.85, 1.25);
    head.position.set(0, 0.44, 0.4);
    g.add(head);

    // 3 iconic horns
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.24, 8), hornMat);
      h.rotation.x = Math.PI / 2.4;
      h.position.set(sx * 0.11, 0.56, 0.52);
      g.add(h);
      const eye = createCuteEye(0.04);
      eye.position.set(sx * 0.16, 0.46, 0.46);
      g.add(eye);
    }
    const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 8), hornMat);
    noseHorn.rotation.x = Math.PI / 3;
    noseHorn.position.set(0, 0.49, 0.62);
    g.add(noseHorn);

    for (const [lx, lz] of [
      [-0.16, 0.16],
      [0.16, 0.16],
      [-0.16, -0.22],
      [0.16, -0.22],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.08, 0.24, 10), skin);
      leg.position.set(lx, 0.12, lz);
      g.add(leg);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 10), skin);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, 0.3, -0.52);
    g.add(tail);
    return g;
  },

  dinoegg: () => {
    const g = new THREE.Group();
    const nest = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.075, 10, 20),
      pbrSurfaceMat('bark', { tint: 0x7c542e, roughness: 0.92 }),
    );
    nest.rotation.x = Math.PI / 2;
    nest.position.y = 0.075;
    g.add(nest);

    const shell = clearcoatMat(0xfef9c3, 0.26, 0.04);
    const spotMat = clearcoatMat(0x22c55e, 0.32, 0.05);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), shell);
    egg.scale.set(0.88, 1.24, 0.88);
    egg.position.y = 0.34;
    g.add(egg);

    for (const [x, y, z, r] of [
      [0.14, 0.42, 0.14, 0.06],
      [-0.15, 0.32, 0.13, 0.055],
      [0.05, 0.24, 0.2, 0.05],
      [-0.08, 0.48, -0.15, 0.06],
    ]) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), spotMat);
      spot.position.set(x, y, z);
      g.add(spot);
    }
    return g;
  },

  amber: () => {
    const g = new THREE.Group();
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 1),
      glassMat(0xf59e0b, 0.72, 0.06),
    );
    stone.scale.set(1.0, 1.28, 0.82);
    stone.position.y = 0.36;
    g.add(stone);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      glowMat(0xfbbf24, 1.35),
    );
    core.position.y = 0.38;
    g.add(core);
    return g;
  },

  footprint: () => {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.14, 16),
      pbrSurfaceMat('stone', { tint: 0xc2b59b, roughness: 0.88 }),
    );
    slab.position.y = 0.07;
    g.add(slab);

    const boneMat = clearcoatMat(0xfaf5e8, 0.32, 0.04);
    const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 10, 20), boneMat);
    spiral.rotation.x = Math.PI / 2;
    spiral.position.y = 0.15;
    g.add(spiral);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.04, 8, 16), boneMat);
    inner.rotation.x = Math.PI / 2;
    inner.position.y = 0.16;
    g.add(inner);
    return g;
  },

  volcanogem: () => {
    const g = new THREE.Group();
    const ruby = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      glowMat(0xef4444, 1.45),
    );
    ruby.scale.set(0.85, 1.35, 0.85);
    ruby.position.y = 0.44;
    g.add(ruby);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.035, 8, 16),
      metalMat(0xeab308, 0.24),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.14;
    g.add(rim);
    return g;
  },

  fernleaf: () => {
    const g = new THREE.Group();
    const goldMat = clearcoatMat(0xfacc15, 0.24, 0.62);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.72, 8), goldMat);
    stem.position.y = 0.36;
    g.add(stem);

    for (let i = 0; i < 6; i++) {
      const y = 0.16 + i * 0.095;
      const w = 0.24 - i * 0.025;
      for (const sx of [-1, 1]) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, 0.08), goldMat);
        frond.position.set(sx * (w * 0.52), y, 0);
        frond.rotation.z = sx * 0.28;
        g.add(frond);
      }
    }
    return g;
  },

  drum: () => {
    const g = new THREE.Group();
    const wood = pbrSurfaceMat('wood', { tint: 0x9a5b2d, roughness: 0.82 });
    const head = plushMat(0xf7ebd2, 0xffffff, 0.88);
    const cord = clearcoatMat(0xdc2626, 0.36, 0.06);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.48, 18), wood);
    body.position.y = 0.24;
    g.add(body);

    const skin = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 18), head);
    skin.position.y = 0.49;
    g.add(skin);

    for (const y of [0.12, 0.44]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.026, 8, 20), cord);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      g.add(band);
    }
    return g;
  },

  binoculars: () => {
    const g = new THREE.Group();
    const body = clearcoatMat(0x334155, 0.28, 0.45);
    const brass = metalMat(0xd97706, 0.26);
    const lens = glassMat(0x38bdf8, 0.72, 0.06);

    for (const sx of [-1, 1]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.46, 16), body);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(sx * 0.14, 0.16, 0);
      g.add(tube);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 8, 16), brass);
      ring.position.set(sx * 0.14, 0.16, 0.22);
      g.add(ring);

      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), lens);
      glass.rotation.x = Math.PI / 2;
      glass.position.set(sx * 0.14, 0.16, 0.23);
      g.add(glass);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.2), brass);
    bridge.position.set(0, 0.18, 0);
    g.add(bridge);
    return g;
  },

  compassrose: () => {
    const g = new THREE.Group();
    const felt = plushMat(0xd6a96b, 0xfef3c7, 0.9);
    const band = clearcoatMat(0xb91c1c, 0.34, 0.06);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.045, 22), felt);
    brim.position.y = 0.04;
    g.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.28, 18), felt);
    crown.position.y = 0.18;
    g.add(crown);

    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 8, 22), band);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.1;
    g.add(ribbon);
    return g;
  },
};
