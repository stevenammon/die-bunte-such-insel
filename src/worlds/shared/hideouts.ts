import * as THREE from 'three';
import type {
  Difficulty,
  HideoutKind,
  InteractiveHideout,
  WorldId,
} from '../../types/game';
import {
  clearcoatMat,
  glowMat,
  metalMat,
  pbrSurfaceMat,
  plushMat,
} from './materials';

const HIDEOUT_HIT_GEO = new THREE.SphereGeometry(1, 14, 10);
const HIDEOUT_HIT_MAT = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

export function getHideoutCountForDifficulty(difficulty: Difficulty): number {
  if (difficulty === 'profi') return 4;
  if (difficulty === 'knifflig') return 3;
  return 2;
}

export function chooseHideoutKind(
  worldId: WorldId,
  slotIndex: number,
): { kind: HideoutKind; label: string } {
  switch (worldId) {
    case 'island':
      return slotIndex % 2 === 0
        ? { kind: 'bush', label: 'Strand-Busch' }
        : { kind: 'crate', label: 'Picknick-Kiste' };
    case 'pirate':
      return slotIndex % 2 === 0
        ? { kind: 'barrel', label: 'Piraten-Fass' }
        : { kind: 'crate', label: 'Hafen-Kiste' };
    case 'forest':
      return slotIndex % 2 === 0
        ? { kind: 'bush', label: 'Zauber-Busch' }
        : { kind: 'crate', label: 'Wald-Truhe' };
    case 'space':
      return { kind: 'pod', label: 'Fracht-Kapsel' };
    case 'alps':
      return slotIndex % 2 === 0
        ? { kind: 'snow_bush', label: 'Schnee-Busch' }
        : { kind: 'crate', label: 'Alpen-Truhe' };
    case 'castle':
      return slotIndex % 2 === 0
        ? { kind: 'haystack', label: 'Heuhaufen' }
        : { kind: 'crate', label: 'Burg-Kiste' };
    case 'dino':
      return slotIndex % 2 === 0
        ? { kind: 'bush', label: 'Urzeit-Busch' }
        : { kind: 'crate', label: 'Forscher-Kiste' };
    case 'reef':
      return slotIndex % 2 === 0
        ? { kind: 'clam', label: 'Riesen-Muschel' }
        : { kind: 'crate', label: 'Schatz-Kiste' };
    case 'farm':
      return slotIndex % 2 === 0
        ? { kind: 'haystack', label: 'Heuhaufen' }
        : { kind: 'barrel', label: 'Hof-Fass' };
  }
}

function makeHitSphere(radius: number, centerY: number): THREE.Mesh {
  const sphere = new THREE.Mesh(HIDEOUT_HIT_GEO, HIDEOUT_HIT_MAT);
  sphere.scale.setScalar(radius);
  sphere.position.set(0, centerY, 0);
  // Layer 1 keeps hit-spheres invisible to GTAOPass while raycasting cleanly on Layer 1
  sphere.layers.set(1);
  sphere.renderOrder = 11;
  return sphere;
}

/**
 * Builds a photorealistic interactive hideout prop (crate with hinged lid,
 * wooden barrel with pop-off lid, leafy bush whose branches part open,
 * sci-fi cargo pod, snow-dusted pine bush, or castle haystack) that conceals
 * a hidden object until the player taps it open!
 */
export function createInteractiveHideout(
  worldId: WorldId,
  targetId: string,
  position: THREE.Vector3,
  slotIndex: number,
  targetBoxSize: THREE.Vector3,
): InteractiveHideout {
  const { kind, label } = chooseHideoutKind(worldId, slotIndex);
  const root = new THREE.Group();
  root.name = `hideout-${targetId}`;
  root.position.copy(position);

  const movingParts: THREE.Object3D[] = [];
  const scaleFactor = THREE.MathUtils.clamp(
    Math.max(targetBoxSize.x, targetBoxSize.y, targetBoxSize.z) / 0.72,
    0.88,
    1.28,
  );

  if (kind === 'crate') {
    const wood = pbrSurfaceMat('wood', {
      tint: worldId === 'pirate' ? 0x8f6239 : 0xa97648,
      roughness: 0.84,
      normalScale: 0.75,
    });
    const darkWood = pbrSurfaceMat('wood', { tint: 0x5c3c22, roughness: 0.88 });
    const iron = metalMat(0x3a4350, 0.42);
    const w = 0.72 * scaleFactor;
    const h = 0.56 * scaleFactor;
    const t = 0.06 * scaleFactor;

    // 4 hollow side walls so the revealed treasure sits cleanly inside!
    const wallSpecs: [number, number, number, number, number, number][] = [
      [w, h, t, 0, h * 0.5, w * 0.5 - t * 0.5],
      [w, h, t, 0, h * 0.5, -w * 0.5 + t * 0.5],
      [t, h, w - t * 2, w * 0.5 - t * 0.5, h * 0.5, 0],
      [t, h, w - t * 2, -w * 0.5 + t * 0.5, h * 0.5, 0],
    ];
    for (const [sx, sy, sz, x, y, z] of wallSpecs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wood);
      wall.position.set(x, y, z);
      root.add(wall);
    }
    // Corner iron straps
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const strap = new THREE.Mesh(
          new THREE.BoxGeometry(t * 1.15, h * 0.96, t * 1.15),
          iron,
        );
        strap.position.set(
          sx * (w * 0.5 - t * 0.42),
          h * 0.5,
          sz * (w * 0.5 - t * 0.42),
        );
        root.add(strap);
      }
    }

    // Hinged lid pivot at the back edge (-Z)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, h, -w * 0.5);
    const lidMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.04, t * 1.2, w + 0.04),
      darkWood,
    );
    lidMesh.position.set(0, t * 0.6, w * 0.5);
    lidPivot.add(lidMesh);

    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * scaleFactor, 0.1 * scaleFactor, 0.05),
      clearcoatMat(0xd4a238, 0.28, 0.78),
    );
    latch.position.set(0, 0.02, w + 0.02);
    lidPivot.add(latch);

    root.add(lidPivot);
    movingParts.push(lidPivot);
  } else if (kind === 'barrel') {
    const wood = pbrSurfaceMat('wood', { tint: 0x7e522f, roughness: 0.86, normalScale: 0.8 });
    const iron = metalMat(0x2e3640, 0.44);
    const r = 0.4 * scaleFactor;
    const h = 0.68 * scaleFactor;

    // Hollow open-topped barrel shell
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.92, r * 0.86, h, 18, 1, true),
      pbrSurfaceMat('wood', {
        tint: 0x7e522f,
        roughness: 0.86,
        side: THREE.DoubleSide,
      }),
    );
    shell.position.y = h * 0.5;
    root.add(shell);

    for (const yFrac of [0.22, 0.78]) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.92, 0.025 * scaleFactor, 8, 20),
        iron,
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = h * yFrac;
      root.add(band);
    }

    // Hinged wooden lid on top
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, h, -r * 0.85);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.06 * scaleFactor, 18),
      wood,
    );
    lid.position.set(0, 0.03 * scaleFactor, r * 0.85);
    lidPivot.add(lid);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.08 * scaleFactor, 0.018 * scaleFactor, 6, 12, Math.PI),
      iron,
    );
    handle.position.set(0, 0.06 * scaleFactor, r * 0.85);
    lidPivot.add(handle);

    root.add(lidPivot);
    movingParts.push(lidPivot);
  } else if (kind === 'pod') {
    const hull = clearcoatMat(0xdbeafe, 0.25, 0.48);
    const trim = metalMat(0x475569, 0.32);
    const neon = glowMat(0x38bdf8, 1.35);
    const r = 0.44 * scaleFactor;
    const h = 0.52 * scaleFactor;

    const baseRing = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 1.08, h * 0.48, 16, 1, true),
      pbrSurfaceMat('metal', {
        tint: 0x64748b,
        roughness: 0.36,
        metalness: 0.82,
        side: THREE.DoubleSide,
      }),
    );
    baseRing.position.y = h * 0.24;
    root.add(baseRing);

    const glowBand = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.01, 0.024 * scaleFactor, 8, 22),
      neon,
    );
    glowBand.rotation.x = Math.PI / 2;
    glowBand.position.y = h * 0.48;
    root.add(glowBand);

    // Hinged dome cap
    const domePivot = new THREE.Group();
    domePivot.position.set(0, h * 0.48, -r * 0.95);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.98, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hull,
    );
    dome.position.set(0, 0, r * 0.95);
    domePivot.add(dome);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.3, r * 0.36, 0.07 * scaleFactor, 12),
      trim,
    );
    cap.position.set(0, r * 0.95, r * 0.95);
    domePivot.add(cap);

    root.add(domePivot);
    movingParts.push(domePivot);
  } else if (kind === 'clam') {
    const shellMat = clearcoatMat(0xe879f9, 0.28, 0.14);
    const innerMat = clearcoatMat(0xfef3c7, 0.22, 0.08);
    const r = 0.44 * scaleFactor;

    const lower = new THREE.Mesh(
      new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
      shellMat,
    );
    lower.scale.set(1.12, 0.58, 1.0);
    lower.position.y = r * 0.52;
    root.add(lower);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, r * 0.54, -r * 0.92);
    const upper = new THREE.Mesh(
      new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      shellMat,
    );
    upper.scale.set(1.12, 0.62, 1.0);
    upper.position.set(0, 0, r * 0.92);
    lidPivot.add(upper);

    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.96, 0.03 * scaleFactor, 8, 22),
      innerMat,
    );
    lip.rotation.x = Math.PI / 2;
    lip.scale.set(1.12, 1.0, 1.0);
    lip.position.set(0, 0.02, r * 0.92);
    lidPivot.add(lip);

    root.add(lidPivot);
    movingParts.push(lidPivot);
  } else if (kind === 'haystack') {
    const strawA = plushMat(0xd4a448, 0xf6de97, 0.94);
    const strawB = plushMat(0xbe8f36, 0xecd285, 0.96);
    const tuftCount = 6;
    for (let i = 0; i < tuftCount; i++) {
      const ang = (i * Math.PI * 2) / tuftCount;
      const pivot = new THREE.Group();
      pivot.rotation.y = ang;
      const tuft = new THREE.Mesh(
        new THREE.ConeGeometry(0.32 * scaleFactor, 0.72 * scaleFactor, 9),
        i % 2 === 0 ? strawA : strawB,
      );
      tuft.position.set(0, 0.34 * scaleFactor, 0.2 * scaleFactor);
      tuft.rotation.x = -0.22;
      pivot.add(tuft);
      root.add(pivot);
      movingParts.push(pivot);
    }
  } else {
    // 'bush' or 'snow_bush': lush foliage petals/clusters that part outward when tapped!
    const leafMain =
      kind === 'snow_bush'
        ? pbrSurfaceMat('foliage', { tint: 0x3b6e56, roughness: 0.84 })
        : pbrSurfaceMat('foliage', {
            tint: worldId === 'forest' ? 0x2d7042 : 0x458b3c,
            roughness: 0.82,
          });
    const leafLight =
      kind === 'snow_bush'
        ? pbrSurfaceMat('snow', { tint: 0xf1f7ff, roughness: 0.56 })
        : pbrSurfaceMat('foliage', { tint: 0x62a84a, roughness: 0.8 });
    const berryMat = clearcoatMat(
      kind === 'snow_bush' ? 0xef4444 : worldId === 'forest' ? 0xc084fc : 0xf43f5e,
      0.24,
      0.06,
    );

    const lobeCount = 6;
    for (let i = 0; i < lobeCount; i++) {
      const ang = (i * Math.PI * 2) / lobeCount + 0.25;
      const pivot = new THREE.Group();
      pivot.rotation.y = ang;

      const lobe = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.34 * scaleFactor, 1),
        i % 2 === 0 ? leafMain : leafLight,
      );
      lobe.scale.set(1.05, 0.92, 0.95);
      lobe.position.set(0, 0.32 * scaleFactor, 0.21 * scaleFactor);
      pivot.add(lobe);

      // Small colorful berries or frost accents
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.048 * scaleFactor, 8, 6),
        berryMat,
      );
      berry.position.set(0.08 * scaleFactor, 0.44 * scaleFactor, 0.44 * scaleFactor);
      pivot.add(berry);

      root.add(pivot);
      movingParts.push(pivot);
    }
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const hitSphere = makeHitSphere(0.76 * scaleFactor, 0.42 * scaleFactor);
  hitSphere.name = `hideout-hit-${targetId}`;
  root.add(hitSphere);

  return {
    id: `hideout-${targetId}`,
    kind,
    label,
    targetId,
    root,
    movingParts,
    hitSphere,
    opened: false,
    openAnim: 0,
    basePos: position.clone(),
    wigglePhase: slotIndex * 1.7 + 0.4,
  };
}
