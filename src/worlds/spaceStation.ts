import * as THREE from 'three';
import { createInstancedPebbles } from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createSpaceCargoPod,
  createSpaceFuelTanks,
  createStoneWallSegment,
} from './shared/clutterProps';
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
} from './shared/materials';
import { upgradePropWithScannedGltf } from './shared/propAssets';
import { createConnectedPath, createPathLantern } from './shared/storyVignettes';

export function buildSpaceStationWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Vast full-horizon lunar regolith plain with sculpted impact craters & distant crater rims!
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'lunar_plains',
    playRadius: playAreaRadius,
    surface: 'regolith',
    innerColor: 0xa2aab6,
    midColor: 0x6f7784,
    outerColor: 0x4b5362,
    hillAmp: 0.22,
    seed: 5.4,
    span: 128,
    repeat: [28, 28],
  });
  b.addGround(terrain);

  const titanium = metalMat(0xc8d0da, 0.28);
  const darkAlloy = metalMat(0x3a4350, 0.36);

  // Subtle recessed LED landing perimeter markers outlining the lunar base sector
  const beaconMat = glowMat(0x52c4f0, 1.35);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const bx = Math.cos(a) * (playAreaRadius + 0.35);
    const bz = Math.sin(a) * (playAreaRadius + 0.35);
    const by = getGroundY(bx, bz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.36, 8), darkAlloy);
    post.position.set(bx, by + 0.16, bz);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), beaconMat);
    cap.position.set(bx, by + 0.35, bz);
    b.addDecorOnly(post);
    b.addDecorOnly(cap);
  }

  // Brushed-steel Launchpad
  const padX = 3.5;
  const padZ = 2.4;
  const padY = getGroundY(padX, padZ);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.82, 0.14, 32), darkAlloy);
  pad.position.set(padX, padY + 0.04, padZ);
  b.addGround(pad);
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(1.32, 1.5, 32),
    glowMat(0xf5b82e, 0.8),
  );
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(padX, padY + 0.12, padZ);
  b.addGround(padRing);

  // Geodesic Glass & Titanium Bio-Dome Habitat
  const dome = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(2.12, 2.28, 0.56, 32),
    titanium,
  );
  baseRing.position.y = 0.28;
  dome.add(baseRing);

  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(1.96, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMat(0xaadbf5, 0.42, 0.05),
  );
  glass.position.y = 0.52;
  dome.add(glass);

  // Metallic geodesic ribs over the glass dome
  const wireframeRibs = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.98, 2),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.28,
      wireframe: true,
    }),
  );
  wireframeRibs.position.y = 0.52;
  wireframeRibs.scale.set(1, 0.98, 1);
  // Clip bottom half visually by shifting slightly inside base
  dome.add(wireframeRibs);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 1),
    glowMat(0x4fc3f7, 1.45),
  );
  core.position.y = 1.32;
  dome.add(core);

  const domeLight = new THREE.PointLight(0x52c8ff, 2.4, 8.0, 2);
  domeLight.position.set(0, 1.4, 0);
  dome.add(domeLight);

  const airlock = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.96, 0.94), titanium);
  airlock.position.set(0, 0.48, 2.15);
  dome.add(airlock);

  // Ribbed pressurized corridor tube extending from side of Bio-Dome
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.65, 16), titanium);
  tunnel.rotation.z = Math.PI / 2;
  tunnel.position.set(-2.35, 0.56, 0);
  dome.add(tunnel);
  for (const rx of [-1.95, -2.35, -2.75]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 16), darkAlloy);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, 0.56, 0);
    dome.add(rib);
  }

  dome.position.set(-1.6, getGroundY(-1.6, -2.0) - 0.1, -2.0);
  upgradePropWithScannedGltf('moon_habitat', dome, 4.95, 0.25, 0);
  b.addObstacle('bio-dome', dome, 0.2);

  // Braided lunar power conduit cables running cleanly along ground from Solar Array to Bio-Dome
  const cableMat = metalMat(0xc89a34, 0.35);
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.8, getGroundY(-4.8, 1.2) + 0.05, 1.2),
    new THREE.Vector3(-3.6, getGroundY(-3.6, 0.1) + 0.05, 0.1),
    new THREE.Vector3(-2.4, getGroundY(-2.4, -0.7) + 0.05, -0.7),
  ]);
  b.addDecorOnly(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.05, 8, false), cableMat));

  // Deep-Space Telemetry Radar Dish
  const radarTower = new THREE.Group();
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 2.45, 16), titanium);
  mast.position.y = 1.22;
  radarTower.add(mast);

  const dishPivot = new THREE.Group();
  dishPivot.position.y = 2.52;
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.96, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    clearcoatMat(0xe6ebf0, 0.24, 0.45),
  );
  dish.rotation.x = Math.PI * 0.65;
  dishPivot.add(dish);

  const feedHorn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 0.65, 10),
    metalMat(0xd4a442, 0.2),
  );
  feedHorn.rotation.x = Math.PI * 0.18;
  feedHorn.position.set(0, 0.2, 0.45);
  dishPivot.add(feedHorn);

  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), glowMat(0xef4444, 1.5));
  tip.position.set(0, 0.28, 0.65);
  dishPivot.add(tip);
  radarTower.add(dishPivot);
  radarTower.position.set(3.4, getGroundY(3.4, -3.1) - 0.06, -3.1);
  upgradePropWithScannedGltf('radar_dish', radarTower, 3.45, -0.5, 0);
  b.addObstacle('radar-tower', radarTower);

  // Photovoltaic Solar Panel Arrays
  const solarCellMat = clearcoatMat(0x142c5c, 0.14, 0.68);
  for (const [idx, [sx, sz, rot]] of (
    [
      [-5.1, 1.5, 0.4],
      [-4.6, -4.1, -0.5],
    ] as [number, number, number][]
  ).entries()) {
    const solar = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.02, 12), darkAlloy);
    stand.position.y = 0.51;
    solar.add(stand);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.08, 1.3), titanium);
    frame.position.y = 1.1;
    frame.rotation.x = 0.42;
    solar.add(frame);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.09, 1.18), solarCellMat);
    panel.position.y = 1.11;
    panel.rotation.x = 0.42;
    solar.add(panel);

    solar.position.set(sx, getGroundY(sx, sz) - 0.05, sz);
    solar.rotation.y = rot;
    b.addObstacle(`solar-${idx}`, solar);
  }

  // Gold-Foil Energy Pylon (with perch anchor on top!)
  const pylon1 = new THREE.Group();
  const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.85, 16), darkAlloy);
  pBody.position.y = 0.92;
  pylon1.add(pBody);
  const foilBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.38, 0.52, 16),
    metalMat(0xd4a438, 0.24),
  );
  foilBand.position.y = 0.72;
  pylon1.add(foilBand);
  const pCap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.16, 16), glowMat(0x9b6ef3, 1.1));
  pCap.position.y = 1.9;
  pylon1.add(pCap);
  const px = 0.4;
  const pz = 3.6;
  pylon1.position.set(px, getGroundY(px, pz) - 0.04, pz);
  const pylonBox = b.addObstacle('energy-pylon', pylon1);
  b.addAnchor('pylon-top', px, pylonBox.max.y, pz);

  // Basalt Lunar Crater Boulders
  for (const [i, [x, z, s]] of (
    [
      [5.4, -0.4, 1.05],
      [-2.4, 4.9, 0.95],
      [1.4, -5.5, 1.1],
      [-5.6, -1.5, 0.88],
      [4.5, 4.3, 0.95],
      [-4.6, 3.8, 0.9],
    ] as [number, number, number][]
  ).entries()) {
    const r = createRock(s, 0x6c727e);
    r.position.set(x, getGroundY(x, z) - 0.08, z);
    b.addObstacle(`moon-rock-${i}`, r);
  }

  // Dense Lunar Station Wimmelbild cover modules
  const cargo1 = createSpaceCargoPod(0.95);
  cargo1.position.set(1.6, getGroundY(1.6, 0.4) - 0.04, 0.4);
  cargo1.rotation.y = 0.4;
  b.addObstacle('space-cargo-1', cargo1);

  const cargo2 = createSpaceCargoPod(0.9);
  cargo2.position.set(-2.9, getGroundY(-2.9, 2.5) - 0.04, 2.5);
  cargo2.rotation.y = -0.6;
  b.addObstacle('space-cargo-2', cargo2);

  const fuel = createSpaceFuelTanks(0.98);
  fuel.position.set(4.1, getGroundY(4.1, -1.6) - 0.04, -1.6);
  fuel.rotation.y = -0.35;
  b.addObstacle('space-fuel-tanks', fuel);

  // Connected titanium lunar walkway linking Bio-Dome Airlock -> Launchpad -> Radar Tower, Solar Array & Energy Pylon!
  const lunarWalkway = createConnectedPath(
    [
      [
        [-1.55, 0.25],
        [-0.35, 1.05],
        [1.55, 1.95],
        [2.75, 2.3],
      ],
      [
        [-0.35, 1.05],
        [1.1, -0.8],
        [2.9, -2.5],
      ],
      [
        [-0.35, 1.05],
        [-2.4, 1.15],
        [-4.2, 1.35],
      ],
      [
        [-0.35, 1.05],
        [0.15, 2.35],
        [0.4, 3.15],
      ],
    ],
    getGroundY,
    { style: 'lunar_walkway', width: 0.9, tint: 0x9aa4b2, borderTint: 0x38bdf8 },
  );
  b.addGround(lunarWalkway);

  // Functional Rocket Exhaust Blast Deflector positioned directly beside the Launchpad shielding Cargo & Bio-Dome!
  const blastDeflector = createStoneWallSegment(1.95, 0.92);
  blastDeflector.position.set(1.92, getGroundY(1.92, 1.25) - 0.04, 1.25);
  blastDeflector.rotation.y = 0.72;
  b.addObstacle('space-blast-deflector', blastDeflector);

  // Illuminated lunar corridor beacons guiding astronauts along the walkways
  for (const [idx, [bx, bz, ry]] of (
    [
      [-0.95, 0.95, -0.6],
      [1.35, 2.55, 2.1],
      [1.85, -1.55, -2.4],
    ] as [number, number, number][]
  ).entries()) {
    const beacon = createPathLantern(0x38bdf8, 'tech');
    beacon.position.set(bx, getGroundY(bx, bz) - 0.04, bz);
    beacon.rotation.y = ry;
    b.addObstacle(`space-beacon-${idx}`, beacon);
  }

  // Distant Photorealistic Banded Gas Giant (Saturn with translucent Cassini-division ice rings!)
  const planet = new THREE.Group();
  const saturnTex = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#7c6a56');
    g.addColorStop(0.16, '#c9ab82');
    g.addColorStop(0.32, '#e8cfa6');
    g.addColorStop(0.46, '#b88f64');
    g.addColorStop(0.58, '#eddcb8');
    g.addColorStop(0.74, '#c49d72');
    g.addColorStop(0.88, '#9c7e5e');
    g.addColorStop(1.0, '#6b5b49');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,248,225,0.12)' : 'rgba(92,62,38,0.1)';
      ctx.fillRect(0, y, 512, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(3.6, 36, 26),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: saturnTex ?? null,
      roughness: 0.72,
      metalness: 0.04,
      emissive: 0x3b2a18,
      emissiveIntensity: 0.25,
    }),
  );
  planet.add(sphere);

  // Inner bright B-ring + Cassini gap + outer translucent A-ring
  const ringInner = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 5.55, 64),
    new THREE.MeshStandardMaterial({
      color: 0xebd8b8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.76,
      roughness: 0.65,
      emissive: 0x453520,
      emissiveIntensity: 0.22,
    }),
  );
  ringInner.rotation.x = Math.PI * 0.38;
  ringInner.rotation.y = 0.3;
  const ringOuter = new THREE.Mesh(
    new THREE.RingGeometry(5.78, 6.85, 64),
    new THREE.MeshStandardMaterial({
      color: 0xcab696,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.52,
      roughness: 0.7,
    }),
  );
  ringOuter.rotation.x = Math.PI * 0.38;
  ringOuter.rotation.y = 0.3;
  planet.add(ringInner, ringOuter);
  planet.position.set(-23, 15.5, -34);
  b.group.add(planet);

  // Dramatic Apollo-style Glowing Blue-and-Green Earthrise with painted continents, clouds & cyan atmosphere!
  const earth = new THREE.Group();
  const earthTex = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const ocean = ctx.createLinearGradient(0, 0, 0, 256);
    ocean.addColorStop(0, '#dbeafe');
    ocean.addColorStop(0.12, '#0c4a8a');
    ocean.addColorStop(0.5, '#0369a1');
    ocean.addColorStop(0.88, '#0c4a8a');
    ocean.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 512, 256);
    // Stylized photographic continents (emerald, savanna ochre, Sahara gold)
    const blobs: [number, number, number, number, string][] = [
      [130, 105, 58, 36, '#3f8a48'],
      [155, 145, 42, 34, '#c29b56'],
      [280, 92, 74, 38, '#4a8f4c'],
      [310, 128, 52, 42, '#5a944a'],
      [365, 165, 38, 22, '#b88c4a'],
      [88, 168, 34, 24, '#3e7c44'],
    ];
    for (const [cx, cy, rx, ry, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Swirling bright white cloud ribbons
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.ellipse(
        (i * 73) % 512,
        36 + ((i * 47) % 184),
        34 + (i % 4) * 16,
        7 + (i % 3) * 4,
        (i % 2 === 0 ? 1 : -1) * 0.18,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const earthSphere = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 40, 28),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: earthTex ?? null,
      roughness: 0.45,
      metalness: 0.08,
      emissive: 0x0a2e52,
      emissiveIntensity: 0.36,
    }),
  );
  earth.add(earthSphere);
  const earthHalo = new THREE.Mesh(
    new THREE.SphereGeometry(4.74, 32, 22),
    new THREE.MeshBasicMaterial({
      color: 0x60c8ff,
      transparent: true,
      opacity: 0.22,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  earth.add(earthHalo);
  earth.position.set(22, 16.5, -34);
  b.group.add(earth);

  // Distant scattered lunar boulders across the crater plain
  for (const [bx, bz, bs] of [
    [-13.5, -9.5, 1.4],
    [14.2, -10.5, 1.65],
    [-16.5, 8.2, 1.3],
    [15.8, 11.4, 1.5],
    [-6.2, -15.5, 1.8],
    [8.5, -18.2, 1.35],
    [19.5, -2.5, 1.6],
    [-20.0, -1.8, 1.5],
  ] as [number, number, number][]) {
    const boulder = createRock(bs, 0x737b88);
    boulder.position.set(bx, getGroundY(bx, bz) - 0.14, bz);
    b.addDecorOnly(boulder);
  }

  // Orbiting Reconnaissance Satellite
  const satPivot = new THREE.Group();
  satPivot.position.y = 5.4;
  const sat = new THREE.Group();
  const satCore = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), metalMat(0xd4a438, 0.24));
  sat.add(satCore);
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.44), solarCellMat);
  wingL.position.x = -0.84;
  const wingR = wingL.clone();
  wingR.position.x = 0.84;
  sat.add(wingL, wingR);
  sat.position.set(9.4, 0, 0);
  upgradePropWithScannedGltf('orbital_satellite', sat, 2.4, 0, 0, true);
  satPivot.add(sat);
  b.group.add(satPivot);

  // Crisp Deep-Space Starfield above the lunar horizon
  const starPositions: number[] = [];
  for (let i = 0; i < 280; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 280);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = 46 + (i % 7) * 4;
    starPositions.push(
      rad * Math.sin(phi) * Math.cos(theta),
      Math.abs(rad * Math.cos(phi)) + 2,
      rad * Math.sin(phi) * Math.sin(theta),
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starPts = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xf4f7ff, size: 0.28, transparent: true, opacity: 0.92 }),
  );
  b.group.add(starPts);

  const lunarStones = createInstancedPebbles({
    count: 220,
    minRadius: 1.0,
    maxRadius: 16.5,
    getGroundY,
    obstacles: b.obstacles,
    colorA: 0x5c6472,
    colorB: 0x9ca6b6,
    seed: 401,
  });
  b.group.add(lunarStones);

  return {
    id: 'space',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: playAreaRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      dishPivot.rotation.y += dt * 0.78;
      // Gently sweep the scanned radar dish assembly across the lunar sky
      radarTower.rotation.y = Math.sin(elapsed * 0.48) * 0.65;
      satPivot.rotation.y += dt * 0.4;
      core.rotation.y += dt * 1.2;
      core.position.y = 1.32 + Math.sin(elapsed * 2.2) * 0.1;
      planet.rotation.y += dt * 0.06;
      earth.rotation.y += dt * 0.03;
    },
  };
}
