import * as THREE from 'three';
import {
  createPhotorealWater,
  createWispyCloudLayer,
  WORLD_SKY_PRESETS,
} from '../graphics/atmosphere';
import { createAnimatedSurfWaves } from '../graphics/livingDetails';
import {
  createCirclingSeagulls,
  createCoastalFoamRing,
  createInstancedBushes,
  createInstancedFerns,
  createInstancedGrass,
  createInstancedPebbles,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createBeachedRowboat,
  createCanvasLeanTo,
  createStoneWallSegment,
  createWoodenCrateStack,
} from './shared/clutterProps';
import {
  createBuntingLine,
  createCampfireVignette,
  createConnectedPath,
  createPathLantern,
  createPirateMapTable,
} from './shared/storyVignettes';
import {
  createBarrel,
  createCoastalCliffCluster,
  createOrganicIslandTerrain,
  createPalmTree,
  createRock,
  createSoftGroundPatch,
  createWoodenPerchPost,
  WorldSceneBuilder,
} from './shared/helpers';
import { upgradePropWithScannedGltf } from './shared/propAssets';
import {
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
} from './shared/materials';

export function buildPirateBayWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const islandRadius = 7.6;

  // Sculpted sandy pirate cove with natural coastal dunes & grassy interior knoll
  const { mesh: terrain, getGroundY } = createOrganicIslandTerrain({
    radius: islandRadius,
    surface: 'sand',
    innerColor: 0xd8c99e,
    shoreColor: 0xe6d3a7,
    wetColor: 0x8f7d5b,
    hillAmp: 0.2,
    seed: 2.7,
    repeat: [9, 9],
  });
  b.addGround(terrain);

  // Soft-feathered organic grass clearing (zero harsh seam against beach sand)
  const grassPatch = createSoftGroundPatch({
    centerX: -0.6,
    centerZ: -0.9,
    size: 8.6,
    surface: 'grass',
    tint: 0x86a360,
    repeat: [5, 5],
    getGroundY,
    seed: 2.4,
  });
  b.addGround(grassPatch);

  // Photorealistic turquoise-blue reflective coastal ocean
  const preset = WORLD_SKY_PRESETS.pirate;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - preset.elevation),
    THREE.MathUtils.degToRad(preset.azimuth),
  );
  const water = createPhotorealWater(70, 0x045d82, sunDir, -0.08);
  b.addGround(water.mesh);

  // Photorealistic Weathered Plastered Stone Lighthouse (Leuchtturm)
  const lighthouse = new THREE.Group();
  const whitePlaster = pbrSurfaceMat('plaster', { tint: 0xebe6dc, normalScale: 1.1, repeat: [3, 2] });
  const redPlaster = pbrSurfaceMat('plaster', { tint: 0xa83228, normalScale: 1.1, repeat: [3, 2] });
  const ironMat = metalMat(0x28303a, 0.36);
  const timberDoorMat = pbrSurfaceMat('wood', { tint: 0x5c3a20, normalScale: 1.4 });

  // Heavy masonry stone plinth at base + cornice ledge
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.24, 0.55, 24),
    pbrSurfaceMat('stone', { tint: 0xa8a298, normalScale: 1.5 }),
  );
  plinth.position.y = 0.27;
  lighthouse.add(plinth);
  const plinthCornice = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.14, 0.08, 24),
    pbrSurfaceMat('stone', { tint: 0xc2bcb2, normalScale: 1.3 }),
  );
  plinthCornice.position.y = 0.56;
  lighthouse.add(plinthCornice);

  // Arched wooden lighthouse entrance door + tower porthole windows
  const lhDoor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.82, 0.16), timberDoorMat);
  lhDoor.position.set(-0.68, 0.94, 0.72);
  lhDoor.rotation.y = -0.75;
  lighthouse.add(lhDoor);

  for (const [wy, ang] of [
    [1.92, -0.6],
    [3.08, -0.95],
  ] as [number, number][]) {
    const r = 1.0 - wy * 0.085;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), ironMat);
    frame.position.set(Math.sin(ang) * r, wy, Math.cos(ang) * r);
    frame.rotation.y = ang;
    lighthouse.add(frame);
    const pane = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), glowMat(0xffe094, 0.9));
    pane.position.set(Math.sin(ang) * (r + 0.01), wy, Math.cos(ang) * (r + 0.01));
    pane.rotation.y = ang;
    lighthouse.add(pane);
  }

  const stripes = [whitePlaster, redPlaster, whitePlaster, redPlaster, whitePlaster];
  for (let i = 0; i < stripes.length; i++) {
    const rBot = 1.02 - i * 0.095;
    const rTop = 0.925 - i * 0.095;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 0.68, 24),
      stripes[i],
    );
    seg.position.y = 0.85 + i * 0.68;
    lighthouse.add(seg);
  }

  // Wrought-iron walkway gallery & vertical railing stanchions
  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.84, 0.16, 24),
    ironMat,
  );
  gallery.position.y = 3.98;
  lighthouse.add(gallery);
  const railRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.025, 8, 24),
    ironMat,
  );
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 4.28;
  lighthouse.add(railRing);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 6), ironMat);
    stanchion.position.set(Math.cos(a) * 0.88, 4.14, Math.sin(a) * 0.88);
    lighthouse.add(stanchion);
  }

  // Glass lantern housing + glowing Fresnel core + warm PointLight
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.72, 20),
    glassMat(0xfff4cc, 0.45, 0.06),
  );
  lanternGlass.position.y = 4.4;
  lighthouse.add(lanternGlass);

  const fresnelBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    glowMat(0xffea94, 1.9),
  );
  fresnelBulb.position.y = 4.4;
  lighthouse.add(fresnelBulb);

  const lanternLight = new THREE.PointLight(0xffe296, 2.2, 8.5, 2);
  lanternLight.position.y = 4.45;
  lighthouse.add(lanternLight);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.76, 0.78, 20),
    pbrSurfaceMat('metal', { tint: 0x8f2c24, roughness: 0.45, metalness: 0.55 }),
  );
  roof.position.y = 5.14;
  lighthouse.add(roof);

  // Iron lightning finial spire atop roof
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.035, 0.42, 8), ironMat);
  finial.position.y = 5.68;
  lighthouse.add(finial);

  // Volumetric-feeling rotating lighthouse beam
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 4.4;
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 4.8, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.rotation.z = -Math.PI / 2;
  beam.position.x = 2.5;
  beamPivot.add(beam);
  beamPivot.userData.preserveOnUpgrade = true;
  lighthouse.add(beamPivot);

  const lhX = 3.8;
  const lhZ = -2.7;
  lighthouse.position.set(lhX, getGroundY(lhX, lhZ) - 0.08, lhZ);
  upgradePropWithScannedGltf('red_lighthouse', lighthouse, 5.85, 0.3, 0);
  b.addObstacle('lighthouse', lighthouse);

  // Dedicated weathered wooden perch post right beside the lighthouse for the Parrot!
  const postX = 1.95;
  const postZ = -1.75;
  const postHeight = 1.72;
  const parrotPost = createWoodenPerchPost(postHeight);
  parrotPost.position.set(postX, getGroundY(postX, postZ) - 0.04, postZ);
  const postBox = b.addObstacle('parrot-wooden-post', parrotPost);
  b.addAnchor('parrot-post', postX, postBox.max.y, postZ);

  // Detailed Timber Pirate Galleon Ship docked in the reflective cove
  const ship = new THREE.Group();
  const hullWood = pbrSurfaceMat('wood', { tint: 0x6b4528, normalScale: 1.5, repeat: [3, 2] });
  const deckWood = pbrSurfaceMat('wood', { tint: 0x9c7248, normalScale: 1.3, repeat: [2, 3] });
  const canvasMat = pbrSurfaceMat('fabric', { tint: 0xe6dbc5, normalScale: 1.2, side: THREE.DoubleSide });

  // Tapered curved wooden hull
  const hullGeo = new THREE.CylinderGeometry(1.18, 0.82, 4.2, 20, 1);
  hullGeo.scale(0.92, 1, 0.56);
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullWood);
  hull.position.y = 0.45;
  ship.add(hull);

  // Raised stern cabin & bowsprit
  const stern = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.85, 1.25), hullWood);
  stern.position.set(0, 1.05, -1.35);
  ship.add(stern);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 3.6), deckWood);
  deck.position.set(0, 0.92, 0.1);
  ship.add(deck);
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.9, 10), hullWood);
  bowsprit.rotation.x = Math.PI * 0.4;
  bowsprit.position.set(0, 1.18, 2.5);
  ship.add(bowsprit);

  // Main mast + yardarm + billowing curved canvas sail
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 4.2, 12), hullWood);
  mast.position.set(0, 2.95, 0.25);
  ship.add(mast);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.45, 10), hullWood);
  yard.rotation.z = Math.PI / 2;
  yard.position.set(0, 4.05, 0.32);
  ship.add(yard);

  const sailGeo = new THREE.PlaneGeometry(2.2, 1.75, 12, 8);
  const sPos = sailGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const sy = sPos.getY(i);
    const sx = sPos.getX(i);
    const billow = Math.cos((sy / 1.75) * Math.PI) * 0.34 * Math.cos((sx / 2.2) * Math.PI * 0.6);
    sPos.setZ(i, billow);
  }
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, canvasMat);
  sail.position.set(0, 3.18, 0.36);
  ship.add(sail);

  // Dark weathered cloth flag at masthead
  const pirateFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.52),
    pbrSurfaceMat('fabric', { tint: 0x1a1e24, side: THREE.DoubleSide }),
  );
  pirateFlag.position.set(0.48, 4.92, 0.25);
  ship.add(pirateFlag);

  // Wooden crow's nest lookout basket + stern brass lantern
  const crowsNest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.26, 0.34, 14),
    hullWood,
  );
  crowsNest.position.set(0, 4.32, 0.25);
  ship.add(crowsNest);

  const sternLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    glowMat(0xffd27d, 1.8),
  );
  sternLantern.position.set(0, 1.72, -1.96);
  ship.add(sternLantern);

  // Timber side gunwale railings + taut rigging stays
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 3.3), hullWood);
    rail.position.set(s * 0.88, 1.06, 0.15);
    ship.add(rail);

    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 3.35, 6),
      pbrSurfaceMat('fabric', { tint: 0x6b563c }),
    );
    shroud.position.set(s * 0.44, 2.55, 0.25);
    shroud.rotation.z = s * 0.26;
    ship.add(shroud);
  }
  const forestay = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 4.2, 6),
    pbrSurfaceMat('fabric', { tint: 0x6b563c }),
  );
  forestay.position.set(0, 2.85, 1.75);
  forestay.rotation.x = 0.65;
  ship.add(forestay);

  // Second upper topsail + yardarm + brass gunports along hull + steering helm
  const topYard = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.68, 10), hullWood);
  topYard.rotation.z = Math.PI / 2;
  topYard.position.set(0, 4.65, 0.3);
  ship.add(topYard);
  const topsail = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.82), canvasMat);
  topsail.position.set(0, 4.28, 0.34);
  ship.add(topsail);

  const brassMat = metalMat(0xc89a34, 0.28);
  for (const s of [-1, 1]) {
    for (const gz of [-0.65, 0.15, 0.95]) {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.22), brassMat);
      port.position.set(s * 0.92, 0.62, gz);
      ship.add(port);
    }
  }
  const helm = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 14), hullWood);
  helm.position.set(0, 1.65, -0.78);
  ship.add(helm);

  ship.position.set(-7.6, -0.05, 5.2);
  ship.rotation.y = 0.72;
  upgradePropWithScannedGltf('pirate_ship', ship, 7.6, Math.PI * 0.5, -0.35);
  b.addDecorOnly(ship);

  // Weathered wooden dock with water pilings & rope-wrapped bollards
  const dock = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.4), deckWood);
    plank.position.set(0, 0.34, i * 0.46);
    dock.add(plank);
  }
  for (const [px, pz] of [
    [-0.65, 0.5],
    [0.65, 0.5],
    [-0.65, 2.6],
    [0.65, 2.6],
  ] as [number, number][]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.45, 10), hullWood);
    post.position.set(px, 0.0, pz);
    dock.add(post);
  }
  dock.position.set(-4.3, 0, 5.1);
  dock.rotation.y = -0.58;
  b.addDecorOnly(dock);

  // Sculpted natural granite sea-cave archway (solidly seated)
  const arch = new THREE.Group();
  const pillarL = createRock(1.65, 0x7c8288);
  pillarL.scale.set(0.95, 1.95, 1.05);
  pillarL.position.set(-1.12, 0.05, 0);
  arch.add(pillarL);

  const pillarR = createRock(1.65, 0x767c82);
  pillarR.scale.set(0.95, 1.95, 1.05);
  pillarR.position.set(1.12, 0.05, 0);
  arch.add(pillarR);

  const lintel = createRock(1.72, 0x6c7278);
  lintel.scale.set(1.85, 0.95, 1.08);
  lintel.position.set(0, 1.32, 0);
  arch.add(lintel);

  const ax = -3.4;
  const az = -3.2;
  arch.position.set(ax, getGroundY(ax, az) - 0.1, az);
  arch.rotation.y = 0.55;
  b.addObstacle('pirate-arch', arch, 0.28);

  // Oak Barrel cluster
  const barrels = new THREE.Group();
  const b1 = createBarrel(1);
  const b2 = createBarrel(0.95);
  b2.position.set(0.76, 0, 0.2);
  const b3 = createBarrel(0.9);
  b3.position.set(0.36, 0.78, 0.1);
  barrels.add(b1, b2, b3);
  const bx = 2.2;
  const bz = 2.2;
  barrels.position.set(bx, getGroundY(bx, bz) - 0.04, bz);
  b.addObstacle('barrel-stack', barrels);

  // Planked wooden cargo crate (with compass perch on top)
  const cx = -1.6;
  const cz = 2.4;
  const cy = getGroundY(cx, cz);
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.96, 1.12),
    pbrSurfaceMat('wood', { tint: 0xa47b52, normalScale: 1.45 }),
  );
  crate.position.set(cx, cy + 0.46, cz);
  crate.rotation.y = 0.3;
  const crateBox = b.addObstacle('pirate-crate', crate);
  b.addAnchor('crate-top', cx, crateBox.max.y, cz);

  // Curved Coastal Palms & Granite Boulders
  const palms: [number, number][] = [
    [-5.5, 0.2],
    [0.2, -5.5],
    [5.4, 1.9],
  ];
  palms.forEach(([x, z], i) => {
    const p = createPalmTree(0.98 + (i % 2) * 0.12);
    p.position.set(x, getGroundY(x, z) - 0.06, z);
    p.rotation.y = i * 2.1;
    b.addObstacle(`pirate-palm-${i}`, p, 0.4);
  });

  const rocks: [number, number][] = [
    [5.6, -0.5],
    [-4.6, 3.8],
    [1.1, 5.5],
    [-2.8, 5.1],
    [5.2, 3.4],
  ];
  rocks.forEach(([x, z], i) => {
    const r = createRock(0.95, 0x7e8388);
    r.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`pirate-rock-${i}`, r);
  });

  // Dense Pirate Wimmelbild cover props (lean-to shelter, rowboat, crate stacks, stone wall, palisade)
  const leanTo = createCanvasLeanTo(0.95);
  leanTo.position.set(-4.3, getGroundY(-4.3, 1.5) - 0.04, 1.5);
  leanTo.rotation.y = 0.72;
  b.addObstacle('pirate-leanto', leanTo);

  const rowboat = createBeachedRowboat(0.95);
  rowboat.position.set(2.9, getGroundY(2.9, 4.5) - 0.04, 4.5);
  rowboat.rotation.y = -0.65;
  b.addObstacle('pirate-rowboat', rowboat);

  const crateStack1 = createWoodenCrateStack(0.88);
  crateStack1.position.set(0.8, getGroundY(0.8, -3.9) - 0.04, -3.9);
  crateStack1.rotation.y = 0.35;
  b.addObstacle('pirate-crates-1', crateStack1);

  const crateStack2 = createWoodenCrateStack(0.8);
  crateStack2.position.set(4.5, getGroundY(4.5, 0.8) - 0.04, 0.8);
  crateStack2.rotation.y = -0.5;
  b.addObstacle('pirate-crates-2', crateStack2);

  // Connected weathered plank boardwalk linking Ship Cove -> Smuggler Camp -> Cannon Bastion -> Lighthouse & Sea Arch!
  const pirateBoardwalk = createConnectedPath(
    [
      [
        [-3.4, 4.1],
        [-3.0, 2.0],
        [-1.3, 0.7],
        [0.45, -0.35],
        [2.9, -2.0],
      ],
      [
        [-1.3, 0.7],
        [-2.0, -1.1],
        [-2.6, -2.4],
      ],
      [
        [0.45, -0.35],
        [1.45, 2.1],
        [2.25, 3.8],
      ],
    ],
    getGroundY,
    { style: 'plank_boardwalk', width: 0.9, tint: 0x8a6440, borderTint: 0x5c3f26 },
  );
  b.addGround(pirateBoardwalk);

  // Functional stone cannon bastion parapet positioned right beside the naval cannon facing the bay!
  const cannonParapet = createStoneWallSegment(1.9, 0.68);
  cannonParapet.position.set(0.68, getGroundY(0.68, 0.85) - 0.04, 0.85);
  cannonParapet.rotation.y = -0.9;
  b.addObstacle('pirate-cannon-parapet', cannonParapet);

  // Crackling pirate smuggler campfire with bubbling stew cauldron & treasure-map planning table!
  const pirateFire = createCampfireVignette(true);
  pirateFire.group.position.set(-2.35, getGroundY(-2.35, 2.25) - 0.04, 2.25);
  b.addObstacle('pirate-campfire', pirateFire.group);

  const mapTable = createPirateMapTable();
  mapTable.position.set(-1.2, getGroundY(-1.2, 3.35) - 0.04, 3.35);
  mapTable.rotation.y = 0.35;
  b.addObstacle('pirate-map-table', mapTable);

  for (const [idx, [lx, lz, ry]] of (
    [
      [-2.5, 3.85, 0.5],
      [2.4, -1.05, -2.2],
    ] as [number, number, number][]
  ).entries()) {
    const lantern = createPathLantern(0xffcf70, 'iron');
    lantern.position.set(lx, getGroundY(lx, lz) - 0.04, lz);
    lantern.rotation.y = ry;
    b.addObstacle(`pirate-lantern-${idx}`, lantern);
  }

  // Maritime signal bunting strung from Lighthouse gallery down toward the Parrot Post
  b.addDecorOnly(
    createBuntingLine(
      [3.35, getGroundY(3.35, -2.4) + 3.4, -2.4],
      [1.95, getGroundY(1.95, -1.75) + 1.55, -1.75],
      [0xdc2626, 0xfacc15, 0x0f172a, 0xf8fafc, 0x0284c7],
      0.38,
    ),
  );

  const extraBarrels = new THREE.Group();
  const eb1 = createBarrel(0.9);
  const eb2 = createBarrel(0.85);
  eb2.position.set(0.68, 0, -0.15);
  extraBarrels.add(eb1, eb2);
  extraBarrels.position.set(-2.9, getGroundY(-2.9, -0.6) - 0.04, -0.6);
  b.addObstacle('pirate-barrels-2', extraBarrels);

  // Cast-iron Naval Cannon on stepped oak gun carriage (upgraded live with real CC0 cannon_01 scan)
  const cannon = new THREE.Group();
  const cannonIron = metalMat(0x232a32, 0.32);
  const cannonBrass = metalMat(0xb88a2e, 0.24);

  // Stepped naval carriage side cheeks + transom bed
  for (const sz of [-0.26, 0.26]) {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(-0.48, 0.12);
    cheekShape.lineTo(0.46, 0.12);
    cheekShape.lineTo(0.46, 0.44);
    cheekShape.lineTo(0.08, 0.44);
    cheekShape.lineTo(0.08, 0.36);
    cheekShape.lineTo(-0.2, 0.36);
    cheekShape.lineTo(-0.2, 0.28);
    cheekShape.lineTo(-0.48, 0.28);
    cheekShape.closePath();
    const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    cheekGeo.translate(0, 0, -0.04);
    const cheek = new THREE.Mesh(cheekGeo, hullWood);
    cheek.position.z = sz;
    cannon.add(cheek);
  }
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.48), hullWood);
  bed.position.set(-0.02, 0.18, 0);
  cannon.add(bed);

  // 4 solid oak naval truck wheels with iron axles & hub bands
  for (const ax of [-0.32, 0.3]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.78, 12), hullWood);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(ax, 0.14, 0);
    cannon.add(axle);
    for (const sz of [-0.36, 0.36]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 18), hullWood);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(ax, 0.14, sz);
      cannon.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.105, 12), cannonIron);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(ax, 0.14, sz);
      cannon.add(hub);
    }
  }

  // Lathe-turned cast-iron naval barrel with cascabel knob, reinforcing astragal rings & flared muzzle
  const barrelPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.085, 0.04),
    new THREE.Vector2(0.055, 0.1),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.255, 0.22),
    new THREE.Vector2(0.23, 0.28),
    new THREE.Vector2(0.205, 0.62),
    new THREE.Vector2(0.225, 0.65),
    new THREE.Vector2(0.195, 0.68),
    new THREE.Vector2(0.165, 1.16),
    new THREE.Vector2(0.21, 1.24),
    new THREE.Vector2(0.195, 1.32),
    new THREE.Vector2(0.115, 1.32),
    new THREE.Vector2(0.115, 1.15),
  ];
  const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 24), cannonIron);
  barrel.rotation.z = -Math.PI / 2 + 0.14;
  barrel.position.set(-0.46, 0.45, 0);
  cannon.add(barrel);

  // Brass trunnions locking the barrel onto the carriage cheeks
  const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.66, 12), cannonBrass);
  trunnion.rotation.x = Math.PI / 2;
  trunnion.position.set(0.14, 0.52, 0);
  cannon.add(trunnion);

  // Stacked cast-iron cannonballs resting beside the gun
  for (const [bx, by, bz] of [
    [-0.25, 0.09, 0.54],
    [-0.07, 0.09, 0.54],
    [-0.16, 0.09, 0.69],
    [-0.16, 0.23, 0.59],
  ] as [number, number, number][]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), cannonIron);
    ball.position.set(bx, by, bz);
    cannon.add(ball);
  }

  const cnX = -0.2;
  const cnZ = 0.1;
  cannon.position.set(cnX, getGroundY(cnX, cnZ) - 0.04, cnZ);
  cannon.rotation.y = -0.9;
  upgradePropWithScannedGltf('pirate_cannon', cannon, 1.55, Math.PI / 2, 0);
  b.addObstacle('cannon', cannon);

  const clouds = createWispyCloudLayer(6, 18, 36);
  b.group.add(clouds.group);

  // GPU-instanced 3D clearing grass, beach pebbles, surf foam & circling gulls
  const grassTufts = createInstancedGrass({
    count: 280,
    centerX: -0.6,
    centerZ: -0.9,
    maxRadius: 3.55,
    getGroundY,
    obstacles: b.obstacles,
    baseColor: 0x4d7a36,
    tipTint: 0x85a454,
    seed: 201,
  });
  b.group.add(grassTufts.mesh);

  const pebbles = createInstancedPebbles({
    count: 165,
    minRadius: islandRadius * 0.64,
    maxRadius: islandRadius * 1.02,
    getGroundY,
    obstacles: b.obstacles,
    colorA: 0x7e7970,
    colorB: 0xd4c6a8,
    seed: 202,
  });
  b.group.add(pebbles);

  // Tier-2 coastal ferns & shrubs framing the feathered grass clearing
  const ferns = createInstancedFerns({
    count: 55,
    centerX: -0.6,
    centerZ: -0.9,
    minRadius: 1.8,
    maxRadius: 3.7,
    getGroundY,
    obstacles: b.obstacles,
    seed: 203,
  });
  b.group.add(ferns);

  const shrubs = createInstancedBushes({
    count: 18,
    centerX: -0.6,
    centerZ: -0.9,
    minRadius: 2.2,
    maxRadius: 3.9,
    getGroundY,
    obstacles: b.obstacles,
    scaleRange: [0.55, 0.95],
    seed: 204,
  });
  b.group.add(shrubs);

  // Offshore weathered coastal sea-stacks outside playRadius
  for (const [cx, cz, s, ry] of [
    [-9.1, -4.6, 1.25, 0.5],
    [9.4, -3.4, 1.05, 1.9],
    [8.2, 5.8, 0.85, 2.7],
  ] as [number, number, number, number][]) {
    const cliff = createCoastalCliffCluster(s, 0x747a80);
    cliff.position.set(cx, 0, cz);
    cliff.rotation.y = ry;
    b.addDecorOnly(cliff);
  }

  const foam = createCoastalFoamRing(islandRadius, 2.7, -0.055);
  b.group.add(foam.mesh);

  const surfWaves = createAnimatedSurfWaves(islandRadius);
  b.group.add(surfWaves.group);

  const gulls = createCirclingSeagulls(4, 7.8, 6.4);
  b.group.add(gulls.group);

  return {
    id: 'pirate',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: islandRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      beamPivot.rotation.y += dt * 0.95;
      ship.position.y = -0.05 + Math.sin(elapsed * 1.6) * 0.1;
      ship.rotation.z = Math.sin(elapsed * 1.2) * 0.035;
      water.update(dt);
      clouds.update(dt);
      grassTufts.update(elapsed);
      foam.update(elapsed);
      surfWaves.update(elapsed);
      gulls.update(elapsed);
      pirateFire.update(elapsed);
    },
  };
}
