import * as THREE from 'three';
import {
  getPbrTextureSet,
  type PbrSurfaceKind,
} from '../../graphics/pbrTextures';

const materialCache = new Map<string, THREE.Material>();

export interface ToyMatOpts {
  roughness?: number;
  metalness?: number;
  emissive?: number;
  emissiveIntensity?: number;
  flatShading?: boolean;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  normalScale?: number;
  surface?: PbrSurfaceKind;
  repeat?: [number, number];
}

/**
 * Photorealistic PBR textured surface material (Albedo + Normal + Roughness).
 * Automatically falls back cleanly in headless Node/Vitest environments.
 */
export function pbrSurfaceMat(
  kind: PbrSurfaceKind,
  opts: {
    tint?: number;
    roughness?: number;
    metalness?: number;
    normalScale?: number;
    repeat?: [number, number];
    clearcoat?: number;
    sheen?: number;
    sheenColor?: number;
    side?: THREE.Side;
  } = {},
): THREE.MeshStandardMaterial {
  const clearcoat = opts.clearcoat ?? (kind === 'snow' ? 0.18 : 0);
  const sheen = opts.sheen ?? (kind === 'fabric' || kind === 'snow' ? 0.35 : 0);
  const repKey = opts.repeat ? `${opts.repeat[0]}x${opts.repeat[1]}` : 'def';
  const key = [
    'pbr',
    kind,
    (opts.tint ?? 0xffffff).toString(16),
    opts.roughness ?? 1.0,
    opts.metalness ?? (kind === 'metal' ? 0.88 : 0.04),
    opts.normalScale ?? 1.0,
    repKey,
    clearcoat,
    sheen,
    opts.side ?? THREE.FrontSide,
  ].join('|');

  const existing = materialCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;

  const set = getPbrTextureSet(kind, opts.repeat);
  const baseParams = {
    color: opts.tint ?? 0xffffff,
    map: set?.map ?? null,
    normalMap: set?.normalMap ?? null,
    normalScale: new THREE.Vector2(
      opts.normalScale ?? 1.0,
      opts.normalScale ?? 1.0,
    ),
    roughnessMap: set?.roughnessMap ?? null,
    roughness: opts.roughness ?? 1.0,
    metalness: opts.metalness ?? (kind === 'metal' ? 0.88 : 0.04),
    side: opts.side ?? THREE.FrontSide,
  };

  // Fast-path MeshStandardMaterial whenever no clearcoat/sheen is used:
  // mathematically identical pixels with ~2x lower mobile GPU register pressure!
  const mat =
    clearcoat > 0 || sheen > 0
      ? new THREE.MeshPhysicalMaterial({
          ...baseParams,
          clearcoat,
          clearcoatRoughness: 0.35,
          sheen,
          sheenRoughness: 0.75,
          sheenColor: new THREE.Color(opts.sheenColor ?? 0xffffff),
        })
      : new THREE.MeshStandardMaterial(baseParams);

  mat.userData.sharedResource = true;
  materialCache.set(key, mat);
  return mat;
}

/**
 * Photorealistic automotive/lacquer clearcoat material (car bodies, helmets, ceramic).
 */
export function clearcoatMat(
  color: number,
  roughness = 0.22,
  metalness = 0.28,
): THREE.MeshPhysicalMaterial {
  const key = `cc|${color.toString(16)}|${roughness}|${metalness}`;
  const existing = materialCache.get(key) as THREE.MeshPhysicalMaterial | undefined;
  if (existing) return existing;

  const set = getPbrTextureSet('plaster', [2, 2]);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    normalMap: set?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.08, 0.08),
  });
  mat.userData.sharedResource = true;
  materialCache.set(key, mat);
  return mat;
}

/**
 * Photorealistic velvet/fur/plumage/wool material using physical sheen + fabric micro-normals.
 */
export function plushMat(
  color: number,
  sheenColor = 0xffffff,
  roughness = 0.88,
): THREE.MeshPhysicalMaterial {
  const key = `plush|${color.toString(16)}|${sheenColor.toString(16)}|${roughness}`;
  const existing = materialCache.get(key) as THREE.MeshPhysicalMaterial | undefined;
  if (existing) return existing;

  const set = getPbrTextureSet('fabric', [3, 3]);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.0,
    sheen: 0.78,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(sheenColor),
    normalMap: set?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: set?.roughnessMap ?? null,
  });
  mat.userData.sharedResource = true;
  materialCache.set(key, mat);
  return mat;
}

/**
 * Realistic refractive physical glass (bottles, biodomes, potion flasks, lanterns).
 */
export function glassMat(
  color: number,
  opacity = 0.42,
  roughness = 0.08,
): THREE.MeshPhysicalMaterial {
  const key = `glass|${color.toString(16)}|${opacity}|${roughness}`;
  const existing = materialCache.get(key) as THREE.MeshPhysicalMaterial | undefined;
  if (existing) return existing;

  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.02,
    transparent: true,
    opacity,
    ior: 1.48,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.6,
  });
  mat.userData.sharedResource = true;
  materialCache.set(key, mat);
  return mat;
}

/**
 * Realistic organic/painted material with subtle micro-surface normal detail
 * (never flat plastic).
 */
export function toyMat(
  color: number,
  opts: ToyMatOpts = {},
): THREE.MeshStandardMaterial {
  const key = [
    'std',
    color.toString(16),
    opts.roughness ?? 0.54,
    opts.metalness ?? 0.05,
    opts.emissive ?? 0,
    opts.emissiveIntensity ?? 0,
    opts.transparent ? 1 : 0,
    opts.opacity ?? 1,
    opts.side ?? THREE.FrontSide,
    opts.surface ?? 'plaster',
    opts.normalScale ?? 0.16,
  ].join('|');

  const existing = materialCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;

  const set = getPbrTextureSet(opts.surface ?? 'plaster', opts.repeat);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.54,
    metalness: opts.metalness ?? 0.05,
    normalMap: set?.normalMap ?? null,
    normalScale: new THREE.Vector2(
      opts.normalScale ?? 0.16,
      opts.normalScale ?? 0.16,
    ),
    emissive:
      opts.emissive !== undefined
        ? new THREE.Color(opts.emissive)
        : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    flatShading: false,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
  mat.userData.sharedResource = true;
  materialCache.set(key, mat);
  return mat;
}

export function glossMat(color: number): THREE.MeshPhysicalMaterial {
  return clearcoatMat(color, 0.24, 0.12);
}

export function metalMat(
  color: number,
  roughness = 0.26,
): THREE.MeshStandardMaterial {
  return pbrSurfaceMat('metal', {
    tint: color,
    roughness: Math.max(0.22, roughness * 1.4),
    metalness: 0.9,
    normalScale: 0.35,
  });
}

export function matteMat(color: number): THREE.MeshStandardMaterial {
  return toyMat(color, {
    roughness: 0.82,
    metalness: 0.02,
    surface: 'plaster',
    normalScale: 0.25,
  });
}

export function glowMat(
  color: number,
  intensity = 1.15,
): THREE.MeshStandardMaterial {
  return toyMat(color, {
    roughness: 0.22,
    metalness: 0.08,
    emissive: color,
    emissiveIntensity: intensity,
    normalScale: 0.05,
  });
}
