import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
  createTreeStump,
  createWoodenCrateStack,
  createWoodshed,
} from './shared/clutterProps';
import {
  createBuntingLine,
  createConnectedPath,
  createDirectionSignpost,
  createFairyPicnicRing,
  createMailboxVignette,
  createPathLantern,
} from './shared/storyVignettes';
import {
  createDistantTreeRing,
  createOakTree,
  createPineTree,
  createRock,
  createWideLandscapeTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import { getFoliageCardMaterial } from '../graphics/realisticShaders';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  pbrSurfaceMat,
  plushMat,
} from './shared/materials';
import { upgradePropWithScannedGltf } from './shared/propAssets';

function createRealisticMushroom(scale = 1, capColor = 0xb83228): THREE.Group {
  const g = new THREE.Group();
  const stemMat = plushMat(0xefe5ce, 0xfff8e7, 0.84);
  const gillMat = pbrSurfaceMat('fabric', { tint: 0xd8cab0, normalScale: 1.35 });

  // Gracefully curved, bulbous-base organic mushroom stem via LatheGeometry
  const stemPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.4, 0.04),
    new THREE.Vector2(0.34, 0.24),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.22, 1.02),
    new THREE.Vector2(0.29, 1.24),
  ];
  const stemGeo = new THREE.LatheGeometry(stemPts, 20);
  // Add gentle organic S-lean to stem
  const sp = stemGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i);
    sp.setX(i, sp.getX(i) + Math.sin(y * 2.2) * 0.08);
  }
  stemGeo.computeVertexNormals();
  g.add(new THREE.Mesh(stemGeo, stemMat));

  // Delicate skirt ring (annulus) around upper stem
  const skirt = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.16, 18, 1, true),
    stemMat,
  );
  skirt.position.set(0.04, 0.96, 0);
  g.add(skirt);

  // Pleated gills underneath the cap
  const gills = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.24, 0.16, 28),
    gillMat,
  );
  gills.position.set(0.04, 1.2, 0);
  g.add(gills);

  // Organic wavy mushroom cap dome
  const capGeo = new THREE.SphereGeometry(0.98, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const cp = capGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const z = cp.getZ(i);
    const ang = Math.atan2(z, x);
    const rimWave = Math.max(0, 1 - y / 0.55) * (0.06 * Math.sin(ang * 5) + 0.035 * Math.cos(ang * 8));
    cp.setXYZ(i, x * (1 + rimWave * 0.6), y + rimWave, z * (1 + rimWave * 0.6));
  }
  capGeo.computeVertexNormals();

  const cap = new THREE.Mesh(capGeo, clearcoatMat(capColor, 0.42, 0.04));
  cap.position.set(0.04, 1.18, 0);
  g.add(cap);

  // Varied organic cream velum spots seated flush on the wavy cap surface (never floating outside!)
  const dotMat = plushMat(0xf8f2e4, 0xffffff, 0.88);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const spotNormal = new THREE.Vector3();
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996; // Golden angle distribution
    const elev = 0.34 + (i / 12) * 0.88; // Strictly on upper dome (never past the rim)
    const baseR = 0.98;
    const rawX = Math.cos(elev) * Math.cos(a) * baseR;
    const rawY = Math.sin(elev) * baseR;
    const rawZ = Math.cos(elev) * Math.sin(a) * baseR;
    // Match exact capGeo rimWave surface displacement so every spot sits tightly on the cap
    const rimWave =
      Math.max(0, 1 - rawY / 0.55) * (0.06 * Math.sin(a * 5) + 0.035 * Math.cos(a * 8));
    const sx = rawX * (1 + rimWave * 0.6);
    const sy = rawY + rimWave;
    const sz = rawZ * (1 + rimWave * 0.6);

    const dotR = 0.058 + (i % 3) * 0.024;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(dotR, 12, 10), dotMat);
    // Flatten along Z (the surface-normal axis) so the lenticular spot hugs the curved cap
    dot.scale.set(1.15, 1.15, 0.3);
    // Embed slightly (0.985) so edges tuck cleanly into the cap with zero floating gap
    dot.position.set(0.04 + sx * 0.985, 1.18 + sy * 0.985, sz * 0.985);
    spotNormal.set(sx, sy, sz).normalize();
    dot.quaternion.setFromUnitVectors(zAxis, spotNormal);
    g.add(dot);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a smooth continuous meandering woodland brook mesh conforming cleanly to terrain height.
 */
function createContinuousBrook(
  getGroundY: (x: number, z: number) => number,
): THREE.Mesh {
  const segs = 48;
  const halfWidthBase = 0.66;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = THREE.MathUtils.lerp(-9.6, 8.6, t);
    const cx = Math.sin(z * 0.38) * 1.48;
    const dx = Math.cos(z * 0.38) * 1.48 * 0.38;
    const len = Math.hypot(dx, 1);
    const nx = 1 / len;
    const nz = -dx / len;
    // Gently widen into the forest pool at the front end (+Z)
    const hw = halfWidthBase * (0.85 + 0.22 * Math.sin(t * Math.PI * 3) + Math.pow(t, 4) * 1.65);

    const lx = cx - nx * hw;
    const lz = z - nz * hw;
    const rx = cx + nx * hw;
    const rz = z + nz * hw;
    const ly = getGroundY(lx, lz) + 0.045;
    const ry = getGroundY(rx, rz) + 0.045;
    const cy = Math.max(getGroundY(cx, z) + 0.055, (ly + ry) * 0.5);

    positions.push(lx, cy, lz, rx, cy, rz);
    uvs.push(0, t * 8, 1, t * 8);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x1688a2,
    roughness: 0.05,
    metalness: 0.12,
    transparent: true,
    opacity: 0.84,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.85,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.noShadowCast = true;
  return mesh;
}

export function buildMagicForestWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Full-horizon mossy fairy-tale forest clearing sloping into surrounding woodland hills (no ocean!)
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'forest_valley',
    playRadius: playAreaRadius,
    surface: 'grass',
    innerColor: 0x629648,
    midColor: 0x3e7034,
    outerColor: 0x264c28,
    hillAmp: 0.24,
    seed: 4.1,
    span: 122,
    repeat: [26, 26],
  });
  b.addGround(terrain);

  // Smooth continuous meandering woodland brook & lined river pebbles
  b.addGround(createContinuousBrook(getGroundY));
  for (let i = -8; i <= 7; i++) {
    const bz = i * 1.1;
    const bx = Math.sin(bz * 0.38) * 1.48;
    const side = i % 2 === 0 ? 1 : -1;
    const bankRock = createRock(0.22 + (Math.abs(i) % 3) * 0.05, 0x7e857b);
    bankRock.position.set(
      bx + side * 0.78,
      getGroundY(bx + side * 0.78, bz) - 0.03,
      bz,
    );
    b.addDecorOnly(bankRock);
  }

  // Arched Timber Footbridge with rope-and-post handrails
  const timber = pbrSurfaceMat('wood', { tint: 0x7c593c, normalScale: 1.45 });
  const bridge = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const archY = 0.28 - Math.abs(i) * 0.045;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 1.38), timber);
    plank.position.set(i * 0.36, archY, 0);
    bridge.add(plank);
  }
  for (const sz of [-0.66, 0.66]) {
    for (const px of [-0.95, 0, 0.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.62, 8), timber);
      post.position.set(px, 0.45 - Math.abs(px) * 0.1, sz);
      bridge.add(post);
    }
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.98, 0.64, sz),
      new THREE.Vector3(0, 0.78, sz),
      new THREE.Vector3(0.98, 0.64, sz),
    ]);
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 12, 0.032, 6, false), timber));
  }
  bridge.position.set(0.3, getGroundY(0.3, 1.1), 1.1);
  upgradePropWithScannedGltf('wooden_bridge', bridge, 2.7, 0, -0.04);
  b.addDecorOnly(bridge);

  // Ancient Gnarled Woodland Treehouse with spreading limbs, botanical leaf canopy & glowing fairy lights!
  const treehouse = new THREE.Group();
  const barkMat = pbrSurfaceMat('bark', { tint: 0x6b503b, normalScale: 1.65, repeat: [2, 3] });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.56, 3.05, 18), barkMat);
  trunk.position.y = 1.52;
  treehouse.add(trunk);

  // Spreading gnarled surface roots gripping the forest floor
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + 0.3;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.12, 0.62, Math.sin(a) * 1.12),
      new THREE.Vector3(Math.cos(a) * 1.75, 0.18, Math.sin(a) * 1.75),
      new THREE.Vector3(Math.cos(a) * 2.18, -0.08, Math.sin(a) * 2.18),
    ]);
    treehouse.add(new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 10, 0.145, 8, false), barkMat));
  }

  // Hobbit-style round wooden door with brass knob & arched doorframe
  const doorRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.06, 8, 20),
    pbrSurfaceMat('wood', { tint: 0x4f3622, normalScale: 1.4 }),
  );
  doorRing.position.set(0, 0.68, 1.38);
  treehouse.add(doorRing);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 18), timber);
  door.rotation.x = Math.PI / 2;
  door.position.set(0, 0.68, 1.34);
  treehouse.add(door);

  // Timber balcony & small wooden ladder
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.68), timber);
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

  const warmWin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), glowMat(0xffdf82, 1.8));
  warmWin.position.set(0.66, 1.92, 1.08);
  treehouse.add(warmWin);

  // Hanging warm fairy lanterns suspended by iron cords from balcony & overhanging boughs
  const lanternGlow = glowMat(0xffd275, 2.2);
  const lanternIron = pbrSurfaceMat('bark', { tint: 0x262930, roughness: 0.45 });
  for (const [fx, fy, fz, cordH] of [
    [-0.18, 1.32, 1.62, 0.22],
    [1.06, 1.32, 1.62, 0.22],
    [1.12, 2.52, 1.52, 0.52],
    [-1.25, 2.58, 1.18, 0.56],
  ] as [number, number, number, number][]) {
    const lantern = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, cordH, 6), lanternIron);
    cord.position.y = cordH * 0.5 + 0.08;
    lantern.add(cord);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.065, 8), lanternIron);
    cap.position.y = 0.09;
    lantern.add(cap);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.11, 10), lanternGlow);
    lantern.add(bulb);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.025, 8), lanternIron);
    base.position.y = -0.062;
    lantern.add(base);
    lantern.position.set(fx, fy, fz);
    treehouse.add(lantern);
  }
  const treeLight = new THREE.PointLight(0xffcf70, 2.4, 7.6, 2);
  treeLight.position.set(0.2, 1.85, 1.85);
  treehouse.add(treeLight);

  // Spreading ancient oak canopy limbs + lush botanical alpha-cutout leaf cards (NO blob sphere!)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + 0.2;
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.65, 2.75, Math.sin(a) * 0.65),
      new THREE.Vector3(Math.cos(a) * 1.45, 3.25, Math.sin(a) * 1.45),
      new THREE.Vector3(Math.cos(a) * 2.1, 3.68, Math.sin(a) * 2.1),
    ]);
    treehouse.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.2, 7, false), barkMat));
  }

  const innerCoreMat = pbrSurfaceMat('foliage', { tint: 0x2c562c, normalScale: 1.5 });
  const canopyCore = new THREE.Mesh(new THREE.SphereGeometry(1.38, 16, 12), innerCoreMat);
  canopyCore.scale.set(1.28, 0.72, 1.25);
  canopyCore.position.y = 3.72;
  treehouse.add(canopyCore);

  const canopyLeafMat = getFoliageCardMaterial('oak', 0x72b852, 0.055);
  const canopyParts: THREE.BufferGeometry[] = [];
  const cardDummy = new THREE.Object3D();
  for (let i = 0; i < 28; i++) {
    const a = i * 2.39996;
    const ring = i < 8 ? 0.65 : i < 18 ? 1.55 : 2.15;
    const cy = i < 8 ? 4.65 : i < 18 ? 4.12 : 3.45;
    cardDummy.position.set(
      Math.cos(a) * ring,
      cy + ((i % 3) - 1) * 0.22,
      Math.sin(a) * ring,
    );
    cardDummy.rotation.set(
      0.35 + (i % 4) * 0.34,
      a + (i % 2) * 1.1,
      ((i % 3) - 1) * 0.35,
    );
    cardDummy.scale.setScalar(0.85 + (i % 3) * 0.16);
    cardDummy.updateMatrix();
    const gPart = new THREE.PlaneGeometry(1.95, 1.95);
    gPart.applyMatrix4(cardDummy.matrix);
    canopyParts.push(gPart);
  }
  const mergedCanopyGeo = mergeGeometries(canopyParts, false);
  for (const gPart of canopyParts) gPart.dispose();
  if (mergedCanopyGeo) {
    const canopyMesh = new THREE.Mesh(mergedCanopyGeo, canopyLeafMat);
    canopyMesh.userData.noShadowCast = true;
    treehouse.add(canopyMesh);
  }

  treehouse.position.set(-1.6, getGroundY(-1.6, -3.4) - 0.1, -3.4);
  b.addObstacle('fairy-treehouse', treehouse, 0.35);

  // Realistic Forest Mushrooms & Fairytale Mushroom House (real CC0 sculpted GLBs live!)
  const m1 = createRealisticMushroom(1.15, 0xc92c28);
  m1.position.set(3.6, getGroundY(3.6, -2.5) - 0.06, -2.5);
  const mush1Box = b.addObstacle('giant-mushroom-1', m1, 0.18);
  b.addAnchor('mushroom-cap', 3.6, mush1Box.max.y, -2.5);
  upgradePropWithScannedGltf('red_toadstool', m1, 2.32, 0.4, 0);

  const m2 = createRealisticMushroom(0.88, 0x9b4682);
  m2.position.set(-4.3, getGroundY(-4.3, 1.4) - 0.06, 1.4);
  b.addObstacle('giant-mushroom-2', m2, 0.14);
  upgradePropWithScannedGltf('mushroom_house', m2, 2.55, 0.55, 0);

  const m3 = createRealisticMushroom(0.75, 0xd46a28);
  m3.position.set(4.5, getGroundY(4.5, 2.2) - 0.06, 2.2);
  b.addObstacle('giant-mushroom-3', m3, 0.12);
  upgradePropWithScannedGltf('red_toadstool', m3, 2.2, -0.8, 0);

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
  upgradePropWithScannedGltf('crystal_cluster', crystals, 1.85, 0.3, 0);
  b.addObstacle('crystal-cluster', crystals);

  // Mossy fallen bark log (upgraded live with real CC0 fallen-tree-log GLB!)
  const logGroup = new THREE.Group();
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.2, 16), barkMat);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.4;
  logGroup.add(log);
  logGroup.position.set(-3.1, getGroundY(-3.1, 4.1) - 0.04, 4.1);
  logGroup.rotation.y = 0.4;
  upgradePropWithScannedGltf('fallen_log', logGroup, 2.35, 0, -0.02);
  b.addObstacle('mossy-log', logGroup);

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

  // Connected magical stepping-stone trail linking Treehouse door -> Bridge -> Mushroom House, Toadstools & Crystal Spring
  b.addGround(
    createConnectedPath(
      [
        [
          [-1.5, -1.8],
          [-0.6, -0.4],
          [0.3, 1.1],
          [1.6, 2.5],
          [2.5, 3.6],
        ],
        [
          [-0.6, -0.4],
          [-2.0, 0.5],
          [-3.4, 1.4],
        ],
        [
          [-0.6, -0.4],
          [1.4, -1.2],
          [2.9, -2.0],
        ],
      ],
      getGroundY,
      { style: 'stepping_stones', width: 0.85, tint: 0xc2bcb0 },
    ),
  );

  // Playful Fairy Picnic Ring (stump table + 3 mushroom stools + golden teapot) beside the stream
  const fairyPicnic = createFairyPicnicRing();
  fairyPicnic.position.set(1.8, getGroundY(1.8, -3.6) - 0.04, -3.6);
  b.addObstacle('fairy-picnic-ring', fairyPicnic);

  // Cute fairy mailbox right beside the Mushroom House entrance!
  const fairyMailbox = createMailboxVignette(0xec4899);
  fairyMailbox.position.set(-3.1, getGroundY(-3.1, 2.2) - 0.03, 2.2);
  fairyMailbox.rotation.y = 0.7;
  b.addObstacle('fairy-mailbox', fairyMailbox);

  // Trail intersection signpost & 3 glowing fairy path lanterns marking bridge & entrances
  const forestSign = createDirectionSignpost(0x755236);
  forestSign.position.set(-0.9, getGroundY(-0.9, 0.5) - 0.03, 0.5);
  b.addObstacle('forest-signpost', forestSign);

  for (const [idx, [lx, lz, ry]] of (
    [
      [-0.85, 1.45, 0.4],
      [1.45, 0.85, -2.6],
      [-2.4, -1.5, 0.8],
    ] as [number, number, number][]
  ).entries()) {
    const lamp = createPathLantern(0xffe08a, 'wood');
    lamp.position.set(lx, getGroundY(lx, lz) - 0.03, lz);
    lamp.rotation.y = ry;
    b.addObstacle(`forest-lantern-${idx}`, lamp);
  }

  // Cheerful fairy bunting garlands strung from Treehouse eaves to Giant Mushroom & Mushroom House
  b.addDecorOnly(
    createBuntingLine(
      [-0.4, getGroundY(-1.6, -3.4) + 2.6, -2.4],
      [3.1, getGroundY(3.6, -2.5) + 2.0, -2.2],
      [0xf472b6, 0xfacc15, 0x38bdf8, 0xa78bfa, 0x4ade80],
      0.55,
    ),
  );

  const woodshed = createWoodshed(0.9, false);
  woodshed.position.set(-4.5, getGroundY(-4.5, 3.2) - 0.04, 3.2);
  woodshed.rotation.y = 0.8;
  b.addObstacle('forest-woodshed', woodshed);

  const crates = createWoodenCrateStack(0.8);
  crates.position.set(3.2, getGroundY(3.2, 1.4) - 0.04, 1.4);
  crates.rotation.y = -0.3;
  b.addObstacle('forest-crates', crates);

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
