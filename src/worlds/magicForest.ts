import * as THREE from 'three';
import { createWispyCloudLayer } from '../graphics/atmosphere';
import {
  createInstancedBushes,
  createInstancedFerns,
  createInstancedGrass,
  createInstancedPebbles,
  createInstancedWildflowers,
  createShoreReedCluster,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createStoneWallSegment,
  createTimberFenceSegment,
  createTreeStump,
  createWoodenCrateStack,
  createWoodshed,
} from './shared/clutterProps';
import {
  createDistantTreeRing,
  createOakTree,
  createPineTree,
  createRock,
  createWideLandscapeTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import {
  glassMat,
  glowMat,
  pbrSurfaceMat,
  plushMat,
} from './shared/materials';

function createRealisticMushroom(scale = 1, capColor = 0xb83228): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.36, 1.38, 18),
    plushMat(0xe8dec6, 0xfff8e7, 0.86),
  );
  stem.position.y = 0.68;
  g.add(stem);

  // Underside gills
  const gills = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.25, 0.14, 24),
    pbrSurfaceMat('fabric', { tint: 0xd8ccb0, normalScale: 1.2 }),
  );
  gills.position.y = 1.22;
  g.add(gills);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    plushMat(capColor, 0xffe0d6, 0.74),
  );
  cap.position.y = 1.18;
  g.add(cap);

  // Subtle natural cream velum spots
  const dotMat = plushMat(0xf4eee0, 0xffffff, 0.9);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), dotMat);
    dot.scale.set(1.1, 0.45, 1.1);
    dot.position.set(Math.cos(a) * 0.64, 1.66, Math.sin(a) * 0.64);
    dot.lookAt(0, 1.18, 0);
    g.add(dot);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildMagicForestWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Full-horizon mossy fairy-tale forest clearing sloping into surrounding woodland hills (no ocean!)
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'forest_valley',
    playRadius: playAreaRadius,
    surface: 'grass',
    innerColor: 0x5c844c,
    midColor: 0x3b6334,
    outerColor: 0x244226,
    hillAmp: 0.24,
    seed: 4.1,
    span: 122,
    repeat: [26, 26],
  });
  b.addGround(terrain);

  // Clear woodland brook meandering through the clearing into a shimmering forest pond
  const brookMat = glassMat(0x288c94, 0.84, 0.08);
  for (let i = -9; i <= 7; i++) {
    const bx = Math.sin(i * 0.45) * 1.45;
    const bz = i * 1.18;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 18), brookMat);
    seg.position.set(bx, getGroundY(bx, bz) + 0.015, bz);
    b.addGround(seg);
  }
  const fPondX = Math.sin(8 * 0.45) * 1.45;
  const fPondZ = 8.4;
  const fPond = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.08, 28), brookMat);
  fPond.position.set(fPondX, getGroundY(fPondX, fPondZ) + 0.02, fPondZ);
  b.addGround(fPond);

  // Timber arched footbridge
  const timber = pbrSurfaceMat('wood', { tint: 0x7c593c, normalScale: 1.4 });
  const bridge = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const archY = 0.26 - Math.abs(i) * 0.045;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 1.35), timber);
    plank.position.set(i * 0.36, archY, 0);
    bridge.add(plank);
  }
  bridge.position.set(0.3, getGroundY(0.3, 1.1), 1.1);
  b.addDecorOnly(bridge);

  // Ancient Gnarled Woodland Treehouse with roots, balcony, ladder & fairy lanterns
  const treehouse = new THREE.Group();
  const barkMat = pbrSurfaceMat('bark', { tint: 0x6b503b, normalScale: 1.6 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.56, 2.95, 18), barkMat);
  trunk.position.y = 1.48;
  treehouse.add(trunk);

  // Spreading gnarled surface roots gripping the forest floor
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 + 0.3;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.15, 0.55, Math.sin(a) * 1.15),
      new THREE.Vector3(Math.cos(a) * 1.75, 0.16, Math.sin(a) * 1.75),
      new THREE.Vector3(Math.cos(a) * 2.15, -0.08, Math.sin(a) * 2.15),
    ]);
    treehouse.add(new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 10, 0.14, 8, false), barkMat));
  }

  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 18), timber);
  door.rotation.x = Math.PI / 2;
  door.position.set(0, 0.68, 1.34);
  treehouse.add(door);

  // Timber balcony & small wooden ladder
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.65), timber);
  balcony.position.set(0.45, 1.5, 1.38);
  treehouse.add(balcony);
  for (const lx of [-0.14, 0.14]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.52, 6), timber);
    rail.position.set(0.85 + lx, 0.78, 1.62);
    rail.rotation.x = -0.18;
    treehouse.add(rail);
  }
  for (let r = 0; r < 5; r++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), timber);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0.85, 0.28 + r * 0.27, 1.7 - r * 0.05);
    treehouse.add(rung);
  }

  const warmWin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), glowMat(0xffd97d, 1.6));
  warmWin.position.set(0.66, 1.92, 1.08);
  treehouse.add(warmWin);

  // Hanging warm fairy lantern + PointLight
  const fairyLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), glowMat(0xffd275, 1.9));
  fairyLamp.position.set(-0.2, 1.48, 1.64);
  treehouse.add(fairyLamp);
  const treeLight = new THREE.PointLight(0xffcf70, 2.0, 6.8, 2);
  treeLight.position.set(0.2, 1.75, 1.75);
  treehouse.add(treeLight);

  const foliage = pbrSurfaceMat('foliage', { tint: 0x42723c, normalScale: 1.5 });
  const roof1 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 14), foliage);
  roof1.scale.set(1.15, 0.78, 1.15);
  roof1.position.y = 3.55;
  treehouse.add(roof1);

  const roof2 = new THREE.Mesh(new THREE.SphereGeometry(1.45, 18, 12), foliage);
  roof2.position.y = 4.55;
  treehouse.add(roof2);

  treehouse.position.set(-1.6, getGroundY(-1.6, -3.4) - 0.1, -3.4);
  b.addObstacle('fairy-treehouse', treehouse, 0.35);

  // Realistic Forest Mushrooms
  const m1 = createRealisticMushroom(1.15, 0xb83228);
  m1.position.set(3.6, getGroundY(3.6, -2.5) - 0.06, -2.5);
  const mush1Box = b.addObstacle('giant-mushroom-1', m1, 0.18);
  b.addAnchor('mushroom-cap', 3.6, mush1Box.max.y, -2.5);

  const m2 = createRealisticMushroom(0.88, 0x8a4a6e);
  m2.position.set(-4.3, getGroundY(-4.3, 1.4) - 0.06, 1.4);
  b.addObstacle('giant-mushroom-2', m2, 0.14);

  const m3 = createRealisticMushroom(0.75, 0xa8523a);
  m3.position.set(4.5, getGroundY(4.5, 2.2) - 0.06, 2.2);
  b.addObstacle('giant-mushroom-3', m3, 0.12);

  // Refractive Quartz Crystal Cluster with cool turquoise PointLight
  const crystals = new THREE.Group();
  const cMat = glassMat(0x52c4e0, 0.78, 0.08);
  for (let i = 0; i < 4; i++) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.26 - i * 0.03, 1.38 - i * 0.18, 6), cMat);
    shard.position.set(Math.cos(i * 1.6) * 0.34, 0.56, Math.sin(i * 1.6) * 0.34);
    shard.rotation.z = (i - 1.5) * 0.22;
    crystals.add(shard);
  }
  const crystalLight = new THREE.PointLight(0x4fd1e8, 1.8, 5.5, 2);
  crystalLight.position.set(0, 0.9, 0);
  crystals.add(crystalLight);
  crystals.position.set(2.6, getGroundY(2.6, 4.1) - 0.05, 4.1);
  b.addObstacle('crystal-cluster', crystals);

  // Mossy fallen bark log
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.2, 16), barkMat);
  log.rotation.z = Math.PI / 2;
  log.rotation.y = 0.4;
  log.position.set(-3.1, getGroundY(-3.1, 4.1) + 0.36, 4.1);
  b.addObstacle('mossy-log', log);

  // Forest Conifers & Oaks
  for (const [i, [x, z, s]] of (
    [
      [-5.5, -1.6, 1.1],
      [5.6, -0.4, 1.05],
      [1.8, -5.6, 1.15],
    ] as [number, number, number][]
  ).entries()) {
    const t = createPineTree(s, false, i === 1 ? 0x2f5e3e : 0x3b6e44);
    t.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`forest-pine-${i}`, t, 0.32);
  }

  for (const [i, [x, z, s]] of (
    [
      [-4.9, -4.4, 0.95],
      [4.4, -4.4, 0.92],
      [-1.4, 5.7, 0.86],
    ] as [number, number, number][]
  ).entries()) {
    const t = createOakTree(s, i % 2 === 0 ? 0x4c7c42 : 0x628c44);
    t.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`forest-oak-${i}`, t, 0.32);
  }

  const stone = createRock(0.95, 0x7c827a);
  stone.position.set(-1.5, getGroundY(-1.5, 2.3) - 0.06, 2.3);
  b.addObstacle('forest-stone', stone);

  // Dense Zauberwald Wimmelbild cover props
  const stump1 = createTreeStump(1.05);
  stump1.position.set(2.3, getGroundY(2.3, -0.3) - 0.04, -0.3);
  b.addObstacle('forest-stump-1', stump1);

  const stump2 = createTreeStump(0.92);
  stump2.position.set(-4.2, getGroundY(-4.2, -1.2) - 0.04, -1.2);
  b.addObstacle('forest-stump-2', stump2);

  const ruin = createStoneWallSegment(2.2, 0.96);
  ruin.position.set(1.8, getGroundY(1.8, -4.1) - 0.04, -4.1);
  ruin.rotation.y = 0.5;
  b.addObstacle('forest-ruin-wall', ruin);

  const woodshed = createWoodshed(0.9, false);
  woodshed.position.set(-4.5, getGroundY(-4.5, 3.2) - 0.04, 3.2);
  woodshed.rotation.y = 0.8;
  b.addObstacle('forest-woodshed', woodshed);

  const crates = createWoodenCrateStack(0.8);
  crates.position.set(3.2, getGroundY(3.2, 1.4) - 0.04, 1.4);
  crates.rotation.y = -0.3;
  b.addObstacle('forest-crates', crates);

  const fence = createTimberFenceSegment(2.1, false);
  fence.position.set(-0.2, getGroundY(-0.2, 4.7) - 0.04, 4.7);
  fence.rotation.y = 0.2;
  b.addObstacle('forest-fence', fence);

  for (const [i, [rx, rz]] of (
    [
      [4.9, 3.8],
      [-2.8, -4.8],
    ] as [number, number][]
  ).entries()) {
    const r = createRock(0.9, 0x767e78);
    r.position.set(rx, getGroundY(rx, rz) - 0.06, rz);
    b.addObstacle(`forest-boulder-${i}`, r);
  }

  // Subtle warm golden fireflies
  const fireflies: { mesh: THREE.Mesh; base: THREE.Vector3; phase: number }[] = [];
  const flyMat = glowMat(0xffe999, 2.0);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI * 2) / 14;
    const r = 2.5 + (i % 3) * 1.9;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), flyMat);
    const base = new THREE.Vector3(Math.cos(a) * r, 1.7 + (i % 4) * 0.6, Math.sin(a) * r);
    f.position.copy(base);
    b.group.add(f);
    fireflies.push({ mesh: f, base, phase: i * 0.9 });
  }

  const clouds = createWispyCloudLayer(5, 19, 36);
  b.group.add(clouds.group);

  const grassTufts = createInstancedGrass({
    count: 680,
    maxRadius: playAreaRadius * 1.25,
    getGroundY,
    obstacles: b.obstacles,
    baseColor: 0x386634,
    tipTint: 0x6c9c4e,
    scaleRange: [0.85, 1.55],
    seed: 301,
  });
  b.group.add(grassTufts.mesh);

  const pebbles = createInstancedPebbles({
    count: 130,
    minRadius: 0.6,
    maxRadius: playAreaRadius * 1.15,
    getGroundY,
    obstacles: b.obstacles,
    colorA: 0x626b64,
    colorB: 0x9aa498,
    seed: 302,
  });
  b.group.add(pebbles);

  // Tier-2 woodland flora: dense ferns, mossy bushes, wildflowers & brook reeds
  b.group.add(
    createInstancedFerns({
      count: 120,
      maxRadius: playAreaRadius * 1.25,
      getGroundY,
      obstacles: b.obstacles,
      colorA: 0x2a5a30,
      colorB: 0x528a44,
      seed: 303,
    }),
  );
  b.group.add(
    createInstancedBushes({
      count: 38,
      maxRadius: playAreaRadius * 1.25,
      getGroundY,
      obstacles: b.obstacles,
      colorA: 0x2d5830,
      colorB: 0x4c7c3e,
      seed: 304,
    }),
  );
  b.group.add(
    createInstancedWildflowers({
      count: 140,
      maxRadius: playAreaRadius * 1.2,
      getGroundY,
      obstacles: b.obstacles,
      palette: [0xc4b5fd, 0xf9a8d4, 0xfef08a, 0x99f6e4],
      seed: 305,
    }),
  );
  for (const [rx, rz] of [
    [1.3, 2.5],
    [-0.9, -1.6],
    [1.1, -3.5],
    [-0.5, 4.5],
  ] as [number, number][]) {
    const reed = createShoreReedCluster(1.0);
    reed.position.set(rx, getGroundY(rx, rz) - 0.04, rz);
    b.addDecorOnly(reed);
  }

  // Deep surrounding fairy-tale forest stretching all the way to the misty horizon!
  b.group.add(
    createDistantTreeRing({
      count: 120,
      minRadius: 12.2,
      maxRadius: 44,
      getGroundY,
      style: 'pine',
      foliageColorA: 0x1e442c,
      foliageColorB: 0x35643c,
      seed: 311,
      filter: (x, z) => Math.abs(x - Math.sin(z * 0.38) * 1.45) > 2.2,
    }),
  );
  b.group.add(
    createDistantTreeRing({
      count: 60,
      minRadius: 11.4,
      maxRadius: 36,
      getGroundY,
      style: 'oak',
      foliageColorA: 0x2e5e32,
      foliageColorB: 0x4e8242,
      seed: 312,
      filter: (x, z) => Math.abs(x - Math.sin(z * 0.38) * 1.45) > 2.4,
    }),
  );

  return {
    id: 'forest',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: playAreaRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      clouds.update(dt);
      grassTufts.update(elapsed);
      for (const f of fireflies) {
        f.mesh.position.y = f.base.y + Math.sin(elapsed * 2.2 + f.phase) * 0.28;
        f.mesh.position.x = f.base.x + Math.cos(elapsed * 1.2 + f.phase) * 0.24;
      }
    },
  };
}
