import * as THREE from 'three';
import {
  createPhotorealWater,
  createWispyCloudLayer,
  WORLD_SKY_PRESETS,
} from '../graphics/atmosphere';
import {
  createCoastalFoamRing,
  createInstancedGrass,
  createInstancedPebbles,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createOakTree,
  createOrganicIslandTerrain,
  createPineTree,
  createRock,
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
  const islandRadius = 7.6;

  const { mesh: terrain, getGroundY } = createOrganicIslandTerrain({
    radius: islandRadius,
    surface: 'grass',
    innerColor: 0x5c844c,
    shoreColor: 0x6b6046,
    wetColor: 0x453e2e,
    hillAmp: 0.26,
    seed: 4.1,
    repeat: [10, 10],
  });
  b.addGround(terrain);

  const preset = WORLD_SKY_PRESETS.forest;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - preset.elevation),
    THREE.MathUtils.degToRad(preset.azimuth),
  );
  const water = createPhotorealWater(65, 0x0b4a4a, sunDir, -0.1);
  b.addGround(water.mesh);

  // Clear woodland brook following the terrain
  const brookMat = glassMat(0x288c94, 0.84, 0.08);
  for (let i = -5; i <= 5; i++) {
    const bx = Math.sin(i * 0.45) * 1.4;
    const bz = i * 1.15;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 18), brookMat);
    seg.position.set(bx, getGroundY(bx, bz) + 0.015, bz);
    b.addGround(seg);
  }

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

  // Ancient Gnarled Woodland Treehouse
  const treehouse = new THREE.Group();
  const barkMat = pbrSurfaceMat('bark', { tint: 0x6b503b, normalScale: 1.6 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.56, 2.95, 18), barkMat);
  trunk.position.y = 1.48;
  treehouse.add(trunk);

  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 18), timber);
  door.rotation.x = Math.PI / 2;
  door.position.set(0, 0.68, 1.34);
  treehouse.add(door);

  const warmWin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), glowMat(0xffd97d, 1.35));
  warmWin.position.set(0.66, 1.88, 1.08);
  treehouse.add(warmWin);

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

  // Refractive Quartz Crystal Cluster
  const crystals = new THREE.Group();
  const cMat = glassMat(0x52c4e0, 0.78, 0.08);
  for (let i = 0; i < 4; i++) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.26 - i * 0.03, 1.38 - i * 0.18, 6), cMat);
    shard.position.set(Math.cos(i * 1.6) * 0.34, 0.56, Math.sin(i * 1.6) * 0.34);
    shard.rotation.z = (i - 1.5) * 0.22;
    crystals.add(shard);
  }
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
    count: 600,
    maxRadius: islandRadius * 0.82,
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
    maxRadius: islandRadius * 0.98,
    getGroundY,
    obstacles: b.obstacles,
    colorA: 0x626b64,
    colorB: 0x9aa498,
    seed: 302,
  });
  b.group.add(pebbles);

  const foam = createCoastalFoamRing(islandRadius, 4.1, -0.07);
  b.group.add(foam.mesh);

  return {
    id: 'forest',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: islandRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      water.update(dt);
      clouds.update(dt);
      grassTufts.update(elapsed);
      foam.update(elapsed);
      for (const f of fireflies) {
        f.mesh.position.y = f.base.y + Math.sin(elapsed * 2.2 + f.phase) * 0.28;
        f.mesh.position.x = f.base.x + Math.cos(elapsed * 1.2 + f.phase) * 0.24;
      }
    },
  };
}
