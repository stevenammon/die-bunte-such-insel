import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import type { TimeOfDay, WorldId } from '../types/game';
import { getSoftCloudTexture, getWaterNormalTexture } from './pbrTextures';
import { getActiveGraphicsQuality } from './performanceProfile';

import hdriManifestData from '../../public/hdri/manifest.json';

const rgbeLoader = new RGBELoader();
const EMBEDDED_HDRI_MANIFEST = hdriManifestData as Partial<Record<WorldId, string>>;
const hdriTextureCache = new Map<string, Promise<THREE.DataTexture | null>>();

export interface LoadedHdriEnv {
  envRT: THREE.WebGLRenderTarget;
  hdrTexture: THREE.DataTexture;
}

/**
 * 360-degree CC0 HDRI (.hdr) loader: maps `worldId -> "./hdri/file.hdr"` in
 * `public/hdri/manifest.json` (embedded at build time) and caches equirectangular
 * textures so switching worlds is instant.
 */
export async function tryLoadHdriEnvironment(
  worldId: WorldId,
  pmrem: THREE.PMREMGenerator,
): Promise<LoadedHdriEnv | null> {
  if (typeof window === 'undefined') return null;
  const url = EMBEDDED_HDRI_MANIFEST[worldId];
  if (!url) return null;

  let texPromise = hdriTextureCache.get(url);
  if (!texPromise) {
    texPromise = new Promise<THREE.DataTexture | null>((resolve) => {
      rgbeLoader.load(
        url,
        (hdrTex) => {
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          resolve(hdrTex);
        },
        undefined,
        () => resolve(null),
      );
    });
    hdriTextureCache.set(url, texPromise);
  }

  const hdrTexture = await texPromise;
  if (!hdrTexture) return null;
  return {
    envRT: pmrem.fromEquirectangular(hdrTexture),
    hdrTexture,
  };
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
    turbidity: 2.1,
    rayleigh: 1.35,
    mieCoefficient: 0.0035,
    mieDirectionalG: 0.82,
    elevation: 38,
    azimuth: 145,
    fogColor: 0xbce3fa,
    fogDensity: 0.0055,
    exposure: 1.06,
  },
  pirate: {
    usePhysicalSky: true,
    turbidity: 3.4,
    rayleigh: 1.75,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.85,
    elevation: 24,
    azimuth: 135,
    fogColor: 0xd4e2ec,
    fogDensity: 0.006,
    exposure: 1.04,
  },
  forest: {
    usePhysicalSky: true,
    turbidity: 3.8,
    rayleigh: 1.4,
    mieCoefficient: 0.0065,
    mieDirectionalG: 0.86,
    elevation: 28,
    azimuth: 152,
    fogColor: 0xc2e2cc,
    fogDensity: 0.0068,
    exposure: 1.08,
  },
  space: {
    usePhysicalSky: false,
    turbidity: 0,
    rayleigh: 0,
    mieCoefficient: 0,
    mieDirectionalG: 0,
    elevation: 40,
    azimuth: 140,
    fogColor: 0x060b1a,
    fogDensity: 0.0045,
    exposure: 1.12,
  },
  alps: {
    usePhysicalSky: true,
    turbidity: 1.4,
    rayleigh: 1.1,
    mieCoefficient: 0.0028,
    mieDirectionalG: 0.78,
    elevation: 34,
    azimuth: 140,
    fogColor: 0xd2e9fb,
    fogDensity: 0.0052,
    exposure: 1.02,
  },
  castle: {
    usePhysicalSky: true,
    turbidity: 4.2,
    rayleigh: 2.0,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.86,
    elevation: 20,
    azimuth: 130,
    fogColor: 0xded4bf,
    fogDensity: 0.0062,
    exposure: 1.06,
  },
  dino: {
    usePhysicalSky: true,
    turbidity: 4.0,
    rayleigh: 1.55,
    mieCoefficient: 0.007,
    mieDirectionalG: 0.86,
    elevation: 30,
    azimuth: 148,
    fogColor: 0xc8e4be,
    fogDensity: 0.0065,
    exposure: 1.06,
  },
  reef: {
    usePhysicalSky: false,
    turbidity: 0,
    rayleigh: 0,
    mieCoefficient: 0,
    mieDirectionalG: 0,
    elevation: 55,
    azimuth: 140,
    fogColor: 0x0b6688,
    fogDensity: 0.016,
    exposure: 1.1,
  },
  farm: {
    usePhysicalSky: true,
    turbidity: 2.5,
    rayleigh: 1.45,
    mieCoefficient: 0.0042,
    mieDirectionalG: 0.83,
    elevation: 33,
    azimuth: 138,
    fogColor: 0xd6ecce,
    fogDensity: 0.0056,
    exposure: 1.06,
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
  for (let i = 0; i < 360; i++) {
    const phi = Math.acos(1 - (i + 0.5) / 360); // Upper hemisphere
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
      size: 0.36,
      transparent: true,
      opacity: 0.94,
      fog: false,
    }),
  );
}

let cachedNebulaTex: THREE.CanvasTexture | null = null;

function getDeepSpaceNebulaTexture(): THREE.CanvasTexture | null {
  if (cachedNebulaTex) return cachedNebulaTex;
  if (typeof document === 'undefined') return null;

  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deep midnight-indigo cosmic gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040714');
  bg.addColorStop(0.45, '#09112b');
  bg.addColorStop(0.75, '#070b1c');
  bg.addColorStop(1, '#02040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal glowing Milky Way & colorful emission nebula clouds
  const nebulae: [number, number, number, string][] = [
    [w * 0.22, h * 0.34, 210, 'rgba(56, 128, 228, 0.22)'],
    [w * 0.42, h * 0.28, 240, 'rgba(139, 92, 246, 0.19)'],
    [w * 0.62, h * 0.38, 220, 'rgba(45, 212, 191, 0.14)'],
    [w * 0.78, h * 0.26, 200, 'rgba(236, 72, 153, 0.13)'],
    [w * 0.5, h * 0.32, 310, 'rgba(191, 219, 254, 0.1)'],
  ];
  for (const [nx, ny, nr, col] of nebulae) {
    const grad = ctx.createRadialGradient(nx, ny, 8, nx, ny, nr);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Crisp multi-colored starfield (blue giants, white dwarfs, warm gold stars)
  let s = 424242;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const starPalette = ['#ffffff', '#dbeafe', '#fef08a', '#bae6fd', '#fce7f3'];
  for (let i = 0; i < 1400; i++) {
    const sx = rand() * w;
    const sy = rand() * h * 0.85;
    const rad = rand() < 0.08 ? 1.5 + rand() * 1.4 : 0.45 + rand() * 0.9;
    ctx.fillStyle = starPalette[Math.floor(rand() * starPalette.length)];
    ctx.globalAlpha = 0.4 + rand() * 0.6;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedNebulaTex = tex;
  return tex;
}

/**
 * Rich photographic Milky Way & colorful emission-nebula sky dome for Deep Space & Night sky.
 */
export function createDeepSpaceNebulaDome(): THREE.Mesh {
  const tex = getDeepSpaceNebulaTexture();
  const mat = new THREE.MeshBasicMaterial({
    color: tex ? 0xffffff : 0x070d1f,
    map: tex ?? null,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), mat);
  mesh.name = 'deep-space-nebula-dome';
  return mesh;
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
 * Creates a photorealistic animated ocean/water surface:
 * - On mobile & balanced ('low' / 'medium'): crisp single-pass HDRI-reflective PBR water
 *   with dual-layer scrolling normal ripples, Fresnel depth color gradient, and sparkling
 *   sun specular glints — ZERO second full-scene render pass (instant ~2x FPS!).
 * - On desktop Ultra ('high'): real planar-reflection Three.js Water.
 */
export function createPhotorealWater(
  radius: number,
  waterColor: number,
  sunDirection: THREE.Vector3,
  y = -0.14,
): { mesh: THREE.Mesh; update: (dt: number) => void } {
  const normalTex = getWaterNormalTexture();
  const quality = getActiveGraphicsQuality();

  if (typeof document !== 'undefined' && normalTex && quality === 'high') {
    const geo = new THREE.CircleGeometry(radius, 64);
    const water = new Water(geo, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: normalTex,
      sunDirection: sunDirection.clone().normalize(),
      sunColor: 0xfff8de,
      waterColor,
      distortionScale: 1.85,
      fog: true,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.y = y;
    water.userData.dynamic = true;
    water.userData.noShadowCast = true;

    const sizeUniform = water.material.uniforms['size'];
    if (sizeUniform) sizeUniform.value = 2.65;

    return {
      mesh: water,
      update: (dt: number) => {
        const timeUniform = water.material.uniforms['time'];
        if (timeUniform) timeUniform.value += dt * 0.42;
      },
    };
  }

  // Single-pass photorealistic HDRI-reflective animated PBR ocean (used on mobile/balanced & Node fallback)
  const geo = new THREE.CircleGeometry(radius, 48);
  const deepColor = new THREE.Color(waterColor).multiplyScalar(0.58);
  const shallowColor = new THREE.Color(waterColor).lerp(new THREE.Color(0x38bdf8), 0.36);
  const sunNorm = sunDirection.clone().normalize();

  const waterNormalA = normalTex ? normalTex.clone() : null;
  if (waterNormalA) {
    waterNormalA.wrapS = THREE.RepeatWrapping;
    waterNormalA.wrapT = THREE.RepeatWrapping;
    const rep = Math.max(4, Math.round(radius * 0.42));
    waterNormalA.repeat.set(rep, rep);
    waterNormalA.needsUpdate = true;
  }

  const uTime = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({
    color: waterColor,
    roughness: 0.08,
    metalness: 0.14,
    normalMap: waterNormalA,
    normalScale: new THREE.Vector2(0.75, 0.75),
    envMapIntensity: 1.75,
  });

  if (typeof document !== 'undefined' && waterNormalA) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterTime = uTime;
      shader.uniforms.uDeepCol = { value: deepColor };
      shader.uniforms.uShallowCol = { value: shallowColor };
      shader.uniforms.uSunDir = { value: sunNorm };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vWaterWorldPos;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vec4 waterWp = modelMatrix * vec4(transformed, 1.0);
           vWaterWorldPos = waterWp.xyz;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uWaterTime;
           uniform vec3 uDeepCol;
           uniform vec3 uShallowCol;
           uniform vec3 uSunDir;
           varying vec3 vWaterWorldPos;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#ifdef USE_NORMALMAP_OBJECTSPACE
             normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
             normal = normalize( normalMatrix * normal );
           #elif defined( USE_NORMALMAP_TANGENTSPACE )
             vec2 uvA = vNormalMapUv + vec2(uWaterTime * 0.032, uWaterTime * 0.021);
             vec2 uvB = vNormalMapUv * 1.48 - vec2(uWaterTime * 0.024, -uWaterTime * 0.029);
             vec3 nA = texture2D( normalMap, uvA ).xyz * 2.0 - 1.0;
             vec3 nB = texture2D( normalMap, uvB ).xyz * 2.0 - 1.0;
             vec3 mapN = normalize(vec3((nA.xy + nB.xy) * 0.65, max(0.2, nA.z + nB.z)));
             mapN.xy *= normalScale;
             normal = normalize( tbn * mapN );
           #endif`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float shoreDist = length(vWaterWorldPos.xz);
           float shallowFactor = 1.0 - smoothstep(6.2, 16.5, shoreDist);
           vec3 viewVec = normalize(cameraPosition - vWaterWorldPos);
           float fresnel = pow(1.0 - clamp(abs(viewVec.y), 0.0, 1.0), 3.0);
           vec3 oceanTint = mix(uDeepCol, uShallowCol, shallowFactor * 0.85);
           diffuseColor.rgb = mix(oceanTint, vec3(0.68, 0.88, 0.98), fresnel * 0.42);`,
        )
        .replace(
          '#include <dithering_fragment>',
          `vec3 wView = normalize(cameraPosition - vWaterWorldPos);
           vec3 wHalf = normalize(uSunDir + wView);
           float rippleSpec = pow(max(0.0, dot(normalize(vec3(normal.x * 0.45, 1.0, normal.y * 0.45)), wHalf)), 96.0);
           gl_FragColor.rgb += vec3(1.0, 0.96, 0.84) * rippleSpec * 0.55;
           #include <dithering_fragment>`,
        );
    };
    mat.customProgramCacheKey = () => `single-pass-hdri-water-${waterColor.toString(16)}`;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.userData.dynamic = true;
  mesh.userData.noShadowCast = true;

  return {
    mesh,
    update: (dt: number) => {
      uTime.value += dt;
    },
  };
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
  group.userData.dynamic = true;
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
