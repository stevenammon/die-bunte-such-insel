import * as THREE from 'three';
import { createGlidingMantaRay } from '../graphics/livingDetails';
import { createInstancedPebbles } from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import { createWoodenCrateStack } from './shared/clutterProps';
import {
  createRock,
  createWideLandscapeTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
} from './shared/materials';
import { upgradePropWithScannedGltf } from './shared/propAssets';
import {
  createAtlantisTempleGate,
  createBubbleClamGeyser,
  createConnectedPath,
  createPathLantern,
} from './shared/storyVignettes';

function createCoralTree(color: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = pbrSurfaceMat('stone', { tint: color, roughness: 0.58, normalScale: 1.35 });
  const tipMat = pbrSurfaceMat('stone', {
    tint: new THREE.Color(color).lerp(new THREE.Color(0xfff1f2), 0.26).getHex(),
    roughness: 0.5,
    normalScale: 1.1,
  });

  // Curved organic main coral stem
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.45, -0.04),
    new THREE.Vector3(-0.04, 0.92, 0.05),
    new THREE.Vector3(0.02, 1.35, 0),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 12, 0.16, 10, false);
  g.add(new THREE.Mesh(stemGeo, mat));

  // 5 gracefully arching staghorn coral limbs with forked tips
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 + 0.25;
    const hBase = 0.52 + (i % 2) * 0.24;
    const reach = 0.54 + (i % 3) * 0.12;
    const limbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, hBase, 0),
      new THREE.Vector3(Math.cos(a) * reach * 0.55, hBase + 0.34, Math.sin(a) * reach * 0.55),
      new THREE.Vector3(Math.cos(a) * reach, hBase + 0.88, Math.sin(a) * reach),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 10, 0.095, 8, false), mat));

    // Rounded organic polyp crown at branch tip
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), tipMat);
    tip.position.set(Math.cos(a) * reach, hBase + 0.9, Math.sin(a) * reach);
    g.add(tip);

    // Secondary mini-fork
    const a2 = a + 0.42;
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * reach * 0.55, hBase + 0.34, Math.sin(a) * reach * 0.55),
      new THREE.Vector3(Math.cos(a2) * reach * 0.92, hBase + 0.68, Math.sin(a2) * reach * 0.92),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(subCurve, 6, 0.06, 7, false), tipMat));
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildCoralReefWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Expansive sandy ocean floor with gentle sand dunes, distant reef ridges & dancing sun caustics
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'lunar_plains',
    playRadius: playAreaRadius,
    surface: 'sand',
    innerColor: 0xe6cfa4,
    midColor: 0x7cb8bd,
    outerColor: 0x1b6d85,
    hillAmp: 0.24,
    seed: 11.4,
    span: 120,
    repeat: [26, 26],
    shader: {
      cliffColor: 0x3b6e7c,
      cliffStrength: 0.5,
      causticsStrength: 0.78,
      causticsMaxY: 18,
      causticsColor: 0xa5f3fc,
    },
  });
  b.addGround(terrain);

  // Shimmering underwater sunlight shafts ("God Rays") slanting down from the ocean surface!
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [rx, rz, rotZ] of [
    [-3.5, -2.5, 0.18],
    [2.8, -1.8, 0.14],
    [-0.5, 2.2, 0.16],
    [4.4, 3.1, 0.2],
  ] as [number, number, number][]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.85, 16, 12, 1, true), rayMat);
    shaft.position.set(rx, 8.2, rz);
    shaft.rotation.z = rotZ;
    b.group.add(shaft);
  }

  // Sunken colorful explorer submarine landmark resting on the reef
  const wreck = new THREE.Group();
  const subYellow = clearcoatMat(0xeab308, 0.34, 0.35);
  const darkMetal = metalMat(0x334155, 0.42);
  const portGlass = glassMat(0x38bdf8, 0.65, 0.06);

  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 1.9, 12, 20), subYellow);
  hull.rotation.z = Math.PI / 2;
  hull.position.y = 0.85;
  wreck.add(hull);

  const conning = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.78, 16), subYellow);
  conning.position.set(0.2, 1.72, 0);
  wreck.add(conning);

  const frontDome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12), portGlass);
  frontDome.position.set(1.38, 0.85, 0);
  wreck.add(frontDome);

  const subLight = new THREE.PointLight(0x7dd3fc, 2.4, 8.5, 2);
  subLight.position.set(1.8, 1.1, 0.2);
  wreck.add(subLight);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.85), darkMetal);
  tail.position.set(-1.65, 0.85, 0);
  wreck.add(tail);

  wreck.position.set(-2.3, getGroundY(-2.3, -2.3) - 0.12, -2.3);
  wreck.rotation.y = 0.5;
  wreck.rotation.z = 0.08;
  upgradePropWithScannedGltf('yellow_submarine', wreck, 3.85, Math.PI / 2, 0);
  b.addObstacle('reef-submarine-wreck', wreck, 0.15);

  // Coral-encrusted stone pedestal for the Pearl Clam
  const pedX = 0.55;
  const pedZ = -2.25;
  const pedRock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.72, 1.15, 12),
    pbrSurfaceMat('stone', { tint: 0x6ea8a8, roughness: 0.78 }),
  );
  pedRock.position.set(pedX, getGroundY(pedX, pedZ) + 0.56, pedZ);
  const pedBox = b.addObstacle('reef-pedestal-rock', pedRock);
  b.addAnchor('reef-pedestal', pedX, pedBox.max.y, pedZ);

  // Vibrant branching coral reefs & anemones around the seabed
  const coralPalette = [0xf43f5e, 0xf97316, 0xa855f7, 0xec4899, 0x14b8a6, 0xf59e0b];
  for (const [i, [cx, cz, s]] of (
    [
      [3.6, -2.6, 1.18],
      [-4.8, 1.4, 1.12],
      [4.8, 1.8, 1.05],
      [-3.5, 4.1, 1.0],
      [1.8, 4.4, 0.96],
      [-0.8, -5.0, 1.1],
      [4.9, -0.6, 0.92],
      [-5.1, -2.2, 1.02],
    ] as [number, number, number][]
  ).entries()) {
    const coral = createCoralTree(coralPalette[i % coralPalette.length], s);
    coral.position.set(cx, getGroundY(cx, cz) - 0.08, cz);
    coral.rotation.y = i * 1.1;
    upgradePropWithScannedGltf(
      i % 2 === 0 ? 'staghorn_coral' : 'brain_coral',
      coral,
      i % 2 === 0 ? 1.85 : 1.45,
      i * 0.7,
      0,
    );
    b.addObstacle(`reef-coral-${i}`, coral, 0.2);
  }

  // Sunken wooden cargo crates, reef stone arch & sea boulders
  const sunkenCrates = createWoodenCrateStack(0.88);
  sunkenCrates.position.set(2.4, getGroundY(2.4, 0.6) - 0.04, 0.6);
  sunkenCrates.rotation.y = -0.45;
  b.addObstacle('reef-sunken-crates', sunkenCrates);

  // Connected turquoise seabed stepping-stone trail linking Submarine Hatch -> Pearl Pedestal -> Atlantis Gate -> Bubble Clam!
  const reefTrail = createConnectedPath(
    [
      [
        [-1.35, -1.25],
        [-0.35, -1.55],
        [0.45, -1.55],
      ],
      [
        [-1.35, -1.25],
        [-1.4, 0.95],
        [-1.6, 3.1],
        [-0.1, 3.3],
        [2.2, 2.55],
      ],
      [
        [-1.4, 0.95],
        [0.5, 0.75],
        [1.85, 0.65],
      ],
    ],
    getGroundY,
    { style: 'stepping_stones', width: 0.92, tint: 0x9ec8cc },
  );
  b.addGround(reefTrail);

  // Functional Sunken Atlantis Temple Gateway spanning directly across the seabed stepping-stone path!
  const templeGate = createAtlantisTempleGate();
  templeGate.position.set(-1.6, getGroundY(-1.6, 3.1) - 0.06, 3.1);
  templeGate.rotation.y = 0.35;
  b.addObstacle('atlantis-temple-gate', templeGate);

  // Playful Giant Bubble-Clam Geyser with glowing pearl along the reef trail!
  const bubbleClam = createBubbleClamGeyser();
  bubbleClam.position.set(2.45, getGroundY(2.45, 2.5) - 0.04, 2.5);
  bubbleClam.rotation.y = -0.65;
  b.addObstacle('reef-bubble-clam', bubbleClam);

  // Bioluminescent coral path lanterns illuminating the Atlantis gateway & submarine path
  for (const [idx, [lx, lz, ry]] of (
    [
      [-0.65, -0.35, 0.4],
      [-2.55, 2.25, -0.5],
      [1.25, 2.95, 2.3],
    ] as [number, number, number][]
  ).entries()) {
    const lantern = createPathLantern(0x2dd4bf, 'coral');
    lantern.position.set(lx, getGroundY(lx, lz) - 0.04, lz);
    lantern.rotation.y = ry;
    b.addObstacle(`reef-lantern-${idx}`, lantern);
  }

  for (const [i, [rx, rz, rs]] of (
    [
      [3.5, 3.5, 1.05],
      [-4.6, 3.5, 0.95],
      [0.8, 1.5, 0.85],
      [-2.8, 0.4, 0.92],
      [2.8, -4.4, 1.02],
    ] as [number, number, number][]
  ).entries()) {
    const r = createRock(rs, 0x5c8b96);
    r.position.set(rx, getGroundY(rx, rz) - 0.08, rz);
    b.addObstacle(`reef-rock-${i}`, r);
  }

  // Distant seabed coral & rock spires into the turquoise fog
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24 + 0.15;
    const dist = 13 + (i % 4) * 5.2;
    const dx = Math.cos(a) * dist;
    const dz = Math.sin(a) * dist;
    const spire =
      i % 2 === 0
        ? createCoralTree(coralPalette[i % coralPalette.length], 1.45 + (i % 3) * 0.35)
        : createRock(1.8 + (i % 3) * 0.5, 0x3b7688);
    spire.position.set(dx, getGroundY(dx, dz) - 0.18, dz);
    b.addDecorOnly(spire);
  }

  // Circling colorful tropical fish school!
  const schoolPivot = new THREE.Group();
  schoolPivot.position.set(0, 3.4, 0);
  const fishColors = [0x38bdf8, 0xfacc15, 0xfb7185, 0x4ade80];
  for (let i = 0; i < 10; i++) {
    const f = new THREE.Group();
    const fMat = clearcoatMat(fishColors[i % fishColors.length], 0.2, 0.12);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), fMat);
    body.scale.set(0.55, 0.85, 1.45);
    f.add(body);
    const a = (i * Math.PI * 2) / 10;
    const r = 4.6 + (i % 3) * 1.1;
    f.position.set(Math.cos(a) * r, ((i % 3) - 1) * 0.55, Math.sin(a) * r);
    f.rotation.y = -a;
    upgradePropWithScannedGltf('tropical_fish', f, 0.58, 0, 0, true, {
      mode: 'fish_swim',
      freq: 8.2 + (i % 3) * 1.1,
      amp: 0.17,
      phase: i * 1.35,
    });
    schoolPivot.add(f);
  }
  b.group.add(schoolPivot);

  // Rising underwater air bubbles!
  const bubbleCount = 90;
  const bubblePos = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = 1.2 + Math.sqrt((i + 0.5) / bubbleCount) * 8.5;
    bubblePos[i * 3] = Math.cos(a) * r;
    bubblePos[i * 3 + 1] = 0.8 + (i % 12) * 0.75;
    bubblePos[i * 3 + 2] = Math.sin(a) * r;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbles = new THREE.Points(
    bubbleGeo,
    new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.16,
      transparent: true,
      opacity: 0.72,
    }),
  );
  b.group.add(bubbles);

  // Bioluminescent reef accent orbs
  const bioMat = glowMat(0x2dd4bf, 1.6);
  for (const [bx, bz] of [
    [-3.2, -0.4],
    [3.8, -1.2],
    [0.2, 3.6],
  ]) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bioMat);
    orb.position.set(bx, getGroundY(bx, bz) + 0.14, bz);
    b.addDecorOnly(orb);
  }

  b.group.add(
    createInstancedPebbles({
      count: 180,
      minRadius: 0.9,
      maxRadius: 15.5,
      getGroundY,
      obstacles: b.obstacles,
      colorA: 0xc2b280,
      colorB: 0x7aa6b0,
      seed: 801,
    }),
  );

  const manta = createGlidingMantaRay();
  b.group.add(manta.group);

  return {
    id: 'reef',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: playAreaRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      // Negative Y-orbit aligns (cos a, sin a) tangent with f.rotation.y = -a (+Z head forward!)
      schoolPivot.rotation.y = -elapsed * 0.36;
      schoolPivot.position.y = 3.4 + Math.sin(elapsed * 1.4) * 0.25;
      manta.update(elapsed);
      const posAttr = bubbleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < bubbleCount; i++) {
        let y = posAttr.getY(i) + dt * 0.85;
        if (y > 9.6) y = 0.7;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    },
  };
}
