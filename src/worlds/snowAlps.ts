import * as THREE from 'three';
import { createWispyCloudLayer } from '../graphics/atmosphere';
import { createSoaringEagles } from '../graphics/livingDetails';
import {
  createChimneySmoke,
  createInstancedPebbles,
} from '../graphics/microDetails';
import type { BuiltWorld } from '../types/game';
import {
  createWoodenCrateStack,
  createWoodshed,
} from './shared/clutterProps';
import {
  createBuntingLine,
  createConnectedPath,
  createFunctionalFenceEnclosure,
  createMailboxVignette,
  createPathLantern,
  createSnowmanGuard,
} from './shared/storyVignettes';
import {
  createDistantTreeRing,
  createPineTree,
  createRock,
  createWideLandscapeTerrain,
  WorldSceneBuilder,
} from './shared/helpers';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
} from './shared/materials';
import { upgradePropWithScannedGltf } from './shared/propAssets';

export function buildSnowAlpsWorld(): BuiltWorld {
  const b = new WorldSceneBuilder();
  const playAreaRadius = 7.6;

  // Full-horizon high alpine snowy valley ringed by dramatic snow-capped mountain peaks!
  const { mesh: terrain, getGroundY } = createWideLandscapeTerrain({
    mode: 'alpine_peaks',
    playRadius: playAreaRadius,
    surface: 'snow',
    innerColor: 0xf2f7fd,
    midColor: 0x6e7b8a,
    outerColor: 0xdce6f2,
    peakColor: 0xfafdff,
    hillAmp: 0.24,
    seed: 6.3,
    span: 126,
    repeat: [26, 26],
  });
  b.addGround(terrain);

  // Glossy translucent frozen alpine skating tarn
  const pondX = 3.2;
  const pondZ = 2.8;
  const icePond = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.05, 0.06, 36),
    glassMat(0x8ecae6, 0.82, 0.05),
  );
  icePond.position.set(pondX, getGroundY(pondX, pondZ) + 0.015, pondZ);
  b.addGround(icePond);

  // Authentic Timber & Stone Alpine Ski Chalet
  const chalet = new THREE.Group();
  const timber = pbrSurfaceMat('wood', { tint: 0x7c5536, normalScale: 1.5, repeat: [3, 2] });
  const stone = pbrSurfaceMat('stone', { tint: 0x9aa0a6, normalScale: 1.5 });
  const snowMat = pbrSurfaceMat('snow', { tint: 0xf4f8fc, normalScale: 1.0 });

  const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.5, 2.3), stone);
  stoneBase.position.y = 0.25;
  chalet.add(stoneBase);

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.35, 2.18), timber);
  body.position.y = 1.15;
  chalet.add(body);

  // Snow-laden overhanging alpine chalet roof
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 2.75), snowMat);
  roofL.position.set(-0.78, 2.18, 0);
  roofL.rotation.z = 0.55;
  chalet.add(roofL);

  const roofR = roofL.clone();
  roofR.position.x = 0.78;
  roofR.rotation.z = -0.55;
  chalet.add(roofR);

  const chaletDoor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.12), timber);
  chaletDoor.position.set(0, 0.72, 1.11);
  chalet.add(chaletDoor);

  const warmWin = glowMat(0xffd97d, 1.55);
  for (const wx of [-0.8, 0.8]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.1), timber);
    frame.position.set(wx, 1.18, 1.11);
    chalet.add(frame);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.12), warmWin);
    w.position.set(wx, 1.18, 1.11);
    chalet.add(w);
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.4, 0.14), timber);
    mV.position.set(wx, 1.18, 1.11);
    const mH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.14), timber);
    mH.position.set(wx, 1.18, 1.11);
    chalet.add(mV, mH);
  }

  // Cozy warm PointLight spilling golden window glow onto the snow
  const chaletLight = new THREE.PointLight(0xffcf7a, 2.2, 7.0, 2);
  chaletLight.position.set(0, 1.35, 1.65);
  chalet.add(chaletLight);

  // Translucent crystalline icicles hanging along the front chalet roof eaves
  const icicleMat = glassMat(0xd6f0ff, 0.72, 0.04);
  for (let i = -3; i <= 3; i++) {
    const ic = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.22 + (Math.abs(i) % 2) * 0.1, 6),
      icicleMat,
    );
    ic.rotation.x = Math.PI;
    ic.position.set(i * 0.28, 1.68 + (1 - Math.abs(i) / 3) * 0.45, 1.32);
    chalet.add(ic);
  }

  // Neatly stacked firewood logs sheltered against side wall
  const logMat = pbrSurfaceMat('bark', { tint: 0x6b4a2e, normalScale: 1.4 });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3 - row; col++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.56, 8), logMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(1.48, 0.54 + row * 0.11, -0.35 + col * 0.13 + row * 0.06);
      chalet.add(log);
    }
  }

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.05, 0.4), stone);
  chimney.position.set(0.66, 2.48, -0.45);
  chalet.add(chimney);

  chalet.position.set(-2.5, getGroundY(-2.5, -2.2) - 0.08, -2.2);
  chalet.rotation.y = 0.4;
  upgradePropWithScannedGltf('alpine_chalet', chalet, 3.65, 0, 0);
  b.addObstacle('alpine-chalet', chalet);

  // Carved Snow-Block Igloo
  const igloo = new THREE.Group();
  const iglooMat = pbrSurfaceMat('stone', { tint: 0xe6f0fa, normalScale: 1.0, roughness: 0.72 });
  const iglooDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.36, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    iglooMat,
  );
  igloo.add(iglooDome);
  const tunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.5, 0.88, 16, 1, false, 0, Math.PI),
    iglooMat,
  );
  tunnel.rotation.z = Math.PI / 2;
  tunnel.rotation.y = Math.PI / 2;
  tunnel.position.set(0, 0.0, 1.2);
  igloo.add(tunnel);
  igloo.position.set(3.2, getGroundY(3.2, -2.5) - 0.06, -2.5);
  igloo.rotation.y = -0.5;
  upgradePropWithScannedGltf('snow_igloo', igloo, 2.75, 0, 0);
  b.addObstacle('igloo', igloo);

  // Weathered Wooden Trail Signpost (with snowflake crystal anchor on top)
  const signPost = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.75, 14), timber);
  pole.position.y = 0.875;
  signPost.add(pole);
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.3, 0.08), timber);
  board.position.set(0.2, 1.32, 0.08);
  signPost.add(board);
  const spX = -0.3;
  const spZ = 1.4;
  signPost.position.set(spX, getGroundY(spX, spZ) - 0.04, spZ);
  const signBox = b.addObstacle('alpine-signpost', signPost);
  b.addAnchor('signpost-top', spX, signBox.max.y, spZ);

  // Brushed-Steel Alpine Gondola Lift Tower
  const lift = new THREE.Group();
  const steel = metalMat(0x525e6c, 0.34);
  const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 3.45, 14), steel);
  pylon.position.y = 1.72;
  lift.add(pylon);
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 0.18), steel);
  crossbar.position.y = 3.38;
  lift.add(crossbar);

  const gondolaPivot = new THREE.Group();
  gondolaPivot.position.set(0.85, 3.32, 0);
  const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), steel);
  hanger.position.y = -0.36;
  hanger.userData.preserveOnUpgrade = true;
  gondolaPivot.add(hanger);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.66, 0.62),
    clearcoatMat(0xb82c24, 0.18, 0.42),
  );
  cabin.position.y = -0.96;
  gondolaPivot.add(cabin);
  const cabinWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.24, 0.5),
    glassMat(0xbadbf2, 0.65, 0.06),
  );
  cabinWin.position.y = -0.88;
  gondolaPivot.add(cabinWin);
  upgradePropWithScannedGltf('ski_gondola', gondolaPivot, 1.15, 0, -1.42);
  lift.add(gondolaPivot);

  lift.position.set(0.5, getGroundY(0.5, -4.6) - 0.06, -4.6);
  b.addObstacle('ski-lift', lift);

  // Snow-dusted Realistic Alpine Spruce Forest
  for (const [i, [x, z, s]] of (
    [
      [-5.4, 0.4, 1.1],
      [-4.8, 3.5, 0.95],
      [5.4, -0.3, 1.05],
      [-1.4, -5.6, 1.0],
      [4.6, -4.5, 0.92],
    ] as [number, number, number][]
  ).entries()) {
    const p = createPineTree(s, true, 0x2c5646);
    p.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`snow-pine-${i}`, p, 0.34);
  }

  for (const [i, [x, z]] of (
    [
      [-2.8, 4.9],
      [5.8, 2.2],
      [0.6, 5.2],
      [-4.6, -3.8],
    ] as [number, number][]
  ).entries()) {
    const r = createRock(0.95, 0xb8c4d0);
    r.position.set(x, getGroundY(x, z) - 0.06, z);
    b.addObstacle(`ice-rock-${i}`, r);
  }

  // Dense Alpine Wimmelbild cover props
  const shed = createWoodshed(0.95, true);
  shed.position.set(-4.3, getGroundY(-4.3, -1.6) - 0.04, -1.6);
  shed.rotation.y = 0.6;
  b.addObstacle('alps-woodshed', shed);

  const crates = createWoodenCrateStack(0.84);
  crates.position.set(1.2, getGroundY(1.2, -1.8) - 0.04, -1.8);
  crates.rotation.y = 0.35;
  b.addObstacle('alps-crates', crates);

  // Connected cleared alpine boardwalk & snow trail from Chalet door -> Signpost -> Igloo, Ski-Lift & Ice Pond!
  b.addGround(
    createConnectedPath(
      [
        [
          [-2.0, -0.9],
          [-1.1, 0.3],
          [-0.3, 1.4],
          [1.2, 1.6],
          [2.1, 2.3],
        ],
        [
          [-0.3, 1.4],
          [1.3, 0.0],
          [2.5, -1.5],
        ],
        [
          [-0.3, 1.4],
          [0.1, -1.5],
          [0.5, -4.0],
        ],
      ],
      getGroundY,
      { style: 'plank_boardwalk', width: 0.82, tint: 0x8d6846, borderTint: 0xdce8f5 },
    ),
  );

  // Functional snow-capped Chalet Courtyard & Ice-Pond Wooden Safety Fence (replaces isolated wall/fences!)
  const chaletFence = createFunctionalFenceEnclosure(
    [
      [-4.1, 0.1],
      [-3.5, 2.4],
      [-1.3, 3.0],
    ],
    getGroundY,
    { snowy: true, height: 0.78 },
  );
  b.addObstacle('alps-chalet-fence', chaletFence);

  // Second upper Ski-Lift Mountain Pylon + tensioned Steel Cable so the gondola glides logically along a real cable!
  const upperLiftX = 4.6;
  const upperLiftZ = -5.6;
  const upperLiftY = getGroundY(upperLiftX, upperLiftZ);
  const upperPylon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 3.6, 12),
    metalMat(0x525e6c, 0.34),
  );
  upperPylon.position.set(upperLiftX, upperLiftY + 1.75, upperLiftZ);
  b.addDecorOnly(upperPylon);
  const upperBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.14, 0.16),
    metalMat(0x525e6c, 0.34),
  );
  upperBar.position.set(upperLiftX, upperLiftY + 3.48, upperLiftZ);
  b.addDecorOnly(upperBar);

  const cableStart = new THREE.Vector3(0.5 + 0.85, getGroundY(0.5, -4.6) + 3.28, -4.6);
  const cableEnd = new THREE.Vector3(upperLiftX, upperLiftY + 3.42, upperLiftZ);
  const cableCurve = new THREE.CatmullRomCurve3([
    cableStart,
    cableStart.clone().lerp(cableEnd, 0.5).add(new THREE.Vector3(0, -0.22, 0)),
    cableEnd,
  ]);
  b.addDecorOnly(
    new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 14, 0.022, 6, false),
      metalMat(0x1f2937, 0.3),
    ),
  );

  // Cute alpine mailbox right beside the Chalet front door + greeting Snowman Guard beside the Ice Pond!
  const alpsMailbox = createMailboxVignette(0xdc2626);
  alpsMailbox.position.set(-1.35, getGroundY(-1.35, -0.8) - 0.03, -0.8);
  alpsMailbox.rotation.y = 0.5;
  b.addObstacle('alps-mailbox', alpsMailbox);

  const snowmanGuard = createSnowmanGuard();
  snowmanGuard.position.set(0.6, getGroundY(0.6, 3.1) - 0.03, 3.1);
  snowmanGuard.rotation.y = 0.45;
  b.addObstacle('alps-snowman-guard', snowmanGuard);

  // Warm Alpine Path Lanterns & cheerful Ski-Festival Bunting
  for (const [idx, [lx, lz, ry]] of (
    [
      [-1.1, 1.2, 0.2],
      [2.1, -0.9, -2.5],
    ] as [number, number, number][]
  ).entries()) {
    const lamp = createPathLantern(0xffd97d, 'wood');
    lamp.position.set(lx, getGroundY(lx, lz) - 0.03, lz);
    lamp.rotation.y = ry;
    b.addObstacle(`alps-lantern-${idx}`, lamp);
  }
  b.addDecorOnly(
    createBuntingLine(
      [-1.5, getGroundY(-2.5, -2.2) + 2.3, -1.2],
      [-0.3, getGroundY(-0.3, 1.4) + 1.65, 1.4],
      [0xdc2626, 0x38bdf8, 0xfacc15, 0xffffff],
      0.38,
    ),
  );

  // Fine drifting snowflakes
  const snowCount = 110;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = Math.sqrt((i + 0.5) / snowCount) * 9.0;
    snowPos[i * 3] = Math.cos(a) * r;
    snowPos[i * 3 + 1] = 1.5 + (i % 10) * 0.85;
    snowPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.78 }),
  );
  b.group.add(snowPoints);

  const clouds = createWispyCloudLayer(5, 19, 36);
  b.group.add(clouds.group);

  const icyPebbles = createInstancedPebbles({
    count: 115,
    minRadius: playAreaRadius * 0.72,
    maxRadius: playAreaRadius * 1.25,
    getGroundY,
    obstacles: b.obstacles,
    colorA: 0x7c8c9c,
    colorB: 0xdce8f4,
    seed: 501,
  });
  b.group.add(icyPebbles);

  // Dense snow-laden alpine pine forest lining the lower valley slopes up to the rocky peaks
  b.group.add(
    createDistantTreeRing({
      count: 120,
      minRadius: 11.8,
      maxRadius: 34,
      getGroundY,
      style: 'snow_pine',
      foliageColorA: 0x204438,
      foliageColorB: 0x345e4c,
      seed: 511,
      filter: (_x, z) => z < 26,
    }),
  );

  const smokeOrigin = new THREE.Vector3(-1.95, getGroundY(-2.5, -2.2) + 3.05, -2.7);
  const smoke = createChimneySmoke(smokeOrigin);
  b.group.add(smoke.group);

  const eagles = createSoaringEagles(2);
  b.group.add(eagles.group);

  return {
    id: 'alps',
    group: b.group,
    obstacles: b.obstacles,
    anchors: b.anchors,
    playRadius: playAreaRadius - 0.55,
    getGroundY,
    update: (elapsed, dt) => {
      // Smoothly glide the cable-car gondola back & forth along the tensioned steel cable!
      const rideT = 0.5 + 0.42 * Math.sin(elapsed * 0.42);
      const ridePos = cableCurve.getPoint(rideT);
      gondolaPivot.position.set(
        ridePos.x - lift.position.x,
        ridePos.y - lift.position.y,
        ridePos.z - lift.position.z,
      );
      gondolaPivot.rotation.z = Math.sin(elapsed * 1.8) * 0.08;
      clouds.update(dt);
      smoke.update(elapsed);
      eagles.update(elapsed);
      const posAttr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let y = posAttr.getY(i) - dt * 0.95;
        if (y < 0.6) y = 9.4;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    },
  };
}
