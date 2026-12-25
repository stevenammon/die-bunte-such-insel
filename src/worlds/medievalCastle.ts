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
  createBarrel,
  createOakTree,
  createOrganicIslandTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import { metalMat, pbrSurfaceMat } from './shared/materials';

export function buildMedievalCastleWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const islandRadius = 7.6;

  // Rolling green castle meadow sloping into the reflective moat
  const { mesh: terrain, getGroundY } = createOrganicIslandTerrain({
    radius: islandRadius,
    surface: 'grass',
    innerColor: 0x7c9c60,
    shoreColor: 0x8e8b7e,
    wetColor: 0x56554e,
    hillAmp: 0.18,
    seed: 7.9,
    repeat: [9, 9],
  });
  b.addGround(terrain);

  const preset = WORLD_SKY_PRESETS.castle;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - preset.elevation),
    THREE.MathUtils.degToRad(preset.azimuth),
  );
  const moat = createPhotorealWater(65, 0x104c68, sunDir, -0.09);
  b.addGround(moat.mesh);

  // High-density terrain-conforming weathered cobblestone courtyard
  const courtGeo = new THREE.PlaneGeometry(9.6, 9.6, 40, 40);
  courtGeo.rotateX(-Math.PI / 2);
  const cPos = courtGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const lx = cPos.getX(i);
    const lz = cPos.getZ(i);
    const dist = Math.hypot(lx, lz);
    const cx = lx;
    const cz = lz + 0.5;
    const baseY = getGroundY(cx, cz);
    cPos.setY(i, baseY + (dist <= 4.55 ? 0.025 : -0.14));
  }
  courtGeo.computeVertexNormals();
  const courtyard = new THREE.Mesh(
    courtGeo,
    pbrSurfaceMat('cobble', { tint: 0xcbc7be, normalScale: 1.4, repeat: [6, 6] }),
  );
  courtyard.position.set(0, 0, 0.5);
  b.addGround(courtyard);

  // Heavy Timber Drawbridge over the moat
  const timber = pbrSurfaceMat('wood', { tint: 0x755236, normalScale: 1.5 });
  const drawbridge = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 3.25), timber);
  drawbridge.position.set(0, 0.34, 7.2);
  b.addDecorOnly(drawbridge);

  // Authentic Ashlar Stone Medieval Castle Keep
  const castle = new THREE.Group();
  const stoneMat = pbrSurfaceMat('stone', { tint: 0xd4cfc4, normalScale: 1.6, repeat: [4, 3] });
  const darkStone = pbrSurfaceMat('stone', { tint: 0xa6a298, normalScale: 1.6, repeat: [2, 2] });
  const ironMat = metalMat(0x2a3038, 0.4);

  const mainKeep = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.75, 2.45), stoneMat);
  mainKeep.position.y = 1.37;
  castle.add(mainKeep);

  // Recessed timber portcullis gate + iron grille
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.38, 0.16), timber);
  gate.position.set(0, 0.69, 1.22);
  castle.add(gate);

  const flags: THREE.Mesh[] = [];
  const towerCorners: [number, number, number][] = [
    [-1.72, -1.22, 0x2c4b75],
    [1.72, -1.22, 0x8f2c24],
    [-1.72, 1.22, 0x8f2c24],
    [1.72, 1.22, 0x2c4b75],
  ];
  const flagFabric = pbrSurfaceMat('fabric', {
    tint: 0xd4a438,
    normalScale: 1.1,
    side: THREE.DoubleSide,
  });

  towerCorners.forEach(([tx, tz, roofCol]) => {
    const tCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 3.35, 20), stoneMat);
    tCyl.position.set(tx, 1.68, tz);
    castle.add(tCyl);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.84, 1.38, 20),
      pbrSurfaceMat('shingles', { tint: roofCol, normalScale: 1.4 }),
    );
    roof.position.set(tx, 3.96, tz);
    castle.add(roof);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), ironMat);
    pole.position.set(tx, 4.95, tz);
    castle.add(pole);

    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.28), flagFabric);
    flag.position.set(tx + 0.3, 5.15, tz);
    castle.add(flag);
    flags.push(flag);
  });

  // Stone battlements
  for (let i = -3; i <= 3; i += 2) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.26), darkStone);
    merlon.position.set(i * 0.42, 2.9, 1.12);
    castle.add(merlon);
  }

  castle.position.set(0, getGroundY(0, -3.2) - 0.08, -3.2);
  b.addObstacle('castle-keep', castle, 0.18);

  // Woven Canvas Medieval Tournament Pavilion
  const tent = new THREE.Group();
  const tentBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.25, 1.3, 20),
    pbrSurfaceMat('fabric', { tint: 0xebe0c8, normalScale: 1.2 }),
  );
  tentBase.position.y = 0.65;
  tent.add(tentBase);
  const tentRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 1.18, 20),
    pbrSurfaceMat('fabric', { tint: 0x9c2824, normalScale: 1.2 }),
  );
  tentRoof.position.y = 1.88;
  tent.add(tentRoof);
  tent.position.set(-4.3, getGroundY(-4.3, 0.8) - 0.06, 0.8);
  b.addObstacle('tournament-tent', tent);

  // Stone Courtyard Well with timber shingle roof
  const well = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.78, 0.72, 20), darkStone);
  rim.position.y = 0.36;
  well.add(rim);
  for (const px of [-0.55, 0.55]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.12, 10), timber);
    p.position.set(px, 1.16, 0);
    well.add(p);
  }
  const wellRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.96, 0.68, 4),
    pbrSurfaceMat('shingles', { tint: 0x8f4d32, normalScale: 1.3 }),
  );
  wellRoof.position.y = 1.94;
  wellRoof.rotation.y = Math.PI / 4;
  well.add(wellRoof);
  well.position.set(3.4, getGroundY(3.4, 2.0) - 0.05, 2.0);
  b.addObstacle('courtyard-well', well);

  // Carved Stone Royal Pedestal in courtyard (for the Crown)
  const pedX = 0;
  const pedZ = 1.25;
  const pedY = getGroundY(pedX, pedZ);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.05, 18), stoneMat);
  pedestal.position.set(pedX, pedY + 0.5, pedZ);
  const pedBox = b.addObstacle('royal-pedestal', pedestal);
  b.addAnchor('royal-pedestal-top', pedX, pedBox.max.y, pedZ);

  // Woven Straw Archery Target Stand
  const archery = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 1.12, 10), timber);
  stand.position.y = 0.56;
  archery.add(stand);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24),
    pbrSurfaceMat('fabric', { tint: 0xe6d4a8, normalScale: 1.3 }),
  );
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 1.16;
  archery.add(disc);
  const bull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.16, 20),
    pbrSurfaceMat('fabric', { tint: 0xa82824, normalScale: 1.0 }),
  );
  bull.rotation.x = Math.PI / 2;
  bull.position.y = 1.16;
  archery.add(bull);
  archery.position.set(4.5, getGroundY(4.5, -1.2) - 0.05, -1.2);
  archery.rotation.y = -0.6;
  b.addObstacle('archery-target', archery);

  const barrel = createBarrel(1.0);
  barrel.position.set(-3.1, getGroundY(-3.1, 3.6) - 0.04, 3.6);
  b.addObstacle('castle-barrel', barrel);

  for (const [i, [x, z, s]] of (
    [
      [-5.5, -2.5, 1.0],
      [5.5, -3.4, 1.0],
      [5.3, 3.4, 0.85],
      [-4.8, 4.3, 0.85],
    ] as [number, number, number][]
  ).entries()) {
    const t = createOakTree(s, i % 2 === 0 ? 0x528240 : 0x427038);
    t.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`castle-tree-${i}`, t, 0.34);
  }

  const clouds = createWispyCloudLayer(6, 18, 36);
  b.group.add(clouds.group);

  const grassTufts = createInstancedGrass({
    count: 380,
    maxRadius: islandRadius * 0.85,
    getGroundY,
    obstacles: b.obstacles,
    baseColor: 0x4b7438,
    tipTint: 0x7c9c50,
    seed: 601,
    filter: (x, z) => Math.hypot(x, z - 0.5) > 4.65,
  });
  b.group.add(grassTufts.mesh);

  const pebbles = createInstancedPebbles({
    count: 110,
    minRadius: islandRadius * 0.78,
    maxRadius: islandRadius * 1.02,
    getGroundY,
    obstacles: b.obstacles,
    seed: 602,
  });
  b.group.add(pebbles);

  const foam = createCoastalFoamRing(islandRadius, 7.9, -0.065);
  b.group.add(foam.mesh);

  return {
    id: 'castle',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: islandRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      flags.forEach((f, idx) => {
        f.rotation.y = Math.sin(elapsed * 3.8 + idx) * 0.22;
      });
      moat.update(dt);
      clouds.update(dt);
      grassTufts.update(elapsed);
      foam.update(elapsed);
    },
  };
}
