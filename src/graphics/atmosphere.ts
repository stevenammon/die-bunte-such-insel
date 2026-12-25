import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import type { WorldId } from '../types/game';
import { getSoftCloudTexture, getWaterNormalTexture } from './pbrTextures';

const rgbeLoader = new RGBELoader();
let hdriManifestPromise: Promise<Partial<Record<WorldId, string>>> | null = null;

async function loadHdriManifest(): Promise<Partial<Record<WorldId, string>>> {
  if (!hdriManifestPromise) {
    hdriManifestPromise = (async () => {
      try {
        const res = await fetch('./hdri/manifest.json', { cache: 'no-cache' });
        if (!res.ok) return {};
        return (await res.json()) as Partial<Record<WorldId, string>>;
      } catch {
        return {};
      }
    })();
  }
  return hdriManifestPromise;
}

/**
 * Optional 360-degree HDRI (.hdr) loader: place Poly Haven CC0 .hdr files in
 * `public/hdri/` and map `worldId -> "./hdri/file.hdr"` in `public/hdri/manifest.json`
 * to automatically upgrade a world's lighting and reflections.
 */
export async function tryLoadHdriEnvironment(
  worldId: WorldId,
  pmrem: THREE.PMREMGenerator,
): Promise<THREE.WebGLRenderTarget | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
  const manifest = await loadHdriManifest();
  const url = manifest[worldId];
  if (!url) return null;

  return new Promise((resolve) => {
    rgbeLoader.load(
      url,
      (hdrTex) => {
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        const rt = pmrem.fromEquirectangular(hdrTex);
        hdrTex.dispose();
        resolve(rt);
      },
      undefined,
      () => resolve(null),
    );
  });
}

export interface SkyPreset {
  usePhysicalSky: boolean;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  elevation: number; // degrees
  azimuth: number; // degrees
  fogColor: number;
  fogDensity: number;
  exposure: number;
}

export const WORLD_SKY_PRESETS: Record<WorldId, SkyPreset> = {
  island: {
    usePhysicalSky: true,
    turbidity: 2.8,
    rayleigh: 1.45,
    mieCoefficient: 0.004,
    mieDirectionalG: 0.82,
    elevation: 36,
    azimuth: 145,
    fogColor: 0xcbe4f5,
    fogDensity: 0.011,
    exposure: 0.96,
  },
  pirate: {
    usePhysicalSky: true,
    turbidity: 4.5,
    rayleigh: 1.9,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.86,
    elevation: 22,
    azimuth: 135,
    fogColor: 0xd6d8d4,
    fogDensity: 0.012,
    exposure: 0.94,
  },
  forest: {
    usePhysicalSky: true,
    turbidity: 6.2,
    rayleigh: 1.6,
    mieCoefficient: 0.01,
    mieDirectionalG: 0.88,
    elevation: 26,
    azimuth: 155,
    fogColor: 0xc2d8c8,
    fogDensity: 0.014,
    exposure: 0.92,
  },
  space: {
    usePhysicalSky: false,
    turbidity: 0,
    rayleigh: 0,
    mieCoefficient: 0,
    mieDirectionalG: 0,
    elevation: 40,
    azimuth: 140,
    fogColor: 0x070b18,
    fogDensity: 0.008,
    exposure: 1.05,
  },
  alps: {
    usePhysicalSky: true,
    turbidity: 1.6,
    rayleigh: 1.15,
    mieCoefficient: 0.003,
    mieDirectionalG: 0.78,
    elevation: 32,
    azimuth: 140,
    fogColor: 0xd7e7f5,
    fogDensity: 0.011,
    exposure: 0.9,
  },
  castle: {
    usePhysicalSky: true,
    turbidity: 5.5,
    rayleigh: 2.3,
    mieCoefficient: 0.007,
    mieDirectionalG: 0.86,
    elevation: 18,
    azimuth: 130,
    fogColor: 0xd8cdb8,
    fogDensity: 0.012,
    exposure: 0.95,
  },
};

export function createPhysicalSky(preset: SkyPreset): {
  sky: Sky;
  sunDirection: THREE.Vector3;
} {
  const sky = new Sky();
  sky.scale.setScalar(220);

  const uniforms = sky.material.uniforms;
  uniforms['turbidity'].value = preset.turbidity;
  uniforms['rayleigh'].value = preset.rayleigh;
  uniforms['mieCoefficient'].value = preset.mieCoefficient;
  uniforms['mieDirectionalG'].value = preset.mieDirectionalG;

  const phi = THREE.MathUtils.degToRad(90 - preset.elevation);
  const theta = THREE.MathUtils.degToRad(preset.azimuth);
  const sunDirection = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  uniforms['sunPosition'].value.copy(sunDirection);

  return { sky, sunDirection };
}

/**
 * Creates a real planar-reflection Three.js Water surface with animated waves
 * and sun specular reflections (with safe fallback for headless Node tests).
 */
export function createPhotorealWater(
  radius: number,
  waterColor: number,
  sunDirection: THREE.Vector3,
  y = -0.14,
): { mesh: THREE.Mesh; update: (dt: number) => void } {
  const normalTex = getWaterNormalTexture();

  if (typeof document !== 'undefined' && normalTex) {
    const geo = new THREE.CircleGeometry(radius, 64);
    const water = new Water(geo, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: normalTex,
      sunDirection: sunDirection.clone().normalize(),
      sunColor: 0xfff3d6,
      waterColor,
      distortionScale: 1.65,
      fog: true,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.y = y;

    const sizeUniform = water.material.uniforms['size'];
    if (sizeUniform) sizeUniform.value = 3.2;

    return {
      mesh: water,
      update: (dt: number) => {
        const timeUniform = water.material.uniforms['time'];
        if (timeUniform) timeUniform.value += dt * 0.42;
      },
    };
  }

  // Fallback for Node/Vitest environment
  const fallback = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 32),
    new THREE.MeshStandardMaterial({
      color: waterColor,
      roughness: 0.14,
      metalness: 0.18,
    }),
  );
  fallback.rotation.x = -Math.PI / 2;
  fallback.position.y = y;
  return { mesh: fallback, update: () => {} };
}

/**
 * High-altitude photorealistic feathered wispy clouds far in the sky dome
 * (replaces cartoon sphere blobs completely).
 */
export function createWispyCloudLayer(
  count = 6,
  altitude = 17,
  radius = 34,
): { group: THREE.Group; update: (dt: number) => void } {
  const group = new THREE.Group();
  const tex = getSoftCloudTexture();
  if (!tex) {
    return { group, update: () => {} };
  }

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const clouds: { mesh: THREE.Mesh; speed: number }[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i * Math.PI * 2) / count + 0.35;
    const w = 16 + (i % 3) * 6;
    const h = 7 + (i % 2) * 3;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(
      Math.cos(angle) * radius,
      altitude + (i % 3) * 2.2,
      Math.sin(angle) * radius,
    );
    mesh.lookAt(0, altitude - 2, 0);
    group.add(mesh);
    clouds.push({ mesh, speed: 0.012 + (i % 3) * 0.004 });
  }

  return {
    group,
    update: (dt: number) => {
      group.rotation.y += dt * 0.015;
    },
  };
}
