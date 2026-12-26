import * as THREE from 'three';
import { createWispyCloudLayer } from '../graphics/atmosphere';
import {
  createInstancedBushes,
  createInstancedFerns,
  createInstancedGrass,
  createInstancedPebbles,
  createInstancedWildflowers,
  createVolcanoPlume,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createTreeStump,
  createWoodenCrateStack,
  createWoodshed,
} from './shared/clutterProps';
import {
  createDistantTreeRing,
  createPalmTree,
  createRock,
  createWideLandscapeTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import { clearcoatMat, glassMat, glowMat, pbrSurfaceMat } from './shared/materials';
import { upgradePropWithScannedGltf } from './shared/propAssets';
import {
  createCampfireVignette,
  createConnectedPath,
  createDirectionSignpost,
  createFossilDigSite,
  createPathLantern,
} from './shared/storyVignettes';

export function buildDinoJungleWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Lush prehistoric jungle valley stretching to misty tropical hills
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'forest_valley',
    playRadius: playAreaRadius,
    surface: 'grass',
    innerColor: 0x5c8c3e,
    midColor: 0x3b682c,
    outerColor: 0x244622,
    hillAmp: 0.25,
    seed: 9.2,
    span: 124,
    repeat: [26, 26],
  });
  b.addGround(terrain);

  // Shimmering jungle lagoon pool
  const poolX = 3.2;
  const poolZ = 2.6;
  const poolY = getGroundY(poolX, poolZ);
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 1.9, 0.08, 30),
    glassMat(0x22999e, 0.82, 0.06),
  );
  pool.position.set(poolX, poolY + 0.03, poolZ);
  b.addGround(pool);

  // Rugged sculpted prehistoric basalt Volcano with recessed glowing caldera & lava rivulets (NO fused solid smoke!)
  const volcano = new THREE.Group();
  const basalt = pbrSurfaceMat('rock', { tint: 0x45403d, normalScale: 1.9, repeat: [5, 4] });
  const ashRock = pbrSurfaceMat('rock', { tint: 0x2d2928, normalScale: 1.7, repeat: [4, 3] });
  const lavaMat = glowMat(0xff5a1f, 2.25);

  const coneGeo = new THREE.CylinderGeometry(0.96, 2.95, 3.65, 36, 14, true);
  const vp = coneGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < vp.count; i++) {
    const x = vp.getX(i);
    const y = vp.getY(i);
    const z = vp.getZ(i);
    const ang = Math.atan2(z, x);
    const t = Math.max(0, Math.min(1, (y + 1.825) / 3.65)); // 0 bottom .. 1 rim
    // Sharp volcanic ridges, eroded gullies & jagged caldera rim
    const ridge =
      1 +
      0.13 * Math.sin(ang * 7 + t * 2.2) * (1 - t * 0.3) +
      0.065 * Math.cos(ang * 13 - t * 1.4);
    const flare = 1 + Math.pow(1 - t, 2.3) * 0.16;
    const rimJagged = t > 0.88 ? Math.sin(ang * 5 + 0.6) * 0.17 + Math.cos(ang * 9) * 0.06 : 0;
    vp.setXYZ(i, x * ridge * flare, y + rimJagged, z * ridge * flare);
  }
  coneGeo.computeVertexNormals();
  const cone = new THREE.Mesh(coneGeo, basalt);
  cone.position.y = 1.82;
  volcano.add(cone);

  // Dark volcanic inner caldera wall + recessed glowing bubbling molten lava pool
  const innerRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.98, 0.42, 24, 1, true),
    ashRock,
  );
  innerRim.material.side = THREE.DoubleSide;
  innerRim.position.y = 3.44;
  volcano.add(innerRim);

  const crater = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.72, 0.16, 20), lavaMat);
  crater.position.y = 3.34;
  volcano.add(crater);

  // Jagged basalt boulders crowning the caldera rim for silhouette realism
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8 + 0.25;
    const rimRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.06, 1),
      ashRock,
    );
    rimRock.scale.set(1.2, 0.78, 1.0);
    rimRock.position.set(Math.cos(a) * 0.94, 3.55 + (i % 2) * 0.1, Math.sin(a) * 0.94);
    rimRock.rotation.set(i * 0.5, a, i * 0.3);
    volcano.add(rimRock);
  }

  // Two winding glowing magma rivulets trickling down the rocky flanks
  const lavaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 3.42, 0.88),
    new THREE.Vector3(0.32, 2.75, 1.4),
    new THREE.Vector3(0.08, 1.95, 1.88),
    new THREE.Vector3(0.28, 1.15, 2.34),
    new THREE.Vector3(0.14, 0.35, 2.78),
  ]);
  const lavaStream = new THREE.Mesh(
    new THREE.TubeGeometry(lavaCurve, 20, 0.12, 8, false),
    lavaMat,
  );
  volcano.add(lavaStream);

  const lavaBranch = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 2.75, 1.4),
    new THREE.Vector3(0.86, 2.15, 1.65),
    new THREE.Vector3(1.18, 1.42, 1.95),
    new THREE.Vector3(1.52, 0.65, 2.32),
  ]);
  volcano.add(new THREE.Mesh(new THREE.TubeGeometry(lavaBranch, 14, 0.075, 7, false), lavaMat));

  // Warm orange volcanic glow PointLight
  const volcLight = new THREE.PointLight(0xff6b2b, 2.9, 9.5, 2);
  volcLight.position.set(0, 4.1, 0);
  volcano.add(volcLight);

  const vx = -1.6;
  const vz = -3.1;
  const vy = getGroundY(vx, vz);
  volcano.position.set(vx, vy - 0.15, vz);
  b.addObstacle('dino-volcano', volcano, 0.25);

  // Dedicated flat basalt pedestal beside the volcano for the Volcano Ruby
  const ledge = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 1.15, 10), basalt);
  const lx = 0.65;
  const lz = -3.15;
  const ly = getGroundY(lx, lz);
  ledge.position.set(lx, ly + 0.56, lz);
  const ledgeBox = b.addObstacle('volcano-ledge-rock', ledge);
  b.addAnchor('volcano-ledge', lx, ledgeBox.max.y, lz);

  // Explorer research camp shelter & supply crates
  const camp = createWoodshed(0.95, false);
  camp.position.set(3.2, getGroundY(3.2, -2.4) - 0.04, -2.4);
  camp.rotation.y = -0.5;
  b.addObstacle('dino-explorer-camp', camp);

  const crates = createWoodenCrateStack(0.88);
  crates.position.set(-4.0, getGroundY(-4.0, 1.4) - 0.04, 1.4);
  crates.rotation.y = 0.4;
  b.addObstacle('dino-crates', crates);

  // Prehistoric stone arch & rib-like fossils
  const arch = new THREE.Group();
  const rockMat = pbrSurfaceMat('stone', { tint: 0x6f6c64, normalScale: 1.5 });
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 2.1, 10), rockMat);
    p.position.set(sx * 1.1, 1.05, 0);
    arch.add(p);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.5, 0.72), rockMat);
  top.position.y = 2.05;
  arch.add(top);
  arch.position.set(-3.2, getGroundY(-3.2, 3.6) - 0.08, 3.6);
  arch.rotation.y = 0.55;
  b.addObstacle('dino-stone-arch', arch);

  // Connected jungle explorer dirt trails linking Camp -> Fossil Dig Site -> Stone Arch, Lagoon & Volcano Pedestal!
  const jungleTrail = createConnectedPath(
    [
      [
        [2.7, -1.6],
        [1.2, -0.3],
        [0.15, 1.45],
        [-1.55, 2.55],
        [-3.0, 3.45],
      ],
      [
        [1.2, -0.3],
        [0.85, -1.6],
        [0.65, -2.55],
      ],
      [
        [0.15, 1.45],
        [1.45, 2.0],
        [2.15, 2.3],
      ],
    ],
    getGroundY,
    { style: 'dirt_trail', width: 0.92, tint: 0x8f714c, borderTint: 0x614a2f },
  );
  b.addGround(jungleTrail);

  // Playful roped Dinosaur Fossil Dig Site with exposed ribs right along the explorer trail!
  const digSite = createFossilDigSite();
  digSite.position.set(0.35, getGroundY(0.35, 3.65) - 0.04, 3.65);
  digSite.rotation.y = -0.22;
  b.addObstacle('dino-digsite', digSite);

  // Explorer research campfire with stew cauldron beside the camp shelter
  const dinoFire = createCampfireVignette(true);
  dinoFire.group.position.set(2.3, getGroundY(2.3, -1.55) - 0.04, -1.55);
  b.addObstacle('dino-campfire', dinoFire.group);

  const dinoSign = createDirectionSignpost(0x6e4c2e);
  dinoSign.position.set(0.95, getGroundY(0.95, 0.45) - 0.04, 0.45);
  b.addObstacle('dino-signpost', dinoSign);

  // Warm explorer torch lanterns framing the prehistoric Stone Arch entrance
  for (const [idx, [lx, lz, ry]] of (
    [
      [-2.15, 2.55, -0.6],
      [-4.1, 4.35, 2.4],
    ] as [number, number, number][]
  ).entries()) {
    const lantern = createPathLantern(0xffa94d, 'wood');
    lantern.position.set(lx, getGroundY(lx, lz) - 0.04, lz);
    lantern.rotation.y = ry;
    b.addObstacle(`dino-lantern-${idx}`, lantern);
  }

  for (const [i, [sx, sz, sc]] of (
    [
      [-1.1, 1.1, 1.05],
      [2.1, -0.4, 0.92],
      [4.9, 0.2, 0.98],
    ] as [number, number, number][]
  ).entries()) {
    const stump = createTreeStump(sc);
    stump.position.set(sx, getGroundY(sx, sz) - 0.04, sz);
    b.addObstacle(`dino-stump-${i}`, stump);
  }

  // Towering curved jungle palms & volcanic boulders
  for (const [i, [px, pz, s, ry]] of (
    [
      [-5.2, -1.6, 1.12, 0.4],
      [5.1, -2.1, 1.08, 2.1],
      [-4.6, 4.2, 0.95, 1.1],
      [5.2, 3.4, 1.0, 3.4],
      [1.2, -5.2, 1.05, 2.7],
      [-2.2, 5.2, 0.92, 0.9],
    ] as [number, number, number, number][]
  ).entries()) {
    const palm = createPalmTree(s);
    palm.position.set(px, getGroundY(px, pz) - 0.08, pz);
    palm.rotation.y = ry;
    b.addObstacle(`dino-palm-${i}`, palm, 0.35);
  }

  for (const [i, [rx, rz, rs]] of (
    [
      [-5.4, 1.2, 1.05],
      [1.8, -4.2, 0.95],
      [-0.5, 5.3, 0.9],
      [4.8, -4.1, 1.0],
    ] as [number, number, number][]
  ).entries()) {
    const rock = createRock(rs, 0x5c5852);
    rock.position.set(rx, getGroundY(rx, rz) - 0.08, rz);
    b.addObstacle(`dino-boulder-${i}`, rock);
  }

  // Circling friendly Pterodactyl gliding high above the volcano!
  const pteroPivot = new THREE.Group();
  pteroPivot.position.set(0, 6.2, 0);
  const ptero = new THREE.Group();
  const pteroMat = clearcoatMat(0xd97706, 0.32, 0.08);
  const pBody = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 8), pteroMat);
  pBody.rotation.x = Math.PI / 2;
  ptero.add(pBody);
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.34), pteroMat);
  wingL.position.set(-0.48, 0.04, 0);
  const wingR = wingL.clone();
  wingR.position.x = 0.48;
  ptero.add(wingL, wingR);
  ptero.position.set(6.4, 0, 0);
  upgradePropWithScannedGltf('pterodactyl', ptero, 2.55, 0, 0, true, {
    mode: 'wing_flap',
    freq: 5.2,
    amp: 0.44,
    torsoWidthRatio: 0.14,
  });
  pteroPivot.add(ptero);
  b.group.add(pteroPivot);

  // Detached rising volumetric smoke clouds + glowing orange embers floating freely above the open caldera!
  const smoke = createVolcanoPlume(new THREE.Vector3(vx, vy + 3.48, vz));
  b.group.add(smoke.group);

  const clouds = createWispyCloudLayer(6, 19, 38);
  b.group.add(clouds.group);

  const grass = createInstancedGrass({
    count: 640,
    maxRadius: playAreaRadius * 1.25,
    getGroundY,
    obstacles: b.obstacles,
    baseColor: 0x3b6e28,
    tipTint: 0x7cb342,
    scaleRange: [0.9, 1.6],
    seed: 701,
  });
  b.group.add(grass.mesh);

  b.group.add(
    createInstancedFerns({
      count: 140,
      maxRadius: playAreaRadius * 1.28,
      getGroundY,
      obstacles: b.obstacles,
      colorA: 0x265c28,
      colorB: 0x4f943c,
      seed: 702,
    }),
  );
  b.group.add(
    createInstancedBushes({
      count: 34,
      maxRadius: playAreaRadius * 1.2,
      getGroundY,
      obstacles: b.obstacles,
      colorA: 0x2e642a,
      colorB: 0x528836,
      seed: 703,
    }),
  );
  b.group.add(
    createInstancedWildflowers({
      count: 110,
      maxRadius: playAreaRadius * 1.15,
      getGroundY,
      obstacles: b.obstacles,
      palette: [0xf97316, 0xfacc15, 0xf43f5e, 0xe879f9],
      seed: 704,
    }),
  );
  b.group.add(
    createInstancedPebbles({
      count: 130,
      minRadius: 0.8,
      maxRadius: playAreaRadius * 1.2,
      getGroundY,
      obstacles: b.obstacles,
      colorA: 0x524c48,
      colorB: 0x867e76,
      seed: 705,
    }),
  );

  // Dense prehistoric jungle trees out to the horizon
  b.group.add(
    createDistantTreeRing({
      count: 115,
      minRadius: 12.2,
      maxRadius: 44,
      getGroundY,
      style: 'oak',
      foliageColorA: 0x224c24,
      foliageColorB: 0x3d7232,
      seed: 711,
    }),
  );
  b.group.add(
    createDistantTreeRing({
      count: 65,
      minRadius: 14.5,
      maxRadius: 46,
      getGroundY,
      style: 'pine',
      foliageColorA: 0x1e4428,
      foliageColorB: 0x2f5e34,
      seed: 712,
    }),
  );

  return {
    id: 'dino',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: playAreaRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      clouds.update(dt);
      smoke.update(elapsed);
      grass.update(elapsed);
      dinoFire.update(elapsed);
      // Gentle volcanic magma glow pulse inside the open caldera
      const heat = 0.88 + 0.22 * Math.sin(elapsed * 2.4) + 0.08 * Math.cos(elapsed * 5.7);
      lavaMat.emissiveIntensity = 2.1 * heat;
      volcLight.intensity = 2.75 * heat;
      // Negative Y-orbit moves (6.4, 0, 0) toward +Z so pterodactyl's +Z beak flies 100% forward!
      pteroPivot.rotation.y = -elapsed * 0.36;
      ptero.position.y = Math.sin(elapsed * 1.3) * 0.28 - Math.cos(elapsed * 5.2) * 0.12;
      ptero.rotation.z = 0.24 + Math.sin(elapsed * 2.1) * 0.07;
      wingL.rotation.z = Math.sin(elapsed * 5.2) * 0.36;
      wingR.rotation.z = -Math.sin(elapsed * 5.2) * 0.36;
    },
  };
}
