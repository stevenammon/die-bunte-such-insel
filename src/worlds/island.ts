import * as THREE from 'three';
import {
  createPhotorealWater,
  createWispyCloudLayer,
  WORLD_SKY_PRESETS,
} from '../graphics/atmosphere';
import {
  createAnimatedSurfWaves,
  createMeadowButterflies,
} from '../graphics/livingDetails';
import {
  createChimneySmoke,
  createCirclingSeagulls,
  createCoastalFoamRing,
  createInstancedBushes,
  createInstancedGrass,
  createInstancedPebbles,
  createInstancedWildflowers,
  createShoreReedCluster,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createBeachUmbrella,
  createBeachedRowboat,
  createPicnicTable,
  createWoodenCrateStack,
  createWoodshed,
} from './shared/clutterProps';
import {
  createBuntingLine,
  createConnectedPath,
  createDirectionSignpost,
  createFunctionalFenceEnclosure,
  createMailboxVignette,
  createPathLantern,
  createSandcastleVignette,
} from './shared/storyVignettes';
import {
  createCoastalCliffCluster,
  createOakTree,
  createOrganicIslandTerrain,
  createPalmTree,
  createRock,
  WorldSceneBuilder,
} from './shared/helpers';
import { upgradePropWithScannedGltf } from './shared/propAssets';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
} from './shared/materials';

export function buildIslandWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const islandRadius = 7.6;

  const { mesh: terrain, getGroundY } = createOrganicIslandTerrain({
    radius: islandRadius,
    surface: 'grass',
    innerColor: 0x8cc268,
    shoreColor: 0xf0ddb0,
    wetColor: 0x9b8662,
    hillAmp: 0.22,
    seed: 1.2,
    repeat: [9, 9],
  });
  b.addGround(terrain);

  // Photorealistic reflective crystal-turquoise coastal water
  const preset = WORLD_SKY_PRESETS.island;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - preset.elevation),
    THREE.MathUtils.degToRad(preset.azimuth),
  );
  const water = createPhotorealWater(65, 0x0a7ea4, sunDir, -0.08);
  b.addGround(water.mesh);

  // Natural flat flagstone stepping path + charming warm garden lanterns
  const flagstoneMat = pbrSurfaceMat('cobble', { tint: 0xdad5cc, normalScale: 1.2 });
  const pathPoints: [number, number][] = [
    [0, 5.2],
    [0.2, 3.8],
    [-0.2, 2.3],
    [0, 0.8],
    [1.4, -0.4],
    [2.4, -1.7],
  ];
  for (const [px, pz] of pathPoints) {
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.08, 16),
      flagstoneMat,
    );
    stone.position.set(px, getGroundY(px, pz) + 0.01, pz);
    b.addGround(stone);
  }
  const lampIron = metalMat(0x28303a, 0.38);
  const lampFlame = glowMat(0xffe08a, 1.85);
  for (const [lx, lz] of [
    [-0.95, 3.2],
    [0.95, 0.5],
  ] as [number, number][]) {
    const post = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.82, 8), lampIron);
    pole.position.y = 0.41;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), lampFlame);
    bulb.position.y = 0.88;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 8), lampIron);
    cap.position.y = 0.98;
    post.add(pole, bulb, cap);
    post.position.set(lx, getGroundY(lx, lz) - 0.02, lz);
    b.addDecorOnly(post);
  }

  // Natural stone-ringed lagoon pond seated cleanly above local slope
  const pondX = 4.5;
  const pondZ = 4.3;
  const pondY = Math.max(
    getGroundY(pondX, pondZ),
    getGroundY(pondX - 1.3, pondZ - 1.3),
    getGroundY(pondX + 1.3, pondZ + 1.3),
  );
  const pondBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.88, 0.24, 32),
    pbrSurfaceMat('rock', { tint: 0x8e8b82, normalScale: 1.2 }),
  );
  pondBasin.position.set(pondX, pondY - 0.06, pondZ);
  b.addGround(pondBasin);

  const pondWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.58, 1.58, 0.06, 32),
    glassMat(0x0c7fa6, 0.88, 0.05),
  );
  pondWater.position.set(pondX, pondY + 0.05, pondZ);
  b.addGround(pondWater);

  // Natural river stones + reed clusters + floating lily pads around pond
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI * 2) / 18;
    const pebble = createRock(0.24 + (i % 3) * 0.06, 0xb6b2a8);
    pebble.position.set(
      pondX + Math.cos(a) * 1.66,
      pondY - 0.02,
      pondZ + Math.sin(a) * 1.66,
    );
    b.addDecorOnly(pebble);
  }
  for (const ang of [-2.4, -1.7, 2.2]) {
    const reed = createShoreReedCluster(0.95);
    reed.position.set(pondX + Math.cos(ang) * 1.56, pondY, pondZ + Math.sin(ang) * 1.56);
    b.addDecorOnly(reed);
  }
  // Floating lily pads & lotus blossoms
  const padMat = pbrSurfaceMat('foliage', { tint: 0x3b7a38, normalScale: 0.8 });
  const lotusMat = clearcoatMat(0xf4a8c4, 0.35, 0.04);
  for (const [lx, lz, hasBloom] of [
    [-0.55, -0.4, true],
    [0.62, -0.55, false],
    [-0.2, 0.65, true],
  ] as [number, number, boolean][]) {
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 16, 1, false, 0.25, Math.PI * 1.85), padMat);
    lp.position.set(pondX + lx, pondY + 0.09, pondZ + lz);
    b.addDecorOnly(lp);
    if (hasBloom) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), lotusMat);
      bloom.scale.set(1.2, 0.65, 1.2);
      bloom.position.set(pondX + lx, pondY + 0.13, pondZ + lz);
      b.addDecorOnly(bloom);
    }
  }

  // Architectural Mediterranean-Timber Coastal Cottage (Fachwerk + shutters + flower boxes)
  const house = new THREE.Group();
  const plasterMat = pbrSurfaceMat('plaster', { tint: 0xf0e6d2, normalScale: 0.9 });
  const timberMat = pbrSurfaceMat('wood', { tint: 0x6b4a2e, normalScale: 1.35 });
  const shutterMat = pbrSurfaceMat('wood', { tint: 0x2f5a40, normalScale: 1.1 });
  const shingleMat = pbrSurfaceMat('shingles', { tint: 0xc85c42, normalScale: 1.45, repeat: [4, 3] });
  const stoneFoundMat = pbrSurfaceMat('stone', { tint: 0xc2bcb0, normalScale: 1.4 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.42, 2.25), stoneFoundMat);
  foundation.position.y = 0.21;
  house.add(foundation);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.48, 2.08), plasterMat);
  walls.position.y = 1.15;
  house.add(walls);

  // Corner & horizontal Fachwerk timber framing beams
  for (const cx of [-1.18, 1.18]) {
    for (const cz of [-1.03, 1.03]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.5, 0.11), timberMat);
      post.position.set(cx, 1.15, cz);
      house.add(post);
    }
  }
  const midBeam = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.09, 2.14), timberMat);
  midBeam.position.y = 1.84;
  house.add(midBeam);

  // Pitched shingle roof with overhanging eaves + timber ridge beam
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 2.58), shingleMat);
  roofL.position.set(-0.68, 2.24, 0);
  roofL.rotation.z = 0.62;
  house.add(roofL);
  const roofR = roofL.clone();
  roofR.position.x = 0.68;
  roofR.rotation.z = -0.62;
  house.add(roofR);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.62), timberMat);
  ridge.position.y = 2.76;
  house.add(ridge);

  // Gable infill triangles
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.18, 0);
  gableShape.lineTo(1.18, 0);
  gableShape.lineTo(0, 0.88);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 2.04, bevelEnabled: false });
  gableGeo.translate(0, 1.88, -1.02);
  house.add(new THREE.Mesh(gableGeo, plasterMat));

  // Recessed wooden door + stone doorstep + warm porch lantern
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.96, 0.12), timberMat);
  door.position.set(0, 0.72, 1.03);
  house.add(door);
  const doorstep = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.36), stoneFoundMat);
  doorstep.position.set(0, 0.22, 1.18);
  house.add(doorstep);

  const porchLight = new THREE.PointLight(0xffcf82, 1.6, 5.2, 2);
  porchLight.position.set(0, 1.38, 1.48);
  house.add(porchLight);

  // Framed cross-mullion glowing windows + wooden shutters + window flower boxes
  const winGlass = glowMat(0xffe6a3, 0.95);
  const blossomMat = clearcoatMat(0xd94858, 0.4, 0.05);
  for (const wx of [-0.68, 0.68]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.1), timberMat);
    frame.position.set(wx, 1.24, 1.03);
    house.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.12), winGlass);
    pane.position.set(wx, 1.24, 1.03);
    house.add(pane);
    // Cross mullions
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.38, 0.14), timberMat);
    mV.position.set(wx, 1.24, 1.03);
    const mH = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.14), timberMat);
    mH.position.set(wx, 1.24, 1.03);
    house.add(mV, mH);
    // Open shutters
    for (const s of [-1, 1]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.05), shutterMat);
      shutter.position.set(wx + s * 0.31, 1.24, 1.05);
      house.add(shutter);
    }
    // Window flower box
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.16), timberMat);
    box.position.set(wx, 0.96, 1.11);
    house.add(box);
    for (const bx of [-0.14, 0, 0.14]) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), blossomMat);
      fl.position.set(wx + bx, 1.05, 1.12);
      house.add(fl);
    }
  }

  // Stone chimney with cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.4), stoneFoundMat);
  chimney.position.set(0.62, 2.5, -0.36);
  house.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), stoneFoundMat);
  chimneyCap.position.set(0.62, 3.07, -0.36);
  house.add(chimneyCap);

  const hx = -2.3;
  const hz = -1.6;
  house.position.set(hx, getGroundY(hx, hz) - 0.08, hz);
  house.rotation.y = 0.35;
  b.addObstacle('cottage', house);

  // Authentic Stone & Timber Dutch Windmill with gallery balcony & lattice sails
  const windmill = new THREE.Group();
  const wmTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 1.04, 3.18, 24),
    pbrSurfaceMat('stone', { tint: 0xded9cf, normalScale: 1.4, repeat: [4, 4] }),
  );
  wmTower.position.y = 1.58;
  windmill.add(wmTower);

  // Arched windmill door + mid wooden gallery balcony
  const wmDoor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.84, 0.16), timberMat);
  wmDoor.position.set(0, 0.44, 0.96);
  windmill.add(wmDoor);
  const wmBalcony = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.94, 0.1, 20), timberMat);
  wmBalcony.position.y = 1.42;
  windmill.add(wmBalcony);
  const wmRail = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.028, 8, 22), timberMat);
  wmRail.rotation.x = Math.PI / 2;
  wmRail.position.y = 1.72;
  windmill.add(wmRail);

  const wmCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.78, 0.92, 22),
    pbrSurfaceMat('shingles', { tint: 0x455564, normalScale: 1.35 }),
  );
  wmCap.position.y = 3.56;
  windmill.add(wmCap);

  const rotor = new THREE.Group();
  rotor.position.set(0, 2.7, 0.75);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 14), timberMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const sailFabric = pbrSurfaceMat('fabric', { tint: 0xebe0ca, normalScale: 1.15 });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.66, 0.07), timberMat);
    spar.position.y = 0.83;
    arm.add(spar);
    // Lattice crossbars on each windmill blade
    for (const ry of [0.46, 0.78, 1.1, 1.42]) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.035), timberMat);
      rung.position.set(0.2, ry, 0.01);
      arm.add(rung);
    }
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.12, 0.02), sailFabric);
    sail.position.set(0.2, 0.94, 0.025);
    arm.add(sail);
    rotor.add(arm);
  }
  windmill.add(rotor);

  const wx = 2.8;
  const wz = -3.6;
  const wy = getGroundY(wx, wz);
  windmill.position.set(wx, wy - 0.06, wz);
  windmill.rotation.y = -0.35;
  const wmBox = b.addObstacle('windmill', windmill);
  b.addAnchor('windmill-star', wx, wmBox.max.y + 0.08, wz);

  // Realistic Wooden & Brushed-Steel Playground Slide
  const slide = new THREE.Group();
  for (const lx of [-0.32, 0.32]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.48, 10), timberMat);
    post.position.set(lx, 0.74, -0.45);
    slide.add(post);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.62), timberMat);
  deck.position.set(0, 1.4, -0.35);
  slide.add(deck);
  const chute = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.08, 1.72),
    clearcoatMat(0xb9382c, 0.2, 0.35),
  );
  chute.position.set(0, 0.76, 0.55);
  chute.rotation.x = 0.68;
  slide.add(chute);
  const railMat = metalMat(0xcbd5e1, 0.22);
  for (const rx of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 1.72), railMat);
    rail.position.set(rx, 0.82, 0.55);
    rail.rotation.x = 0.68;
    slide.add(rail);
  }
  const slX = 0.8;
  const slZ = 1.6;
  slide.position.set(slX, getGroundY(slX, slZ) - 0.04, slZ);
  slide.rotation.y = -0.5;
  b.addObstacle('slide', slide);

  // Timber Sandbox with natural rippled sand
  const sandbox = new THREE.Group();
  const sand = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.18, 1.4),
    pbrSurfaceMat('sand', { tint: 0xf2dfba, normalScale: 1.2, repeat: [2, 2] }),
  );
  sand.position.y = 0.09;
  sandbox.add(sand);
  for (const fz of [0.74, -0.74]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.26, 0.14), timberMat);
    rail.position.set(0, 0.13, fz);
    sandbox.add(rail);
  }
  for (const fx of [0.94, -0.94]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 1.5), timberMat);
    rail.position.set(fx, 0.13, 0);
    sandbox.add(rail);
  }
  const sbX = -2.5;
  const sbZ = 1.7;
  sandbox.position.set(sbX, getGroundY(sbX, sbZ) - 0.04, sbZ);
  sandbox.rotation.y = 0.2;
  b.addObstacle('sandbox', sandbox);

  // Realistic Curved Palms, Oaks & Weathered Granite Boulders
  const palmPositions: [number, number, number][] = [
    [-5.6, 2.8, 0.95],
    [5.6, -1.6, 1.05],
    [0.2, -5.8, 0.92],
  ];
  palmPositions.forEach(([x, z, s], idx) => {
    const p = createPalmTree(s);
    p.position.set(x, getGroundY(x, z) - 0.06, z);
    p.rotation.y = idx * 1.9;
    b.addObstacle(`palm-${idx}`, p, 0.4);
  });

  const oakPositions: [number, number, number][] = [
    [-4.8, -4.2, 1.0],
    [4.4, 1.2, 0.88],
    [-3.6, 5.1, 0.85],
  ];
  oakPositions.forEach(([x, z, s], idx) => {
    const t = createOakTree(s, idx === 1 ? 0x4f8440 : 0x629648);
    t.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`oak-${idx}`, t, 0.35);
  });

  const rockCoords: [number, number][] = [
    [-5.9, -1.1],
    [5.8, 2.5],
    [-0.9, 5.8],
    [2.6, 5.2],
    [-4.4, -5.0],
  ];
  rockCoords.forEach(([x, z], idx) => {
    const r = createRock(0.85, 0x9ca3a8);
    r.position.set(x, getGroundY(x, z) - 0.06, z);
    r.rotation.y = idx * 1.4;
    b.addObstacle(`rock-${idx}`, r);
  });

  // Dense Wimmelbild storytelling & hiding-cover props
  const picnic = createPicnicTable(0.95);
  picnic.position.set(2.9, getGroundY(2.9, 0.4) - 0.04, 0.4);
  picnic.rotation.y = -0.35;
  b.addObstacle('picnic-table', picnic);

  const umbrella = createBeachUmbrella(0xb83834);
  umbrella.position.set(-1.3, getGroundY(-1.3, 4.7) - 0.04, 4.7);
  umbrella.rotation.y = 0.5;
  b.addObstacle('beach-umbrella', umbrella);

  const boat = createBeachedRowboat(0.92);
  boat.position.set(-4.8, getGroundY(-4.8, 3.9) - 0.04, 3.9);
  boat.rotation.y = 0.85;
  b.addObstacle('beached-rowboat', boat);

  const crates = createWoodenCrateStack(0.85);
  crates.position.set(0.4, getGroundY(0.4, -3.5) - 0.04, -3.5);
  crates.rotation.y = 0.4;
  b.addObstacle('island-crates', crates);

  const shed = createWoodshed(0.9, false);
  shed.position.set(-4.5, getGroundY(-4.5, -2.6) - 0.04, -2.6);
  shed.rotation.y = 0.65;
  b.addObstacle('island-woodshed', shed);

  // Connected cobble garden paths linking Cottage door -> Crossroads -> Windmill, Picnic Pond, Playground & Pier!
  const islandPaths = createConnectedPath(
    [
      [
        [-1.9, -0.5],
        [-0.8, 0.25],
        [-0.1, 0.7],
        [0.45, 3.3],
        [0.8, 6.7],
      ],
      [
        [-0.8, 0.25],
        [0.9, -1.1],
        [2.3, -2.5],
      ],
      [
        [-0.1, 0.7],
        [1.55, 0.55],
        [2.5, 0.45],
        [3.1, 1.9],
      ],
      [
        [-0.1, 0.7],
        [-1.4, 1.6],
        [-2.0, 2.3],
      ],
    ],
    getGroundY,
    { style: 'cobble', width: 0.88, tint: 0xd6cfc2, borderTint: 0x9b9284 },
  );
  b.addGround(islandPaths);

  // Functional L-shaped cottage garden fence wrapping the Woodshed & Cottage backyard
  const cottageFence = createFunctionalFenceEnclosure(
    [
      [-5.1, -1.6],
      [-4.6, -0.2],
      [-3.45, -0.15],
    ],
    getGroundY,
    { height: 0.78 },
  );
  b.addObstacle('island-cottage-fence', cottageFence);

  // Playful coastal storytelling vignettes: Mailbox, Crossroads Signpost, Beach Sandcastle, Pier Lanterns & Bunting!
  const mailbox = createMailboxVignette(0x2563eb);
  mailbox.position.set(-1.15, getGroundY(-1.15, -0.55) - 0.04, -0.55);
  mailbox.rotation.y = 0.5;
  b.addObstacle('island-mailbox', mailbox);

  const signpost = createDirectionSignpost(0x7c5434);
  signpost.position.set(-0.55, getGroundY(-0.55, 0.95) - 0.04, 0.95);
  b.addObstacle('island-signpost', signpost);

  const sandcastle = createSandcastleVignette();
  sandcastle.position.set(-2.95, getGroundY(-2.95, 4.45) - 0.04, 4.45);
  sandcastle.rotation.y = 0.4;
  b.addObstacle('island-sandcastle', sandcastle);

  for (const [idx, [lx, lz, ry]] of (
    [
      [-0.05, 6.2, -0.35],
      [1.65, 6.2, 2.8],
    ] as [number, number, number][]
  ).entries()) {
    const lantern = createPathLantern(0xffe08a, 'wood');
    lantern.position.set(lx, getGroundY(lx, lz) - 0.04, lz);
    lantern.rotation.y = ry;
    b.addObstacle(`island-lantern-${idx}`, lantern);
  }

  // Cheerful summer festival bunting strung from Cottage eaves to Windmill gallery
  b.addDecorOnly(
    createBuntingLine(
      [-1.3, getGroundY(-1.3, -1.6) + 2.35, -1.6],
      [2.1, getGroundY(2.1, -3.3) + 2.15, -3.3],
      [0xef4444, 0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6],
      0.55,
    ),
  );

  // Weathered timber coastal pier with pilings
  const pier = new THREE.Group();
  const dockWood = pbrSurfaceMat('wood', { tint: 0x9c7b5c, normalScale: 1.4 });
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.42), dockWood);
    plank.position.set(0, 0.24, i * 0.48);
    pier.add(plank);
  }
  for (const [px, pz] of [
    [-0.65, 0.4],
    [0.65, 0.4],
    [-0.65, 2.3],
    [0.65, 2.3],
  ] as [number, number][]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.4, 10), dockWood);
    piling.position.set(px, -0.1, pz);
    pier.add(piling);
  }
  pier.position.set(0.8, 0, 6.8);
  b.addDecorOnly(pier);

  // Real scanned standing seagull perched on the outer pier piling, looking curiously around!
  const pierGull = new THREE.Group();
  pierGull.position.set(0.8 - 0.65, 0.59, 6.8 + 2.3);
  pierGull.rotation.y = 0.6;
  const gullPlaceholder = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 6),
    clearcoatMat(0xf8fafc, 0.4, 0.05),
  );
  gullPlaceholder.position.y = 0.14;
  pierGull.add(gullPlaceholder);
  upgradePropWithScannedGltf('seagull', pierGull, 0.52, 0, 0);
  b.group.add(pierGull);

  // Soft high-altitude atmospheric clouds
  const clouds = createWispyCloudLayer(6, 18, 36);
  b.group.add(clouds.group);

  // GPU-instanced 3D meadow grass, beach pebbles, surf foam, seagulls & chimney smoke
  const grassTufts = createInstancedGrass({
    count: 540,
    maxRadius: islandRadius * 0.78,
    getGroundY,
    obstacles: b.obstacles,
    baseColor: 0x4f7e38,
    tipTint: 0x86ad52,
    seed: 101,
    filter: (x, z) => Math.hypot(x - pondX, z - pondZ) > 2.0,
  });
  b.group.add(grassTufts.mesh);

  const pebbles = createInstancedPebbles({
    count: 140,
    minRadius: islandRadius * 0.72,
    maxRadius: islandRadius * 1.02,
    getGroundY,
    obstacles: b.obstacles,
    seed: 102,
  });
  b.group.add(pebbles);

  // Tier-2 vegetation: leafy shrubs & meadow wildflowers
  const bushes = createInstancedBushes({
    count: 26,
    maxRadius: islandRadius * 0.74,
    getGroundY,
    obstacles: b.obstacles,
    seed: 103,
    filter: (x, z) => Math.hypot(x - pondX, z - pondZ) > 2.2,
  });
  b.group.add(bushes);

  const flowers = createInstancedWildflowers({
    count: 140,
    maxRadius: islandRadius * 0.75,
    getGroundY,
    obstacles: b.obstacles,
    seed: 104,
    filter: (x, z) => Math.hypot(x - pondX, z - pondZ) > 2.0,
  });
  b.group.add(flowers);

  // Offshore layered coastal cliff outcrops (outside playRadius)
  for (const [cx, cz, s, ry] of [
    [-9.2, -3.5, 1.15, 0.4],
    [8.9, -4.8, 0.95, 1.8],
    [9.4, 3.2, 0.85, 2.6],
  ] as [number, number, number, number][]) {
    const cliff = createCoastalCliffCluster(s, 0x868a8e);
    cliff.position.set(cx, 0, cz);
    cliff.rotation.y = ry;
    b.addDecorOnly(cliff);
  }

  const foam = createCoastalFoamRing(islandRadius, 1.2, -0.055);
  b.group.add(foam.mesh);

  const surfWaves = createAnimatedSurfWaves(islandRadius);
  b.group.add(surfWaves.group);

  const gulls = createCirclingSeagulls(4, 7.6, 6.2);
  b.group.add(gulls.group);

  const butterflies = createMeadowButterflies(5, getGroundY);
  b.group.add(butterflies.group);

  // Chimney top world coords (rotated around house center)
  const smokeOrigin = new THREE.Vector3(hx + 0.45, getGroundY(hx, hz) + 3.05, hz - 0.55);
  const smoke = createChimneySmoke(smokeOrigin);
  b.group.add(smoke.group);

  return {
    id: 'island',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: islandRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      rotor.rotation.z -= dt * 1.05;
      pierGull.rotation.y = 0.6 + Math.sin(elapsed * 0.85) * 0.45;
      water.update(dt);
      clouds.update(dt);
      grassTufts.update(elapsed);
      foam.update(elapsed);
      surfWaves.update(elapsed);
      gulls.update(elapsed);
      butterflies.update(elapsed);
      smoke.update(elapsed);
    },
  };
}
