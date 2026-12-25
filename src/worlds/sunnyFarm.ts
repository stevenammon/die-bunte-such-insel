import * as THREE from 'three';
import { createWispyCloudLayer } from '../graphics/atmosphere';
import { createMeadowButterflies } from '../graphics/livingDetails';
import {
  createInstancedBushes,
  createInstancedGrass,
  createInstancedPebbles,
  createInstancedWildflowers,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createHaystack,
  createMedievalCart,
  createTimberFenceSegment,
  createWoodenCrateStack,
} from './shared/clutterProps';
import {
  createBarrel,
  createDistantTreeRing,
  createOakTree,
  createRock,
  createWideLandscapeTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import {
  createScannedWoodenBucket,
  upgradePropWithScannedGltf,
} from './shared/propAssets';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
} from './shared/materials';

export function buildSunnyFarmWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Sweeping sunny countryside hills & golden fields out to the horizon!
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'forest_valley',
    playRadius: playAreaRadius,
    surface: 'grass',
    innerColor: 0x7ba84e,
    midColor: 0xb8a852,
    outerColor: 0x4c7c38,
    hillAmp: 0.18,
    seed: 13.7,
    span: 124,
    repeat: [26, 26],
  });
  b.addGround(terrain);

  // Classic Red Wooden Farmhouse Barn + Galvanized Grain Silo (Beveled Gambrel Roof!)
  const barn = new THREE.Group();
  const redWood = pbrSurfaceMat('wood', { tint: 0xb83028, normalScale: 1.5, repeat: [3, 2] });
  const trimWhite = clearcoatMat(0xf4f6f8, 0.34, 0.05);
  const roofMat = pbrSurfaceMat('stone', { tint: 0x454e59, normalScale: 1.55, repeat: [3, 2] });
  const siloMetal = metalMat(0xc8d2dc, 0.26);

  // Gambrel barn wall silhouette extruded cleanly
  const barnShape = new THREE.Shape();
  barnShape.moveTo(-1.6, 0);
  barnShape.lineTo(1.6, 0);
  barnShape.lineTo(1.6, 1.85);
  barnShape.lineTo(1.18, 2.75);
  barnShape.lineTo(0, 3.22);
  barnShape.lineTo(-1.18, 2.75);
  barnShape.lineTo(-1.6, 1.85);
  barnShape.closePath();

  const barnGeo = new THREE.ExtrudeGeometry(barnShape, {
    depth: 2.45,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  barnGeo.translate(0, 0, -1.225);
  barn.add(new THREE.Mesh(barnGeo, redWood));

  // Overhanging gambrel slate roof panels
  const roofPlanes: [number, number, number, number][] = [
    [-1.44, 2.34, 1.1, 1.12],
    [1.44, 2.34, 1.1, -1.12],
    [-0.62, 3.04, 1.32, 0.42],
    [0.62, 3.04, 1.32, -0.42],
  ];
  for (const [rx, ry, rw, rz] of roofPlanes) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.1, 2.78), roofMat);
    slab.position.set(rx, ry, 0);
    slab.rotation.z = rz;
    barn.add(slab);
  }

  // White timber corner trim beams & gable fascia
  for (const sx of [-1.59, 1.59]) {
    for (const sz of [-1.24, 1.24]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.88, 0.11), trimWhite);
      trim.position.set(sx, 0.94, sz);
      barn.add(trim);
    }
  }

  // Roof ridge ventilation cupola
  const cupola = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.56), trimWhite);
  cupola.position.set(0, 3.42, 0);
  barn.add(cupola);
  const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 4), roofMat);
  cupolaRoof.rotation.y = Math.PI / 4;
  cupolaRoof.position.set(0, 3.82, 0);
  barn.add(cupolaRoof);

  // Overhanging wooden hayloft hoist beam
  const hoist = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.68), trimWhite);
  hoist.position.set(0, 2.94, 1.48);
  barn.add(hoist);

  // Iconic white X-braced sliding barn doors with frame
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.46, 0.08), trimWhite);
  doorFrame.position.set(0, 0.73, 1.25);
  barn.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.34, 0.1), redWood);
  door.position.set(0, 0.71, 1.26);
  barn.add(door);
  for (const ang of [0.68, -0.68]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.42, 0.12), trimWhite);
    brace.position.set(0, 0.71, 1.27);
    brace.rotation.z = ang;
    barn.add(brace);
  }
  const loftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.09), trimWhite);
  loftFrame.position.set(0, 2.1, 1.25);
  barn.add(loftFrame);
  const loftWin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.11), glowMat(0xffe08a, 1.35));
  loftWin.position.set(0, 2.1, 1.26);
  barn.add(loftWin);

  const barnLight = new THREE.PointLight(0xffd27d, 2.2, 7.5, 2);
  barnLight.position.set(0, 2.0, 1.9);
  barn.add(barnLight);

  // Galvanized Silo with horizontal rib rings standing beside the barn
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 3.1, 20), siloMetal);
  silo.position.set(2.25, 1.55, -0.2);
  barn.add(silo);
  for (const ry of [0.6, 1.35, 2.1, 2.85]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.022, 8, 22), siloMetal);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(2.25, ry, -0.2);
    barn.add(ring);
  }
  const siloCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.69, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    siloMetal,
  );
  siloCap.position.set(2.25, 3.1, -0.2);
  barn.add(siloCap);

  barn.position.set(-2.2, getGroundY(-2.2, -2.5) - 0.06, -2.5);
  barn.rotation.y = 0.28;
  upgradePropWithScannedGltf('red_barn', barn, 4.95, 0, 0);
  b.addObstacle('farm-barn', barn);

  // Tall spinning farm water-pump windmill!
  const mill = new THREE.Group();
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.55, 3.8, 6),
    metalMat(0x64748b, 0.42),
  );
  tower.position.y = 1.9;
  mill.add(tower);

  const rotorPivot = new THREE.Group();
  rotorPivot.position.set(0, 3.7, 0.36);
  const rotorMat = metalMat(0xdce4ec, 0.25);
  for (let i = 0; i < 8; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.03), rotorMat);
    const a = (i * Math.PI * 2) / 8;
    blade.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0);
    blade.rotation.z = a - Math.PI / 2;
    rotorPivot.add(blade);
  }
  mill.add(rotorPivot);
  mill.position.set(3.4, getGroundY(3.4, -2.8) - 0.06, -2.8);
  upgradePropWithScannedGltf('farm_windmill', mill, 4.55, -0.35, 0);
  b.addObstacle('farm-windmill', mill);

  // Round golden hay bale pedestal for the Straw Hat
  const hbX = 0.3;
  const hbZ = 1.65;
  const hayBale = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.85, 18),
    plushMat(0xd9a844, 0xfef08a, 0.94),
  );
  hayBale.position.set(hbX, getGroundY(hbX, hbZ) + 0.41, hbZ);
  const hbBox = b.addObstacle('farm-haybale-pedestal', hayBale);
  b.addAnchor('haybale-top', hbX, hbBox.max.y, hbZ);

  // Duck pond with wooden watering trough feel
  const pondX = 3.8;
  const pondZ = 3.2;
  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.08, 26),
    glassMat(0x38a3c7, 0.82, 0.06),
  );
  pond.position.set(pondX, getGroundY(pondX, pondZ) + 0.02, pondZ);
  b.addGround(pond);

  // Rich vegetable garden beds (carrots & cabbages!)
  const soilMat = pbrSurfaceMat('bark', { tint: 0x5c3e26, roughness: 0.95 });
  const garden = new THREE.Group();
  for (let r = 0; r < 2; r++) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.72), soilMat);
    bed.position.set(0, 0.1, r * 0.95 - 0.45);
    garden.add(bed);
    for (let c = 0; c < 4; c++) {
      const veg = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8),
        clearcoatMat(r === 0 ? 0x22c55e : 0xf97316, 0.36, 0.04),
      );
      veg.position.set(-0.75 + c * 0.5, 0.24, r * 0.95 - 0.45);
      garden.add(veg);
    }
  }
  garden.position.set(-2.9, getGroundY(-2.9, 3.2) - 0.04, 3.2);
  garden.rotation.y = 0.22;
  b.addObstacle('farm-veggie-garden', garden);

  // Wooden farm fences, haystacks, wooden cart, barrels & crates
  for (const [i, [fx, fz, ry]] of (
    [
      [-4.6, 0.6, 1.25],
      [1.8, 3.8, -0.35],
      [4.5, 0.2, -1.1],
      [-0.6, 4.7, 0.18],
    ] as [number, number, number][]
  ).entries()) {
    const fence = createTimberFenceSegment(2.3, false);
    fence.position.set(fx, getGroundY(fx, fz) - 0.04, fz);
    fence.rotation.y = ry;
    b.addObstacle(`farm-fence-${i}`, fence);
  }

  const cart = createMedievalCart(0.95);
  cart.position.set(2.3, getGroundY(2.3, 0.2) - 0.04, 0.2);
  cart.rotation.y = -0.5;
  b.addObstacle('farm-cart', cart);

  const hay1 = createHaystack(0.95);
  hay1.position.set(-4.3, getGroundY(-4.3, -2.4) - 0.04, -2.4);
  b.addObstacle('farm-hay-1', hay1);

  const crates = createWoodenCrateStack(0.86);
  crates.position.set(0.6, getGroundY(0.6, -3.5) - 0.04, -3.5);
  crates.rotation.y = 0.3;
  b.addObstacle('farm-crates', crates);

  const barrel = createBarrel(0.92);
  barrel.position.set(-1.5, getGroundY(-1.5, 0.9) - 0.04, 0.9);
  b.addObstacle('farm-barrel', barrel);

  for (const [i, [tx, tz, s]] of (
    [
      [-5.4, 2.8, 1.05],
      [5.4, -1.8, 1.08],
      [4.8, 4.2, 0.92],
      [-4.8, -4.4, 1.0],
    ] as [number, number, number][]
  ).entries()) {
    const oak = createOakTree(s, i % 2 === 0 ? 0x4d8438 : 0x629640);
    oak.position.set(tx, getGroundY(tx, tz) - 0.06, tz);
    b.addObstacle(`farm-oak-${i}`, oak, 0.34);
  }

  const rock = createRock(0.95, 0x8a8c84);
  rock.position.set(-3.4, getGroundY(-3.4, 4.9) - 0.06, 4.9);
  b.addObstacle('farm-rock', rock);

  const clouds = createWispyCloudLayer(6, 19, 36);
  b.group.add(clouds.group);

  const grass = createInstancedGrass({
    count: 580,
    maxRadius: playAreaRadius * 1.25,
    getGroundY,
    obstacles: b.obstacles,
    baseColor: 0x528238,
    tipTint: 0x94ba4c,
    seed: 901,
  });
  b.group.add(grass.mesh);

  b.group.add(
    createInstancedBushes({
      count: 28,
      maxRadius: playAreaRadius * 1.2,
      getGroundY,
      obstacles: b.obstacles,
      seed: 902,
    }),
  );
  b.group.add(
    createInstancedWildflowers({
      count: 130,
      maxRadius: playAreaRadius * 1.2,
      getGroundY,
      obstacles: b.obstacles,
      palette: [0xfacc15, 0xf8fafc, 0xfb7185, 0x60a5fa],
      seed: 903,
    }),
  );
  b.group.add(
    createInstancedPebbles({
      count: 110,
      minRadius: 0.8,
      maxRadius: playAreaRadius * 1.15,
      getGroundY,
      obstacles: b.obstacles,
      seed: 904,
    }),
  );

  // Rolling sunny countryside orchards & woods to the horizon
  b.group.add(
    createDistantTreeRing({
      count: 95,
      minRadius: 13.0,
      maxRadius: 43,
      getGroundY,
      style: 'oak',
      foliageColorA: 0x3e6e32,
      foliageColorB: 0x649442,
      seed: 911,
    }),
  );

  const bucket = createScannedWoodenBucket(1.1);
  bucket.position.set(-0.65, getGroundY(-0.65, -0.85) - 0.02, -0.85);
  b.addDecorOnly(bucket);

  const butterflies = createMeadowButterflies(5, getGroundY);
  b.group.add(butterflies.group);

  return {
    id: 'farm',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: playAreaRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      rotorPivot.rotation.z -= dt * 1.45;
      clouds.update(dt);
      grass.update(elapsed);
      butterflies.update(elapsed);
    },
  };
}
