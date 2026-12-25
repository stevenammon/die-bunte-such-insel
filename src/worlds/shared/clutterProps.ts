import * as THREE from 'three';
import {
  clearcoatMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
} from './materials';

/**
 * Rich environmental storytelling & cover props for Wimmelbild density.
 * Every prop is registered as a world obstacle so the smart-hiding solver
 * can tuck hidden objects naturally behind and beside them without clipping.
 */

export function createWoodenCrateStack(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const woodA = pbrSurfaceMat('wood', { tint: 0x9c744c, normalScale: 1.4 });
  const woodB = pbrSurfaceMat('wood', { tint: 0x7c5838, normalScale: 1.45 });

  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.85), woodA);
  c1.position.set(0, 0.36, 0);
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.58, 0.66), woodB);
  c2.position.set(0.68, 0.29, 0.26);
  c2.rotation.y = 0.35;
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.56), woodA);
  c3.position.set(0.1, 0.96, 0.04);
  c3.rotation.y = -0.25;
  g.add(c3);

  g.scale.setScalar(scale);
  return g;
}

export function createBeachedRowboat(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const hullMat = pbrSurfaceMat('wood', {
    tint: 0x7a5436,
    normalScale: 1.45,
    side: THREE.DoubleSide,
  });
  const trimMat = pbrSurfaceMat('wood', { tint: 0x523620, normalScale: 1.4 });

  // Curved wooden hull shell
  const hullGeo = new THREE.CylinderGeometry(0.56, 0.42, 2.25, 16, 1, false, 0, Math.PI);
  hullGeo.rotateZ(Math.PI / 2);
  hullGeo.rotateY(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.rotation.z = Math.PI;
  hull.position.y = 0.48;
  g.add(hull);

  // Wooden rowing thwarts (benches)
  for (const bz of [-0.4, 0.35]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.07, 0.24), trimMat);
    bench.position.set(0, 0.42, bz);
    g.add(bench);
  }

  // Oar resting diagonally across the boat
  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.85, 8), trimMat);
  oar.rotation.x = Math.PI / 2 - 0.14;
  oar.rotation.z = 0.22;
  oar.position.set(0.18, 0.56, 0.05);
  g.add(oar);

  g.scale.setScalar(scale);
  return g;
}

export function createTimberFenceSegment(length = 2.4, snowy = false): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('wood', { tint: 0x7c5a3c, normalScale: 1.4 });
  const posts = 3;
  for (let i = 0; i < posts; i++) {
    const x = -length * 0.5 + (i / (posts - 1)) * length;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.88, 8), wood);
    post.position.set(x, 0.44, 0);
    g.add(post);
  }
  for (const ry of [0.34, 0.68]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.12, 0.085, 0.055), wood);
    rail.position.set(0, ry, 0);
    g.add(rail);
  }
  if (snowy) {
    const snowCap = new THREE.Mesh(
      new THREE.BoxGeometry(length + 0.14, 0.06, 0.09),
      pbrSurfaceMat('snow', { tint: 0xf4f8fc }),
    );
    snowCap.position.set(0, 0.75, 0);
    g.add(snowCap);
  }
  return g;
}

export function createPicnicTable(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('wood', { tint: 0x8f6642, normalScale: 1.35 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.78), wood);
  top.position.y = 0.62;
  g.add(top);

  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.095, 0.82),
    pbrSurfaceMat('fabric', { tint: 0xb83834, normalScale: 1.1 }),
  );
  cloth.position.y = 0.625;
  g.add(cloth);

  for (const s of [-1, 1]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.28), wood);
    bench.position.set(0, 0.34, s * 0.62);
    g.add(bench);
    for (const lx of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), wood);
      leg.position.set(lx, 0.32, s * 0.32);
      leg.rotation.x = s * 0.25;
      g.add(leg);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

export function createBeachUmbrella(color = 0xb8342e): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.04, 1.85, 10),
    pbrSurfaceMat('wood', { tint: 0x9c764e }),
  );
  pole.position.y = 0.92;
  pole.rotation.z = 0.14;
  g.add(pole);

  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.05, 0.44, 10),
    pbrSurfaceMat('fabric', { tint: color, normalScale: 1.15, side: THREE.DoubleSide }),
  );
  canopy.position.set(-0.14, 1.82, 0);
  canopy.rotation.z = 0.14;
  g.add(canopy);

  const towel = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.04, 1.35),
    pbrSurfaceMat('fabric', { tint: 0x2b6e9e, normalScale: 1.1 }),
  );
  towel.position.set(0.35, 0.03, 0.2);
  g.add(towel);
  return g;
}

export function createCanvasLeanTo(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('bark', { tint: 0x7c5a3c, normalScale: 1.4 });
  const cloth = pbrSurfaceMat('fabric', { tint: 0xd8ccb2, normalScale: 1.25, side: THREE.DoubleSide });

  for (const px of [-0.95, 0.95]) {
    const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.45, 8), wood);
    frontPost.position.set(px, 0.72, 0.55);
    g.add(frontPost);
    const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.85, 8), wood);
    backPost.position.set(px, 0.42, -0.65);
    g.add(backPost);
  }
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.05, 1.52), cloth);
  tarp.position.set(0, 1.12, -0.05);
  tarp.rotation.x = 0.44;
  g.add(tarp);

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.52, 0.62),
    pbrSurfaceMat('wood', { tint: 0x8a6440 }),
  );
  crate.position.set(-0.42, 0.26, -0.15);
  g.add(crate);

  g.scale.setScalar(scale);
  return g;
}

export function createTreeStump(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const bark = pbrSurfaceMat('bark', { tint: 0x6b4f3a, normalScale: 1.6 });
  const heartwood = pbrSurfaceMat('wood', { tint: 0xb68f64, normalScale: 1.0 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.78, 14), bark);
  base.position.y = 0.39;
  g.add(base);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 14), heartwood);
  top.position.y = 0.78;
  g.add(top);

  g.scale.setScalar(scale);
  return g;
}

export function createStoneWallSegment(length = 2.2, height = 0.88): THREE.Group {
  const g = new THREE.Group();
  const stone = pbrSurfaceMat('stone', { tint: 0x9ea2a6, normalScale: 1.6, repeat: [3, 2] });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(length, height, 0.46), stone);
  wall.position.y = height * 0.5;
  g.add(wall);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(length + 0.1, 0.1, 0.54), stone);
  cap.position.y = height + 0.04;
  g.add(cap);
  return g;
}

export function createMedievalCart(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('wood', { tint: 0x7c5636, normalScale: 1.45 });
  const sackMat = pbrSurfaceMat('fabric', { tint: 0xd4c29a, normalScale: 1.3 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 1.55), wood);
  bed.position.y = 0.54;
  g.add(bed);

  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 16), wood);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(s * 0.65, 0.36, 0);
    g.add(wheel);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), wood);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(s * 0.38, 0.42, 1.12);
    g.add(handle);
  }

  // Grain sacks piled inside the cart
  for (const [sx, sy, sz] of [
    [-0.22, 0.84, -0.25],
    [0.24, 0.84, -0.1],
    [0, 0.88, 0.32],
  ] as [number, number, number][]) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), sackMat);
    sack.scale.set(1.0, 0.78, 1.15);
    sack.position.set(sx, sy, sz);
    g.add(sack);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createHaystack(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const straw = pbrSurfaceMat('fabric', { tint: 0xd4b054, normalScale: 1.6, roughness: 0.92 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 0.72, 16), straw);
  base.position.y = 0.36;
  g.add(base);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.68, 16), straw);
  top.position.y = 1.04;
  g.add(top);
  g.scale.setScalar(scale);
  return g;
}

export function createSpaceCargoPod(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const alloy = metalMat(0xc4ccd6, 0.3);
  const stripe = clearcoatMat(0xd49a24, 0.25, 0.35);

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.82, 0.92), alloy);
  box.position.y = 0.44;
  g.add(box);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.95), stripe);
  band.position.y = 0.56;
  g.add(band);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), glowMat(0x4ade80, 1.5));
  beacon.position.set(0.55, 0.9, 0.35);
  g.add(beacon);

  g.scale.setScalar(scale);
  return g;
}

export function createSpaceFuelTanks(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const tankMat = clearcoatMat(0xe2e8f0, 0.22, 0.45);
  const frameMat = metalMat(0x3a4350, 0.36);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.72), frameMat);
  base.position.y = 0.08;
  g.add(base);

  for (const tx of [-0.34, 0.34]) {
    const cyl = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.76, 8, 16), tankMat);
    cyl.position.set(tx, 0.72, 0);
    g.add(cyl);
  }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10), metalMat(0xd4a438, 0.25));
  pipe.rotation.z = Math.PI / 2;
  pipe.position.y = 1.15;
  g.add(pipe);

  g.scale.setScalar(scale);
  return g;
}

export function createWoodshed(scale = 1, snowy = false): THREE.Group {
  const g = new THREE.Group();
  const timber = pbrSurfaceMat('wood', { tint: 0x6b4c32, normalScale: 1.45 });
  const bark = pbrSurfaceMat('bark', { tint: 0x7c5838, normalScale: 1.5 });

  for (const [px, pz] of [
    [-0.75, -0.45],
    [0.75, -0.45],
    [-0.75, 0.45],
    [0.75, 0.45],
  ] as [number, number][]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 1.15, 8), timber);
    post.position.set(px, 0.58, pz);
    g.add(post);
  }
  const roofMat = snowy
    ? pbrSurfaceMat('snow', { tint: 0xf4f8fc })
    : pbrSurfaceMat('shingles', { tint: 0x8f4d32 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 1.25), roofMat);
  roof.position.set(0, 1.18, 0);
  roof.rotation.x = 0.16;
  g.add(roof);

  // Stacked firewood inside the shed
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.74, 8), bark);
      log.rotation.x = Math.PI / 2;
      log.position.set(-0.42 + c * 0.28, 0.14 + r * 0.17, 0);
      g.add(log);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

export function createMarketStall(awningColor = 0x2c5282): THREE.Group {
  const g = new THREE.Group();
  const wood = pbrSurfaceMat('wood', { tint: 0x7c5838, normalScale: 1.4 });
  const cloth = pbrSurfaceMat('fabric', { tint: awningColor, normalScale: 1.15 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 0.78), wood);
  counter.position.y = 0.36;
  g.add(counter);

  for (const px of [-0.76, 0.76]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.65, 8), wood);
    p.position.set(px, 0.82, -0.32);
    g.add(p);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 1.18), cloth);
  awning.position.set(0, 1.62, 0.06);
  awning.rotation.x = 0.22;
  g.add(awning);
  return g;
}
