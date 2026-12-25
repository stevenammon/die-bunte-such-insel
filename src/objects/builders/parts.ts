import * as THREE from 'three';
import {
  clearcoatMat,
  matteMat,
  metalMat,
} from '../../worlds/shared/materials';

export interface LoftStation {
  pos: [number, number, number];
  /** Horizontal half-width (local right axis) */
  rx: number;
  /** Vertical half-height (local up axis) */
  ry: number;
}

/**
 * Generates a single seamless, continuously lofted organic 3D body mesh along a
 * 3D spline with variable elliptical cross-sections (rx, ry) and closed rounded caps.
 * Ideal for photorealistic sculpted animals, dinosaurs, fish, and organic silhouettes
 * without visible sphere/cylinder seams.
 */
export function createOrganicLoftGeometry(
  stations: readonly LoftStation[],
  radialSegs = 16,
  tubularSegs = 28,
): THREE.BufferGeometry {
  const pts = stations.map((s) => new THREE.Vector3(...s.pos));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);

  const rxPts = stations.map((s, i) => new THREE.Vector2(i / (stations.length - 1), s.rx));
  const ryPts = stations.map((s, i) => new THREE.Vector2(i / (stations.length - 1), s.ry));
  const rxCurve = new THREE.SplineCurve(rxPts);
  const ryCurve = new THREE.SplineCurve(ryPts);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const worldUp = new THREE.Vector3(0, 1, 0);
  const altUp = new THREE.Vector3(0, 0, 1);

  const ringCount = tubularSegs + 1;
  const cols = radialSegs + 1;

  // Rotation-minimizing parallel-transport frame (Bishop frame) eliminates 90° neck twists & pinches
  const prevTangent = curve.getTangent(0).normalize();
  const initUpRef = Math.abs(prevTangent.dot(worldUp)) > 0.92 ? altUp : worldUp;
  let right = new THREE.Vector3().crossVectors(initUpRef, prevTangent).normalize();
  let up = new THREE.Vector3().crossVectors(prevTangent, right).normalize();
  const rotQ = new THREE.Quaternion();

  for (let i = 0; i < ringCount; i++) {
    const t = i / tubularSegs;
    const center = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();

    if (i > 0) {
      const dot = THREE.MathUtils.clamp(prevTangent.dot(tangent), -1, 1);
      if (dot < 0.99999) {
        rotQ.setFromUnitVectors(prevTangent, tangent);
        right = right.clone().applyQuaternion(rotQ).normalize();
        up = new THREE.Vector3().crossVectors(tangent, right).normalize();
      }
      prevTangent.copy(tangent);
    }

    // Gently taper endpoints to 0 for smooth closed organic caps
    const capEnv =
      i === 0 || i === ringCount - 1
        ? 0.002
        : i === 1 || i === ringCount - 2
          ? 0.65
          : 1.0;

    const rx = Math.max(0.002, rxCurve.getPoint(t).y * capEnv);
    const ry = Math.max(0.002, ryCurve.getPoint(t).y * capEnv);

    for (let j = 0; j < cols; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const ca = Math.cos(theta);
      const sa = Math.sin(theta);

      const px = center.x + right.x * (ca * rx) + up.x * (sa * ry);
      const py = center.y + right.y * (ca * rx) + up.y * (sa * ry);
      const pz = center.z + right.z * (ca * rx) + up.z * (sa * ry);

      positions.push(px, py, pz);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clean beveled rectangular body for sculpted vehicles, hoods, roofs, and props.
 */
export function createSculptedBevelBox(
  w: number,
  h: number,
  d: number,
  bevel = 0.028,
): THREE.BufferGeometry {
  const b = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
  const iw = Math.max(0.01, w - b * 2);
  const ih = Math.max(0.01, h - b * 2);
  const id = Math.max(0.01, d - b * 2);

  const shape = new THREE.Shape();
  shape.moveTo(-iw * 0.5, -ih * 0.5);
  shape.lineTo(iw * 0.5, -ih * 0.5);
  shape.lineTo(iw * 0.5, ih * 0.5);
  shape.lineTo(-iw * 0.5, ih * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -id * 0.5);
  return geo;
}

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

/**
 * Realistic automotive/tractor wheel with rounded rubber sidewalls, molded tread blocks,
 * recessed brushed-alloy 5-spoke rim, and center lug hub.
 */
export function createWheel(radius = 0.17, width = 0.11): THREE.Group {
  const g = new THREE.Group();
  const rubber = matteMat(0x1b1e24);
  const alloy = metalMat(0xd4dce4, 0.18);
  const darkMetal = metalMat(0x475569, 0.3);

  // Main rubber drum
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, width * 0.86, 22),
    rubber,
  );
  tire.rotation.z = Math.PI / 2;
  g.add(tire);

  // Rounded rubber sidewall shoulders
  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.82, radius * 0.17, 8, 22),
      rubber,
    );
    shoulder.rotation.y = Math.PI / 2;
    shoulder.position.x = sx * width * 0.32;
    g.add(shoulder);
  }

  // Molded tread lugs around tire circumference
  const lugCount = 12;
  for (let i = 0; i < lugCount; i++) {
    const ang = (i * Math.PI * 2) / lugCount;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.84, radius * 0.12, radius * 0.14),
      rubber,
    );
    lug.position.set(0, Math.cos(ang) * radius * 0.97, Math.sin(ang) * radius * 0.97);
    lug.rotation.x = -ang;
    g.add(lug);
  }

  // Deep alloy rim barrel + outer lip
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width * 0.78, 18),
    alloy,
  );
  rim.rotation.z = Math.PI / 2;
  g.add(rim);

  for (const sx of [-1, 1]) {
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.56, radius * 0.05, 8, 20),
      alloy,
    );
    lip.rotation.y = Math.PI / 2;
    lip.position.x = sx * width * 0.42;
    g.add(lip);

    // 5 alloy spokes
    for (let s = 0; s < 5; s++) {
      const sa = (s * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.08, radius * 0.44, radius * 0.09),
        alloy,
      );
      spoke.position.set(
        sx * width * 0.41,
        Math.cos(sa) * radius * 0.28,
        Math.sin(sa) * radius * 0.28,
      );
      spoke.rotation.x = -sa;
      g.add(spoke);
    }
  }

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.19, radius * 0.19, width * 0.92, 12),
    darkMetal,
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
    bevelThickness: 0.065,
    bevelSize: 0.042,
    bevelSegments: 5,
    curveSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a sculpted helically-fluted tapered horn (e.g., golden unicorn horn)
 * with smooth spiral ridges catching directional & HDRI specular highlights.
 */
export function createSpiralHornGeometry(
  baseRadius = 0.044,
  length = 0.36,
  turns = 4.5,
  grooves = 3,
  radialSegs = 20,
  heightSegs = 28,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = radialSegs + 1;

  for (let i = 0; i <= heightSegs; i++) {
    const t = i / heightSegs;
    const y = t * length;
    // Slight natural graceful taper to a fine rounded tip
    const baseTaper = Math.pow(1 - t, 0.88);
    const grooveFade = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t * 0.72);

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const spiralWave = Math.sin(theta * grooves + t * turns * Math.PI * 2);
      const r = Math.max(
        0.0025,
        baseRadius * baseTaper * (1 + 0.16 * grooveFade * spiralWave),
      );
      positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < heightSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

