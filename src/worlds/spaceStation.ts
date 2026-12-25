import * as THREE from 'three';
import { createInstancedPebbles } from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createSpaceCargoPod,
  createSpaceFuelTanks,
  createStoneWallSegment,
} from './shared/clutterProps';
import {
  createOrganicIslandTerrain,
  createRock,
  WorldSceneBuilder,
} from './shared/helpers';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
} from './shared/materials';

export function buildSpaceStationWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const islandRadius = 7.6;

  // Sculpted lunar regolith crater plateau
  const { mesh: terrain, getGroundY } = createOrganicIslandTerrain({
    radius: islandRadius,
    surface: 'regolith',
    innerColor: 0x9aa2ae,
    shoreColor: 0x6f7886,
    wetColor: 0x3b4250,
    hillAmp: 0.25,
    seed: 5.4,
    repeat: [9, 9],
  });
  b.addGround(terrain);

  // Titanium orbital docking collar ring
  const titanium = metalMat(0xc8d0da, 0.28);
  const darkAlloy = metalMat(0x3a4350, 0.36);

  const neonRing = new THREE.Mesh(
    new THREE.TorusGeometry(islandRadius + 0.35, 0.08, 12, 64),
    glowMat(0x52c4f0, 1.1),
  );
  neonRing.rotation.x = Math.PI / 2;
  neonRing.position.y = 0.22;
  b.addGround(neonRing);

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

  const blastWall = createStoneWallSegment(2.2, 0.9);
  blastWall.position.set(0.3, getGroundY(0.3, -4.2) - 0.04, -4.2);
  blastWall.rotation.y = 0.15;
  b.addObstacle('space-blast-wall', blastWall);

  // Distant Photorealistic Ringed Gas Giant
  const planet = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 32, 24),
    pbrSurfaceMat('sand', { tint: 0xd9a88a, normalScale: 0.4, roughness: 0.82 }),
  );
  planet.add(sphere);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.5, 5.2, 48),
    new THREE.MeshStandardMaterial({
      color: 0xd8c3a5,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      roughness: 0.75,
    }),
  );
  ring.rotation.x = Math.PI * 0.38;
  ring.rotation.y = 0.3;
  planet.add(ring);
  planet.position.set(-15, 9.8, -17);
  b.group.add(planet);

  // Glowing Blue-and-White Earthrise on the opposite horizon
  const earth = new THREE.Group();
  const earthSphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 28, 22),
    pbrSurfaceMat('foliage', { tint: 0x3b82c4, normalScale: 0.3, roughness: 0.62 }),
  );
  earth.add(earthSphere);
  const earthHalo = new THREE.Mesh(
    new THREE.SphereGeometry(2.26, 24, 18),
    glassMat(0x7dd3fc, 0.24, 0.08),
  );
  earth.add(earthHalo);
  earth.position.set(16, 10.5, -18);
  b.group.add(earth);

  // Orbiting Reconnaissance Satellite
  const satPivot = new THREE.Group();
  satPivot.position.y = 4.8;
  const sat = new THREE.Group();
  const satCore = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), metalMat(0xd4a438, 0.24));
  sat.add(satCore);
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.44), solarCellMat);
  wingL.position.x = -0.84;
  const wingR = wingL.clone();
  wingR.position.x = 0.84;
  sat.add(wingL, wingR);
  sat.position.set(8.8, 0, 0);
  satPivot.add(sat);
  b.group.add(satPivot);

  // Crisp Deep-Space Starfield
  const starPositions: number[] = [];
  for (let i = 0; i < 240; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 240);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = 36 + (i % 7) * 3;
    starPositions.push(
      rad * Math.sin(phi) * Math.cos(theta),
      Math.abs(rad * Math.cos(phi)) - 6,
      rad * Math.sin(phi) * Math.sin(theta),
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starPts = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xf4f7ff, size: 0.24, transparent: true, opacity: 0.9 }),
  );
  b.group.add(starPts);

  const lunarStones = createInstancedPebbles({
    count: 160,
    minRadius: 1.0,
    maxRadius: islandRadius * 0.96,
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
    playRadius: islandRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      dishPivot.rotation.y += dt * 0.78;
      satPivot.rotation.y += dt * 0.4;
      core.rotation.y += dt * 1.2;
      core.position.y = 1.32 + Math.sin(elapsed * 2.2) * 0.1;
      planet.rotation.y += dt * 0.06;
    },
  };
}
