import * as THREE from 'three';
import {
  createPhotorealWater,
  createWispyCloudLayer,
  WORLD_SKY_PRESETS,
} from '../graphics/atmosphere';
import {
  createInstancedBushes,
  createInstancedGrass,
  createInstancedPebbles,
  createInstancedWildflowers,
  createShoreReedCluster,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import { enhanceWeatheringMaterial } from '../graphics/realisticShaders';
import {
  createBeveledBoxGeo,
  createHaystack,
  createMarketStall,
  createMedievalCart,
  createStoneWallSegment,
  createWoodenCrateStack,
} from './shared/clutterProps';
import {
  createBuntingLine,
  createCampfireVignette,
  createConnectedPath,
  createPathLantern,
} from './shared/storyVignettes';
import {
  createBarrel,
  createDistantTreeRing,
  createOakTree,
  createSoftGroundPatch,
  createWideLandscapeTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import { glowMat, metalMat, pbrSurfaceMat } from './shared/materials';
import { upgradePropWithScannedGltf } from './shared/propAssets';

export function buildMedievalCastleWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Full-horizon rolling green countryside with a true carved castle moat & winding village road!
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'castle_hills',
    playRadius: playAreaRadius,
    surface: 'grass',
    innerColor: 0x7c9c60,
    midColor: 0x94aa5e,
    outerColor: 0x4c723a,
    hillAmp: 0.16,
    seed: 7.9,
    span: 124,
    repeat: [26, 26],
  });
  b.addGround(terrain);

  const preset = WORLD_SKY_PRESETS.castle;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - preset.elevation),
    THREE.MathUtils.degToRad(preset.azimuth),
  );
  // Bounded reflective moat water (radius 11.4 fills only the carved moat ring between r=7.6 and r=10.8!)
  const moat = createPhotorealWater(11.4, 0x14536e, sunDir, -0.05);
  b.addGround(moat.mesh);

  // Soft-feathered cobblestone courtyard melting seamlessly into castle meadow
  const courtyard = createSoftGroundPatch({
    centerX: 0,
    centerZ: 0.5,
    size: 9.6,
    surface: 'cobble',
    tint: 0xcbc7be,
    repeat: [6, 6],
    getGroundY,
    seed: 7.4,
  });
  b.addGround(courtyard);

  // Heavy Timber Drawbridge spanning the moat from castle courtyard to the mainland village road
  const timber = pbrSurfaceMat('wood', { tint: 0x755236, normalScale: 1.5 });
  const ironMat = metalMat(0x2a3038, 0.4);
  const drawbridge = new THREE.Group();
  drawbridge.add(new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 4.4), timber));
  for (const s of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 4.45), timber);
    beam.position.set(s * 1.08, 0.09, 0);
    drawbridge.add(beam);
    // Iron drawbridge chain slanting up toward gatehouse
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6), ironMat);
    chain.position.set(s * 1.0, 0.96, -1.25);
    chain.rotation.x = 0.62;
    drawbridge.add(chain);
  }
  drawbridge.position.set(0, 0.42, 9.15);
  b.addDecorOnly(drawbridge);

  // Authentic Ashlar Stone Medieval Castle Keep with weathered moss, beveled walls & portcullis
  const castle = new THREE.Group();
  const stoneMat = pbrSurfaceMat('stone', {
    tint: 0xd8d2c6,
    normalScale: 1.7,
    repeat: [4, 3],
  }).clone();
  enhanceWeatheringMaterial(stoneMat, { mode: 'moss', strength: 0.34, color: 0x4b6a3a });
  const darkStone = pbrSurfaceMat('stone', { tint: 0xa6a298, normalScale: 1.65, repeat: [2, 2] });

  const mainKeep = new THREE.Mesh(createBeveledBoxGeo(3.45, 2.75, 2.45, 0.06), stoneMat);
  mainKeep.position.y = 1.37;
  castle.add(mainKeep);

  // Recessed timber gate + wrought-iron portcullis bars + stone arch surround
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.52, 0.14), darkStone);
  gateFrame.position.set(0, 0.76, 1.2);
  castle.add(gateFrame);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.38, 0.16), timber);
  gate.position.set(0, 0.69, 1.22);
  castle.add(gate);
  for (const bx of [-0.32, -0.11, 0.11, 0.32]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.36, 6), ironMat);
    bar.position.set(bx, 0.69, 1.32);
    castle.add(bar);
  }
  for (const by of [0.36, 0.72, 1.08]) {
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 6), ironMat);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, by, 1.32);
    castle.add(hbar);
  }

  // Flaming wall sconce torches flanking the castle gate + warm flickering PointLight
  const flameMat = glowMat(0xff9b38, 2.0);
  for (const s of [-1, 1]) {
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.36, 6), ironMat);
    bracket.position.set(s * 0.88, 1.24, 1.32);
    bracket.rotation.x = 0.25;
    castle.add(bracket);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), flameMat);
    flame.position.set(s * 0.88, 1.48, 1.38);
    castle.add(flame);
  }
  const gateLight = new THREE.PointLight(0xffa44a, 2.2, 7.2, 2);
  gateLight.position.set(0, 1.55, 1.85);
  castle.add(gateLight);

  // Dark arrow-slit windows along upper keep wall
  const slitMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.9 });
  for (const sx of [-0.95, 0, 0.95]) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.06), slitMat);
    slit.position.set(sx, 2.08, 1.24);
    castle.add(slit);
  }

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
  upgradePropWithScannedGltf('castle_keep', castle, 5.75, 0, 0);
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
  upgradePropWithScannedGltf('stone_well', well, 2.25, 0.35, 0);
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

  // Dense Medieval Wimmelbild cover props (market stall, cart, haystacks, stone wall, crates)
  const stall = createMarketStall(0x2b507c);
  stall.position.set(2.8, getGroundY(2.8, -1.2) - 0.04, -1.2);
  stall.rotation.y = -0.65;
  b.addObstacle('castle-market-stall', stall);

  const cart = createMedievalCart(0.95);
  cart.position.set(-2.3, getGroundY(-2.3, 1.9) - 0.04, 1.9);
  cart.rotation.y = 0.55;
  b.addObstacle('castle-cart', cart);

  const hay1 = createHaystack(0.95);
  hay1.position.set(-3.8, getGroundY(-3.8, -1.4) - 0.04, -1.4);
  b.addObstacle('castle-haystack-1', hay1);

  const hay2 = createHaystack(0.82);
  hay2.position.set(4.2, getGroundY(4.2, 3.3) - 0.04, 3.3);
  b.addObstacle('castle-haystack-2', hay2);

  const crates = createWoodenCrateStack(0.84);
  crates.position.set(1.8, getGroundY(1.8, 3.8) - 0.04, 3.8);
  crates.rotation.y = 0.3;
  b.addObstacle('castle-crates', crates);

  // Connected cobblestone Royal Avenue leading directly from Drawbridge -> Royal Pedestal -> Castle Portcullis + branches!
  b.addGround(
    createConnectedPath(
      [
        [
          [0, 7.1],
          [0, 4.4],
          [0, 1.25],
          [0, -1.7],
        ],
        [
          [0, 2.2],
          [1.6, 2.0],
          [2.9, 1.9],
        ],
        [
          [0, 0.2],
          [1.4, -0.4],
          [2.3, -0.9],
        ],
        [
          [0, 0.8],
          [-1.8, 0.9],
          [-3.2, 0.85],
        ],
      ],
      getGroundY,
      { style: 'cobble', width: 1.05, tint: 0xd0c8b8 },
    ),
  );

  // Functional Gatehouse Parapet Walls flanking the drawbridge entrance symmetrically (protecting the moat edge!)
  for (const [side, id] of [
    [-1, 'castle-gate-wall-left'],
    [1, 'castle-gate-wall-right'],
  ] as [number, string][]) {
    const guardWall = createStoneWallSegment(2.1, 0.95);
    guardWall.position.set(side * 2.35, getGroundY(side * 2.35, 6.25) - 0.04, 6.25);
    guardWall.rotation.y = -side * 0.28;
    b.addObstacle(id, guardWall);
  }

  // Iron Gatehouse Lanterns welcoming travelers off the drawbridge
  for (const [idx, sx] of [-1.25, 1.25].entries()) {
    const lantern = createPathLantern(0xffb85c, 'iron');
    lantern.position.set(sx, getGroundY(sx, 6.4) - 0.03, 6.4);
    lantern.rotation.y = sx < 0 ? 0.2 : Math.PI - 0.2;
    b.addObstacle(`castle-gate-lantern-${idx}`, lantern);
  }

  // Crackling Knight Campfire & stew cauldron beside the Tournament Pavilion
  const knightFire = createCampfireVignette(true);
  knightFire.group.position.set(-2.9, getGroundY(-2.9, 0.2) - 0.03, 0.2);
  b.addObstacle('castle-campfire', knightFire.group);

  // Festive Medieval Tournament Bunting stretched from Castle Keep turrets to Tent & Market Stall
  b.addDecorOnly(
    createBuntingLine(
      [-1.7, getGroundY(0, -3.2) + 3.1, -2.0],
      [-4.1, getGroundY(-4.3, 0.8) + 2.2, 0.8],
      [0xdc2626, 0xfacc15, 0x2563eb, 0xfef3c7],
      0.55,
    ),
  );
  b.addDecorOnly(
    createBuntingLine(
      [1.7, getGroundY(0, -3.2) + 3.1, -2.0],
      [2.8, getGroundY(2.8, -1.2) + 1.8, -1.2],
      [0xfacc15, 0x2563eb, 0xdc2626, 0xfef3c7],
      0.45,
    ),
  );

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
    maxRadius: playAreaRadius * 0.92,
    getGroundY,
    obstacles: b.obstacles,
    baseColor: 0x4b7438,
    tipTint: 0x7c9c50,
    seed: 601,
    filter: (x, z) => Math.hypot(x, z - 0.5) > 4.65 && Math.hypot(x, z) < 7.45,
  });
  b.group.add(grassTufts.mesh);

  const pebbles = createInstancedPebbles({
    count: 110,
    minRadius: playAreaRadius * 0.72,
    maxRadius: playAreaRadius * 0.96,
    getGroundY,
    obstacles: b.obstacles,
    seed: 602,
  });
  b.group.add(pebbles);

  b.group.add(
    createInstancedBushes({
      count: 24,
      maxRadius: playAreaRadius * 0.88,
      getGroundY,
      obstacles: b.obstacles,
      seed: 603,
      filter: (x, z) => Math.hypot(x, z - 0.5) > 4.6 && Math.hypot(x, z) < 7.4,
    }),
  );
  b.group.add(
    createInstancedWildflowers({
      count: 100,
      maxRadius: playAreaRadius * 0.88,
      getGroundY,
      obstacles: b.obstacles,
      seed: 604,
      filter: (x, z) => Math.hypot(x, z - 0.5) > 4.65 && Math.hypot(x, z) < 7.4,
    }),
  );
  for (const ang of [0.6, 2.4, -0.8, -2.5]) {
    const rx = Math.cos(ang) * (playAreaRadius - 0.15);
    const rz = Math.sin(ang) * (playAreaRadius - 0.15);
    const reed = createShoreReedCluster(1.0);
    reed.position.set(rx, getGroundY(rx, rz) - 0.05, rz);
    b.addDecorOnly(reed);
  }

  // Sweeping green countryside oak & pine woods beyond the moat (keeping the village road clear!)
  b.group.add(
    createDistantTreeRing({
      count: 85,
      minRadius: 13.5,
      maxRadius: 42,
      getGroundY,
      style: 'oak',
      foliageColorA: 0x406c34,
      foliageColorB: 0x628c42,
      seed: 611,
      filter: (x, z) =>
        !(z > 10 && Math.abs(x - Math.sin(z * 0.09) * 2.2) < 3.4),
    }),
  );
  b.group.add(
    createDistantTreeRing({
      count: 45,
      minRadius: 17,
      maxRadius: 46,
      getGroundY,
      style: 'pine',
      foliageColorA: 0x2c5234,
      foliageColorB: 0x3e6a3c,
      seed: 612,
      filter: (x, z) =>
        !(z > 10 && Math.abs(x - Math.sin(z * 0.09) * 2.2) < 3.6),
    }),
  );

  // Friendly emerald sky-dragon circling gracefully high above the castle towers!
  const dragonPivot = new THREE.Group();
  dragonPivot.position.set(0, 6.8, -1.0);
  const skyDragon = new THREE.Group();
  const drMat = pbrSurfaceMat('foliage', { tint: 0x228b46, roughness: 0.48 });
  const wingMat = pbrSurfaceMat('fabric', { tint: 0xd97706, roughness: 0.6 });
  const drBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.55, 6, 12), drMat);
  drBody.rotation.x = Math.PI / 2;
  skyDragon.add(drBody);
  const drWingL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.36), wingMat);
  drWingL.position.set(-0.46, 0.05, 0);
  const drWingR = drWingL.clone();
  drWingR.position.x = 0.46;
  skyDragon.add(drWingL, drWingR);
  skyDragon.position.set(6.5, 0, 0);
  upgradePropWithScannedGltf('flying_dragon', skyDragon, 2.65, 0, 0, true, {
    mode: 'wing_flap',
    freq: 4.8,
    amp: 0.42,
    torsoWidthRatio: 0.16,
  });
  dragonPivot.add(skyDragon);
  b.group.add(dragonPivot);

  return {
    id: 'castle',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: playAreaRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      flags.forEach((f, idx) => {
        f.rotation.y = Math.sin(elapsed * 3.8 + idx) * 0.22;
      });
      // Negative Y-orbit moves (6.5, 0, 0) toward +Z so dragon's +Z head flies 100% forward!
      dragonPivot.rotation.y = -elapsed * 0.34;
      skyDragon.position.y =
        Math.sin(elapsed * 1.4) * 0.32 - Math.cos(elapsed * 4.8) * 0.14;
      // Bank inward toward the castle center while circling
      skyDragon.rotation.z = 0.24 + Math.sin(elapsed * 2.2) * 0.08;
      drWingL.rotation.z = Math.sin(elapsed * 4.8) * 0.38;
      drWingR.rotation.z = -Math.sin(elapsed * 4.8) * 0.38;
      moat.update(dt);
      clouds.update(dt);
      grassTufts.update(elapsed);
      knightFire.update(elapsed);
    },
  };
}
