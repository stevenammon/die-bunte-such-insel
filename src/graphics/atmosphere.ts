import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import type { TimeOfDay, WorldId } from '../types/game';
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
  dino: {
    usePhysicalSky: true,
    turbidity: 5.8,
    rayleigh: 1.75,
    mieCoefficient: 0.009,
    mieDirectionalG: 0.87,
    elevation: 28,
    azimuth: 148,
    fogColor: 0xcbe0be,
    fogDensity: 0.013,
    exposure: 0.95,
  },
  reef: {
    usePhysicalSky: false,
    turbidity: 0,
    rayleigh: 0,
    mieCoefficient: 0,
    mieDirectionalG: 0,
    elevation: 55,
    azimuth: 140,
    fogColor: 0x0c5b7a,
    fogDensity: 0.022,
    exposure: 1.02,
  },
  farm: {
    usePhysicalSky: true,
    turbidity: 3.4,
    rayleigh: 1.65,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.84,
    elevation: 31,
    azimuth: 138,
    fogColor: 0xd9e6c8,
    fogDensity: 0.011,
    exposure: 0.96,
  },
};

export function getSkyPresetForTime(
  worldId: WorldId,
  timeOfDay: TimeOfDay,
): SkyPreset & {
  sunColor: number;
  sunIntensityMult: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  pointLightMult: number;
  showNightStars: boolean;
  customBgColor?: number;
} {
  const base = WORLD_SKY_PRESETS[worldId];
  if (worldId === 'reef') {
    if (timeOfDay === 'sunset') {
      return {
        ...base,
        fogColor: 0x164166,
        fogDensity: 0.024,
        sunColor: 0xffcfa3,
        sunIntensityMult: 0.88,
        hemiSky: 0x5ab2d8,
        hemiGround: 0x1b3a52,
        hemiIntensity: 0.85,
        pointLightMult: 1.5,
        showNightStars: false,
        customBgColor: 0x103657,
      };
    }
    if (timeOfDay === 'night') {
      return {
        ...base,
        fogColor: 0x051b2e,
        fogDensity: 0.026,
        sunColor: 0x5eead4,
        sunIntensityMult: 0.35,
        hemiSky: 0x155e75,
        hemiGround: 0x071a29,
        hemiIntensity: 0.42,
        pointLightMult: 2.3,
        showNightStars: false,
        customBgColor: 0x041626,
      };
    }
    return {
      ...base,
      sunColor: 0xc2f5ff,
      sunIntensityMult: 1.05,
      hemiSky: 0x67d8f0,
      hemiGround: 0x1e5c70,
      hemiIntensity: 1.05,
      pointLightMult: 1.1,
      showNightStars: false,
      customBgColor: 0x0c5b7a,
    };
  }
  if (!base.usePhysicalSky) {
    // Weltraum-Station stays deep space, shifting subtle key-light warmth
    if (timeOfDay === 'sunset') {
      return {
        ...base,
        sunColor: 0xffd2a6,
        sunIntensityMult: 1.0,
        hemiSky: 0x818cf8,
        hemiGround: 0x334155,
        hemiIntensity: 0.7,
        pointLightMult: 1.25,
        showNightStars: false,
      };
    }
    if (timeOfDay === 'night') {
      return {
        ...base,
        sunColor: 0x9ec5ff,
        sunIntensityMult: 0.72,
        hemiSky: 0x4f46e5,
        hemiGround: 0x1e293b,
        hemiIntensity: 0.52,
        pointLightMult: 1.7,
        showNightStars: false,
      };
    }
    return {
      ...base,
      sunColor: 0xeef6ff,
      sunIntensityMult: 1.0,
      hemiSky: 0x818cf8,
      hemiGround: 0x334155,
      hemiIntensity: 0.7,
      pointLightMult: 1.0,
      showNightStars: false,
    };
  }

  if (timeOfDay === 'sunset') {
    return {
      ...base,
      turbidity: 9.5,
      rayleigh: 3.1,
      mieCoefficient: 0.012,
      mieDirectionalG: 0.88,
      elevation: 6.5,
      azimuth: 122,
      fogColor: 0xd9a88c,
      fogDensity: base.fogDensity * 1.15,
      exposure: 0.92,
      sunColor: 0xffae66,
      sunIntensityMult: 1.15,
      hemiSky: 0xffc69c,
      hemiGround: 0x4a3b38,
      hemiIntensity: 0.65,
      pointLightMult: 1.65,
      showNightStars: false,
    };
  }

  if (timeOfDay === 'night') {
    return {
      ...base,
      usePhysicalSky: false,
      fogColor: 0x0b1326,
      fogDensity: 0.014,
      exposure: 0.88,
      sunColor: 0xa8c8f5,
      sunIntensityMult: 0.36,
      hemiSky: 0x2a3f6e,
      hemiGround: 0x141b2d,
      hemiIntensity: 0.48,
      pointLightMult: 2.6,
      showNightStars: true,
    };
  }

  return {
    ...base,
    sunColor: 0xfff4e0,
    sunIntensityMult: 1.0,
    hemiSky: 0xcfe4fa,
    hemiGround: 0x5c5346,
    hemiIntensity: 0.7,
    pointLightMult: 1.0,
    showNightStars: false,
  };
}

export function createNightStarDome(): THREE.Points {
  const positions: number[] = [];
  for (let i = 0; i < 280; i++) {
    const phi = Math.acos(1 - (i + 0.5) / 280); // Upper hemisphere
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = 52 + (i % 6) * 3;
    positions.push(
      rad * Math.sin(phi) * Math.cos(theta),
      Math.max(3, rad * Math.cos(phi)),
      rad * Math.sin(phi) * Math.sin(theta),
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0xf8fbff,
      size: 0.34,
      transparent: true,
      opacity: 0.92,
      fog: false,
    }),
  );
}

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
