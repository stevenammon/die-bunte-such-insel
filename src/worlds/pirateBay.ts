import * as THREE from 'three';
import {
  createPhotorealWater,
  createWispyCloudLayer,
  WORLD_SKY_PRESETS,
} from '../graphics/atmosphere';
import {
  createCirclingSeagulls,
  createCoastalFoamRing,
  createInstancedGrass,
  createInstancedPebbles,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createBarrel,
  createOrganicIslandTerrain,
  createPalmTree,
  createRock,
  createWoodenPerchPost,
  WorldSceneBuilder,
} from './shared/helpers';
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

  // Organic coastal grass clearing with high-density vertices conforming seamlessly to terrain
  const grassGeo = new THREE.PlaneGeometry(8.2, 8.2, 40, 40);
  grassGeo.rotateX(-Math.PI / 2);
  const gPos = grassGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gPos.count; i++) {
    const lx = gPos.getX(i);
    const lz = gPos.getZ(i);
    const dist = Math.hypot(lx, lz);
    const ang = Math.atan2(lz, lx);
    const edgeR = 3.7 + 0.32 * Math.sin(ang * 3 + 1.1) + 0.18 * Math.cos(ang * 5);
    const gx = lx - 0.6;
    const gz = lz - 0.9;
    const baseY = getGroundY(gx, gz);
    // Smoothly tuck grass edge beneath sand beyond edgeR for a natural irregular turf boundary
    const offset = dist < edgeR ? 0.025 * (1 - (dist / edgeR) * 0.4) : -0.14;
    gPos.setY(i, baseY + offset);
  }
  grassGeo.computeVertexNormals();
  const grassPatch = new THREE.Mesh(
    grassGeo,
    pbrSurfaceMat('grass', { tint: 0x86a360, normalScale: 1.25, repeat: [5, 5] }),
  );
  grassPatch.position.set(-0.6, 0, -0.9);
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

  // Heavy masonry stone plinth at base
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.24, 0.55, 24),
    pbrSurfaceMat('stone', { tint: 0xa8a298, normalScale: 1.5 }),
  );
  plinth.position.y = 0.27;
  lighthouse.add(plinth);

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

  // Wrought-iron walkway gallery & railing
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

  // Glass lantern housing + glowing Fresnel core
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.72, 20),
    glassMat(0xfff4cc, 0.45, 0.06),
  );
  lanternGlass.position.y = 4.4;
  lighthouse.add(lanternGlass);

  const fresnelBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    glowMat(0xffea94, 1.8),
  );
  fresnelBulb.position.y = 4.4;
  lighthouse.add(fresnelBulb);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.76, 0.78, 20),
    pbrSurfaceMat('metal', { tint: 0x8f2c24, roughness: 0.45, metalness: 0.55 }),
  );
  roof.position.y = 5.14;
  lighthouse.add(roof);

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
  lighthouse.add(beamPivot);

  const lhX = 3.8;
  const lhZ = -2.7;
  lighthouse.position.set(lhX, getGroundY(lhX, lhZ) - 0.08, lhZ);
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

  ship.position.set(-7.6, -0.05, 5.2);
  ship.rotation.y = 0.72;
  b.addDecorOnly(ship);

  // Weathered wooden dock leading toward the ship
  const dock = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.4), deckWood);
    plank.position.set(0, 0.34, i * 0.46);
    dock.add(plank);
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
  ];
  rocks.forEach(([x, z], i) => {
    const r = createRock(0.95, 0x7e8388);
    r.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`pirate-rock-${i}`, r);
  });

  // Cast-iron Naval Cannon on timber carriage
  const cannon = new THREE.Group();
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.68), hullWood);
  carriage.position.y = 0.22;
  cannon.add(carriage);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.27, 1.32, 18),
    metalMat(0x283038, 0.34),
  );
  barrel.rotation.z = Math.PI / 2 - 0.18;
  barrel.position.set(0.2, 0.6, 0);
  cannon.add(barrel);
  const cnX = -0.2;
  const cnZ = 0.1;
  cannon.position.set(cnX, getGroundY(cnX, cnZ) - 0.04, cnZ);
  cannon.rotation.y = -0.9;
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

  const foam = createCoastalFoamRing(islandRadius, 2.7, -0.055);
  b.group.add(foam.mesh);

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
      gulls.update(elapsed);
    },
  };
}
