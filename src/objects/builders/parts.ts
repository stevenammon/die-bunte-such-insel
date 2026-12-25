import * as THREE from 'three';
import {
  clearcoatMat,
  matteMat,
  metalMat,
} from '../../worlds/shared/materials';

/**
 * Realistic wet-gloss natural glass/animal eye (deep obsidian with clearcoat reflection)
 * rather than cartoon googly spheres.
 */
export function createCuteEye(radius = 0.048): THREE.Group {
  const g = new THREE.Group();
  const eyeBall = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 14, 12),
    clearcoatMat(0x0b0f17, 0.06, 0.05),
  );
  g.add(eyeBall);

  const irisRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.72, radius * 0.14, 8, 16),
    clearcoatMat(0x4a3520, 0.18, 0.05),
  );
  irisRim.position.z = radius * 0.52;
  g.add(irisRim);

  return g;
}

export function createWheel(radius = 0.17, width = 0.11): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 22),
    matteMat(0x1b1e24),
  );
  tire.rotation.z = Math.PI / 2;
  g.add(tire);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.015, 18),
    metalMat(0xd4dce4, 0.2),
  );
  rim.rotation.z = Math.PI / 2;
  g.add(rim);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.028, 12),
    metalMat(0x64748b, 0.28),
  );
  cap.rotation.z = Math.PI / 2;
  g.add(cap);
  return g;
}

export function createStarGeometry(
  points = 5,
  outerR = 0.45,
  innerR = 0.2,
  depth = 0.14,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}
