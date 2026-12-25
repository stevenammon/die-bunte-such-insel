import * as THREE from 'three';
import type { BuiltWorld, WorldId } from '../../types/game';
import {
  clearcoatMat,
  glassMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
  toyMat,
} from './materials';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildDecoyMesh(worldId: WorldId, variant: number): THREE.Group {
  const g = new THREE.Group();

  switch (worldId) {
    case 'island': {
      const kind = variant % 5;
      if (kind === 0) {
        // Colorful beach bucket
        const colors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b];
        const bucket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.1, 0.22, 12),
          clearcoatMat(colors[variant % colors.length], 0.25, 0.08),
        );
        bucket.position.y = 0.11;
        g.add(bucket);
      } else if (kind === 1) {
        // Beach towel roll
        const roll = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.085, 0.34, 12),
          plushMat(variant % 2 === 0 ? 0xfb7185 : 0x38bdf8, 0xffffff, 0.9),
        );
        roll.rotation.z = Math.PI / 2;
        roll.position.y = 0.085;
        g.add(roll);
      } else if (kind === 2) {
        // Coconut cluster
        const cocoMat = pbrSurfaceMat('bark', { tint: 0x6f472b, roughness: 0.9 });
        for (let i = 0; i < 2; i++) {
          const c = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), cocoMat);
          c.position.set(i * 0.15 - 0.07, 0.09, i * 0.05);
          g.add(c);
        }
      } else if (kind === 3) {
        // Striped coastal buoy
        const buoy = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 12, 10),
          clearcoatMat(variant % 2 === 0 ? 0xf97316 : 0x0ea5e9, 0.24, 0.1),
        );
        buoy.position.y = 0.13;
        g.add(buoy);
        const stripe = new THREE.Mesh(
          new THREE.TorusGeometry(0.125, 0.022, 8, 16),
          clearcoatMat(0xf8fafc, 0.3, 0.05),
        );
        stripe.rotation.x = Math.PI / 2;
        stripe.position.y = 0.13;
        g.add(stripe);
      } else {
        // Colorful sand shovel
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 0.32, 8),
          clearcoatMat(0xfacc15, 0.28, 0.06),
        );
        handle.rotation.z = 0.65;
        handle.position.y = 0.12;
        g.add(handle);
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.025, 0.14),
          clearcoatMat(0xec4899, 0.25, 0.08),
        );
        blade.position.set(0.13, 0.03, 0);
        g.add(blade);
      }
      break;
    }

    case 'pirate': {
      const kind = variant % 5;
      if (kind === 0) {
        // Coiled ship rope
        const ropeMat = pbrSurfaceMat('fabric', { tint: 0xc8a16b, roughness: 0.92 });
        for (let r = 0; r < 2; r++) {
          const coil = new THREE.Mesh(
            new THREE.TorusGeometry(0.16 - r * 0.04, 0.032, 8, 18),
            ropeMat,
          );
          coil.rotation.x = Math.PI / 2;
          coil.position.y = 0.035 + r * 0.05;
          g.add(coil);
        }
      } else if (kind === 1) {
        // Tinted sea-glass bottle (distinct from horizontal message bottle)
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.08, 0.26, 10),
          glassMat(variant % 2 === 0 ? 0x16a34a : 0x0284c7, 0.58, 0.1),
        );
        bottle.position.y = 0.13;
        g.add(bottle);
      } else if (kind === 2) {
        // Stacked cannonballs
        const iron = metalMat(0x2d343e, 0.42);
        for (const [x, y, z] of [
          [-0.08, 0.08, 0],
          [0.08, 0.08, 0],
          [0, 0.08, 0.13],
          [0, 0.2, 0.04],
        ]) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), iron);
          b.position.set(x, y, z);
          g.add(b);
        }
      } else if (kind === 3) {
        // Red/amber harbor cloth sack
        const sack = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.15, 1),
          plushMat(variant % 2 === 0 ? 0xb91c1c : 0xd97706, 0xfef3c7, 0.92),
        );
        sack.scale.set(1.1, 0.85, 0.95);
        sack.position.y = 0.12;
        g.add(sack);
      } else {
        // Small wooden harbor bucket
        const bucket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.11, 0.22, 12),
          pbrSurfaceMat('wood', { tint: 0x855834, roughness: 0.86 }),
        );
        bucket.position.y = 0.11;
        g.add(bucket);
      }
      break;
    }

    case 'forest': {
      const kind = variant % 5;
      if (kind === 0) {
        // Tiny red toadstool cluster
        const stemMat = toyMat(0xf5ead6, { roughness: 0.78 });
        const capMat = clearcoatMat(variant % 2 === 0 ? 0xdc2626 : 0xf97316, 0.32, 0.04);
        for (let i = 0; i < 2; i++) {
          const s = 0.8 + i * 0.28;
          const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.03 * s, 0.04 * s, 0.13 * s, 8),
            stemMat,
          );
          stem.position.set(i * 0.12 - 0.05, 0.065 * s, 0);
          g.add(stem);
          const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.095 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
            capMat,
          );
          cap.position.set(i * 0.12 - 0.05, 0.12 * s, 0);
          g.add(cap);
        }
      } else if (kind === 1) {
        // Wild berry bushlet
        const foliage = pbrSurfaceMat('foliage', { tint: 0x357a3c, roughness: 0.84 });
        const berry = clearcoatMat(variant % 2 === 0 ? 0xe11d48 : 0x7c3aed, 0.24, 0.05);
        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), foliage);
        tuft.scale.set(1.2, 0.75, 1.1);
        tuft.position.y = 0.11;
        g.add(tuft);
        for (let b = 0; b < 3; b++) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), berry);
          dot.position.set((b - 1) * 0.09, 0.18, 0.11);
          g.add(dot);
        }
      } else if (kind === 2) {
        // Mossy mini-stump
        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.16, 0.19, 10),
          pbrSurfaceMat('bark', { tint: 0x6b472a, roughness: 0.9 }),
        );
        stump.position.y = 0.095;
        g.add(stump);
      } else if (kind === 3) {
        // Glowing forest pebble cluster
        const stone = pbrSurfaceMat('stone', { tint: 0x7a887d, roughness: 0.85 });
        const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 1), stone);
        moss.scale.set(1.2, 0.65, 1.0);
        moss.position.y = 0.08;
        g.add(moss);
      } else {
        // Colorful woodland flower tuft
        const colors = [0xf472b6, 0xfacc15, 0x60a5fa, 0xc084fc];
        const bloom = clearcoatMat(colors[variant % colors.length], 0.35, 0.04);
        for (let f = 0; f < 3; f++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bloom);
          fl.position.set((f - 1) * 0.09, 0.08 + (f % 2) * 0.04, (f % 2) * 0.07);
          g.add(fl);
        }
      }
      break;
    }

    case 'space': {
      const kind = variant % 5;
      if (kind === 0) {
        // Energy battery canister
        const body = metalMat(0x475569, 0.35);
        const core = glowMat(variant % 2 === 0 ? 0x22d3ee : 0xf97316, 1.25);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), body);
        cyl.position.y = 0.12;
        g.add(cyl);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 14), core);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.14;
        g.add(ring);
      } else if (kind === 1) {
        // Small metal toolbox
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.14, 0.16),
          clearcoatMat(variant % 2 === 0 ? 0xe11d48 : 0xf59e0b, 0.26, 0.42),
        );
        box.position.y = 0.07;
        g.add(box);
      } else if (kind === 2) {
        // Mini sensor beacon cone
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.24, 10),
          clearcoatMat(0xf97316, 0.28, 0.18),
        );
        cone.position.y = 0.12;
        g.add(cone);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), glowMat(0x38bdf8, 1.4));
        tip.position.y = 0.25;
        g.add(tip);
      } else if (kind === 3) {
        // Dark lunar rock chip
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.15, 0),
          pbrSurfaceMat('stone', { tint: 0x525c70, roughness: 0.9 }),
        );
        rock.scale.set(1.2, 0.7, 1.0);
        rock.position.y = 0.09;
        g.add(rock);
      } else {
        // Cable spool
        const spool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.14, 12),
          metalMat(0x64748b, 0.4),
        );
        spool.position.y = 0.07;
        g.add(spool);
      }
      break;
    }

    case 'alps': {
      const kind = variant % 5;
      if (kind === 0) {
        // Bundled firewood logs
        const bark = pbrSurfaceMat('bark', { tint: 0x6c482c, roughness: 0.9 });
        for (let i = 0; i < 3; i++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.32, 8), bark);
          log.rotation.z = Math.PI / 2;
          log.position.set(0, 0.055 + (i === 2 ? 0.08 : 0), (i - 1) * 0.06);
          g.add(log);
        }
      } else if (kind === 1) {
        // Colorful alpine trail marker pole
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.028, 0.42, 8),
          clearcoatMat(variant % 2 === 0 ? 0xef4444 : 0xf59e0b, 0.28, 0.1),
        );
        pole.position.y = 0.21;
        g.add(pole);
      } else if (kind === 2) {
        // Rolled cozy wool blanket
        const roll = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.3, 12),
          plushMat(variant % 2 === 0 ? 0xdc2626 : 0x2563eb, 0xffffff, 0.92),
        );
        roll.rotation.z = Math.PI / 2;
        roll.position.y = 0.09;
        g.add(roll);
      } else if (kind === 3) {
        // Snow-capped cobble cairn
        const stone = pbrSurfaceMat('stone', { tint: 0x7b8794, roughness: 0.86 });
        const snow = pbrSurfaceMat('snow', { tint: 0xf8fbff, roughness: 0.55 });
        const s1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 1), stone);
        s1.scale.set(1.1, 0.65, 1.0);
        s1.position.y = 0.08;
        g.add(s1);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), snow);
        cap.scale.set(1.1, 0.45, 1.0);
        cap.position.y = 0.16;
        g.add(cap);
      } else {
        // Metallic thermos flask
        const flask = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.07, 0.25, 12),
          clearcoatMat(variant % 2 === 0 ? 0x16a34a : 0xea580c, 0.22, 0.45),
        );
        flask.position.y = 0.125;
        g.add(flask);
      }
      break;
    }

    case 'castle': {
      const kind = variant % 5;
      if (kind === 0) {
        // Clay amphora / jug
        const clay = toyMat(variant % 2 === 0 ? 0xb45309 : 0x9a3412, { roughness: 0.72 });
        const jug = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), clay);
        jug.scale.set(1, 1.25, 1);
        jug.position.y = 0.13;
        g.add(jug);
      } else if (kind === 1) {
        // Colorful fabric bolt (royal red / blue / emerald)
        const colors = [0xb91c1c, 0x1d4ed8, 0x047857, 0xa16207];
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.34, 12),
          plushMat(colors[variant % colors.length], 0xfef3c7, 0.9),
        );
        bolt.rotation.z = Math.PI / 2;
        bolt.position.y = 0.095;
        g.add(bolt);
      } else if (kind === 2) {
        // Basket of red apples
        const basket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.12, 0.16, 12),
          pbrSurfaceMat('wood', { tint: 0x9c6d3b, roughness: 0.88 }),
        );
        basket.position.y = 0.08;
        g.add(basket);
        const appleMat = clearcoatMat(0xdc2626, 0.22, 0.05);
        for (let a = 0; a < 3; a++) {
          const apple = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), appleMat);
          apple.position.set((a - 1) * 0.065, 0.18, (a % 2) * 0.05 - 0.02);
          g.add(apple);
        }
      } else if (kind === 3) {
        // Small wooden stool
        const wood = pbrSurfaceMat('wood', { tint: 0x7c5330, roughness: 0.85 });
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), wood);
        seat.position.y = 0.18;
        g.add(seat);
        for (let l = 0; l < 3; l++) {
          const ang = (l * Math.PI * 2) / 3;
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), wood);
          leg.position.set(Math.cos(ang) * 0.09, 0.09, Math.sin(ang) * 0.09);
          g.add(leg);
        }
      } else {
        // Iron-bound bucket
        const bucket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.1, 0.21, 12),
          pbrSurfaceMat('wood', { tint: 0x6f4b2d, roughness: 0.86 }),
        );
        bucket.position.y = 0.105;
        g.add(bucket);
      }
      break;
    }

    case 'dino': {
      const kind = variant % 4;
      if (kind === 0) {
        // Vibrant tropical bloom tuft
        const c = [0xf97316, 0xf43f5e, 0xe879f9, 0xfacc15][variant % 4];
        const bloom = clearcoatMat(c, 0.3, 0.05);
        for (let i = 0; i < 3; i++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), bloom);
          fl.position.set((i - 1) * 0.085, 0.09 + (i % 2) * 0.04, (i % 2) * 0.06);
          g.add(fl);
        }
      } else if (kind === 1) {
        // Basalt lava pebble
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.14, 0),
          pbrSurfaceMat('stone', { tint: 0x4b4644, roughness: 0.9 }),
        );
        rock.scale.set(1.2, 0.7, 1.0);
        rock.position.y = 0.08;
        g.add(rock);
      } else if (kind === 2) {
        // Rolled explorer map / canteen
        const canteen = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10),
          clearcoatMat(variant % 2 === 0 ? 0x65a30d : 0xd97706, 0.3, 0.15),
        );
        canteen.position.y = 0.11;
        g.add(canteen);
      } else {
        // Mini fern rosette
        const leaf = pbrSurfaceMat('foliage', { tint: 0x2f7a32, roughness: 0.84 });
        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), leaf);
        tuft.scale.set(1.25, 0.65, 1.1);
        tuft.position.y = 0.09;
        g.add(tuft);
      }
      break;
    }

    case 'reef': {
      const kind = variant % 4;
      if (kind === 0) {
        // Mini colorful sea anemone
        const col = [0xfb7185, 0x38bdf8, 0xc084fc, 0xfacc15][variant % 4];
        const mat = clearcoatMat(col, 0.28, 0.08);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.18, 8), mat);
          stalk.position.set(Math.cos(a) * 0.06, 0.09, Math.sin(a) * 0.06);
          stalk.rotation.z = Math.cos(a) * 0.25;
          g.add(stalk);
        }
      } else if (kind === 1) {
        // Seaweed tuft
        const kelp = pbrSurfaceMat('foliage', { tint: 0x0d9488, roughness: 0.82 });
        for (let i = 0; i < 3; i++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28 + i * 0.06, 0.02), kelp);
          blade.position.set((i - 1) * 0.06, 0.14, 0);
          blade.rotation.z = (i - 1) * 0.18;
          g.add(blade);
        }
      } else if (kind === 2) {
        // Smooth ocean pebble
        const stone = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 10, 8),
          pbrSurfaceMat('stone', { tint: 0x6ea4b2, roughness: 0.72 }),
        );
        stone.scale.set(1.2, 0.6, 0.95);
        stone.position.y = 0.07;
        g.add(stone);
      } else {
        // Tinted glass float buoy
        const glass = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 12, 10),
          glassMat(variant % 2 === 0 ? 0x2dd4bf : 0x60a5fa, 0.62, 0.08),
        );
        glass.position.y = 0.12;
        g.add(glass);
      }
      break;
    }

    case 'farm': {
      const kind = variant % 4;
      if (kind === 0) {
        // Terracotta flowerpot with bloom
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.08, 0.16, 10),
          toyMat(0xc2410c, { roughness: 0.78 }),
        );
        pot.position.y = 0.08;
        g.add(pot);
        const top = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 8, 6),
          clearcoatMat(variant % 2 === 0 ? 0xfacc15 : 0xf43f5e, 0.34, 0.04),
        );
        top.position.y = 0.19;
        g.add(top);
      } else if (kind === 1) {
        // Small wooden crate / bucket
        const bucket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.1, 0.21, 12),
          pbrSurfaceMat('wood', { tint: 0x8b5a2b, roughness: 0.86 }),
        );
        bucket.position.y = 0.105;
        g.add(bucket);
      } else if (kind === 2) {
        // Small straw bundle
        const hay = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10),
          plushMat(0xdca840, 0xfef08a, 0.94),
        );
        hay.rotation.z = Math.PI / 2;
        hay.position.y = 0.11;
        g.add(hay);
      } else {
        // Pile of apples
        const appleMat = clearcoatMat(variant % 2 === 0 ? 0xdc2626 : 0x65a30d, 0.22, 0.05);
        for (let i = 0; i < 3; i++) {
          const ap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), appleMat);
          ap.position.set((i - 1) * 0.085, 0.06, (i % 2) * 0.06);
          g.add(ap);
        }
      }
      break;
    }
  }

  g.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

/**
 * Adds ~22 rich, non-target visual clutter details ("Wimmel-Decoys") per world
 * so hidden objects blend organically into a lively miniature world instead of
 * popping out against empty terrain. Guaranteed non-overlapping with obstacles.
 */
export function populateWorldDecoys(world: BuiltWorld, worldId: WorldId): void {
  let seed = 7331;
  for (let i = 0; i < worldId.length; i++) {
    seed = Math.imul(seed, 31) + worldId.charCodeAt(i);
  }
  const rand = seededRand(seed);

  const decoyGroup = new THREE.Group();
  decoyGroup.name = 'world-decoys';
  const placedPoints: THREE.Vector2[] = [];
  const tempBox = new THREE.Box3();
  const targetCount = 22;

  let attempts = 0;
  let placed = 0;

  while (placed < targetCount && attempts < 240) {
    attempts += 1;
    const ang = rand() * Math.PI * 2;
    const r = 1.1 + Math.sqrt(rand()) * Math.max(2.2, world.playRadius - 1.45);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const gy = world.getGroundY(x, z);
    if (gy < 0.22) continue;

    // Keep decoys well-spaced from each other
    if (placedPoints.some((p) => Math.hypot(p.x - x, p.y - z) < 0.95)) continue;

    // Never clip into any world obstacle
    tempBox.set(
      new THREE.Vector3(x - 0.26, gy, z - 0.26),
      new THREE.Vector3(x + 0.26, gy + 0.45, z + 0.26),
    );
    if (world.obstacles.some((o) => o.box.intersectsBox(tempBox))) continue;

    const decoy = buildDecoyMesh(worldId, placed);
    decoy.name = `decoy-${worldId}-${placed}`;
    decoy.position.set(x, gy + 0.006, z);
    decoy.rotation.y = rand() * Math.PI * 2;
    const s = 0.88 + rand() * 0.26;
    decoy.scale.setScalar(s);
    decoyGroup.add(decoy);

    placedPoints.push(new THREE.Vector2(x, z));
    placed += 1;
  }

  world.group.add(decoyGroup);
}
