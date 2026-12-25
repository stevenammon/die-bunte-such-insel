import * as THREE from 'three';

/**
 * Shared frame-synced uniforms for custom Three.js PBR shader enhancements
 * (animated water caustics, gentle foliage wind sway).
 */
export const SHARED_SHADER_UNIFORMS = {
  uTime: { value: 0 },
};

export function updateRealisticShaders(elapsed: number): void {
  SHARED_SHADER_UNIFORMS.uTime.value = elapsed;
}

export interface TerrainShaderOptions {
  /** Steep-slope rock cliff color (hex). */
  cliffColor?: number;
  /** How strongly steep slopes expose stratified cliff rock (0..1). */
  cliffStrength?: number;
  /** Y-height below which shoreline gets wet & glossy (undefined = disabled). */
  wetLevel?: number;
  /** Strength of animated sunlight water caustics (0 = disabled, 0.3..0.85). */
  causticsStrength?: number;
  /** Maximum world Y for water caustics (e.g. 0.25 on beaches, 20.0 underwater). */
  causticsMaxY?: number;
  /** Tint color of the underwater caustic light web. */
  causticsColor?: number;
  /** Soft drifting cloud shadow strength across outdoor landscapes (0 = off, 0.16 = gentle). */
  cloudShadows?: number;
}

/**
 * Upgrades any Three.js MeshStandardMaterial / MeshPhysicalMaterial terrain with:
 * 1) World-space slope-based stratified rock cliffs (eliminates stretched grass on steep walls)
 * 2) Physically darker & glossy wet shoreline band near water level
 * 3) Gently drifting open-world cloud shadows across sunlit terrain
 * 4) Animated dual-layer underwater & shallow-water sunlight caustics
 */
export function enhanceTerrainMaterial(
  mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  opts: TerrainShaderOptions = {},
): void {
  const cliffCol = new THREE.Color(opts.cliffColor ?? 0x5f6368);
  const causticsCol = new THREE.Color(opts.causticsColor ?? 0x9ef0ff);
  const cliffStrength = opts.cliffStrength ?? 0.78;
  const wetLevel = opts.wetLevel ?? -999;
  const causticsStrength = opts.causticsStrength ?? 0;
  const causticsMaxY = opts.causticsMaxY ?? 0.25;
  const cloudShadows = opts.cloudShadows ?? 0.16;

  const cacheKey = [
    'terrain-pbr-v2',
    cliffCol.getHexString(),
    cliffStrength.toFixed(2),
    wetLevel.toFixed(2),
    causticsStrength.toFixed(2),
    causticsMaxY.toFixed(2),
    cloudShadows.toFixed(2),
  ].join('|');

  mat.customProgramCacheKey = () => cacheKey;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = SHARED_SHADER_UNIFORMS.uTime;
    shader.uniforms.uCliffColor = { value: cliffCol };
    shader.uniforms.uCliffStrength = { value: cliffStrength };
    shader.uniforms.uWetLevel = { value: wetLevel };
    shader.uniforms.uCausticsStrength = { value: causticsStrength };
    shader.uniforms.uCausticsMaxY = { value: causticsMaxY };
    shader.uniforms.uCausticsColor = { value: causticsCol };
    shader.uniforms.uCloudShadows = { value: cloudShadows };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTerrainWPos;
varying vec3 vTerrainWNorm;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 tWPos = modelMatrix * vec4(transformed, 1.0);
vTerrainWPos = tWPos.xyz;
vTerrainWNorm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform vec3 uCliffColor;
uniform float uCliffStrength;
uniform float uWetLevel;
uniform float uCausticsStrength;
uniform float uCausticsMaxY;
uniform vec3 uCausticsColor;
uniform float uCloudShadows;
varying vec3 vTerrainWPos;
varying vec3 vTerrainWNorm;

float terrainCausticPattern(vec2 p, float t) {
  vec2 a = p * 1.45 + vec2(t * 0.38, -t * 0.27);
  vec2 b = p * 2.15 + vec2(-t * 0.31, t * 0.44);
  float w1 = sin(a.x + sin(a.y * 1.3 + t * 0.5));
  float w2 = sin(b.y + cos(b.x * 1.25 - t * 0.45));
  float ridge = 1.0 - abs(w1 * 0.55 + w2 * 0.45);
  return pow(clamp(ridge, 0.0, 1.0), 4.0);
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  // 1) Slope-based stratified rock exposure on steep mountain/cliff slopes
  float slope = 1.0 - clamp(vTerrainWNorm.y, 0.0, 1.0);
  float cliffMask = smoothstep(0.16, 0.52, slope) * uCliffStrength;
  float strata = 0.84
    + 0.16 * sin(vTerrainWPos.y * 5.2 + sin(vTerrainWPos.x * 0.9 + vTerrainWPos.z * 0.9) * 1.6)
    + 0.08 * sin(vTerrainWPos.x * 3.4 - vTerrainWPos.z * 2.8);
  vec3 cliffTint = uCliffColor * strata;
  diffuseColor.rgb = mix(diffuseColor.rgb, cliffTint, cliffMask);

  // 2) Physically darker wet sand/earth near water level
  if (uWetLevel > -500.0) {
    float wetBand = 1.0 - smoothstep(uWetLevel - 0.18, uWetLevel + 0.26, vTerrainWPos.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.58, wetBand * 0.82);
  }

  // 3) Gently drifting open-world cloud shadows gliding across landscapes
  if (uCloudShadows > 0.001) {
    vec2 cp = vTerrainWPos.xz * 0.095 + vec2(uTime * 0.055, uTime * 0.028);
    float cWave = sin(cp.x + sin(cp.y * 0.85)) * 0.5 + cos(cp.y * 1.1 - cp.x * 0.55) * 0.5;
    float cMask = smoothstep(0.28, 0.88, cWave * 0.5 + 0.5);
    diffuseColor.rgb *= (1.0 - cMask * uCloudShadows);
  }
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
if (uWetLevel > -500.0) {
  float wetGloss = 1.0 - smoothstep(uWetLevel - 0.12, uWetLevel + 0.22, vTerrainWPos.y);
  roughnessFactor = mix(roughnessFactor, 0.15, wetGloss * 0.88);
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
if (uCausticsStrength > 0.001) {
  float subMask = 1.0 - smoothstep(uCausticsMaxY - 0.35, uCausticsMaxY + 0.25, vTerrainWPos.y);
  float upMask = smoothstep(0.25, 0.85, vTerrainWNorm.y);
  float distFade = 1.0 - smoothstep(14.0, 38.0, length(vTerrainWPos.xz));
  float c1 = terrainCausticPattern(vTerrainWPos.xz * 0.65, uTime);
  float c2 = terrainCausticPattern(vTerrainWPos.xz * 1.05 + vec2(3.1, 1.7), -uTime * 0.82);
  float caustic = (c1 * 0.65 + c2 * 0.55) * subMask * upMask * distFade * uCausticsStrength;
  totalEmissiveRadiance += uCausticsColor * caustic;
}`,
      );
  };

  mat.needsUpdate = true;
}

export interface WeatheringOptions {
  mode: 'snow' | 'moss';
  strength?: number;
  color?: number;
}

/**
 * Adds natural upward-facing snow dust or forest moss patina to rocks, cliffs, and roofs
 * based on world-space surface normals + organic noise breakup.
 */
export function enhanceWeatheringMaterial(
  mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  opts: WeatheringOptions,
): void {
  const coatColor = new THREE.Color(
    opts.color ?? (opts.mode === 'snow' ? 0xf2f7fc : 0x4b6e3c),
  );
  const strength = opts.strength ?? (opts.mode === 'snow' ? 0.72 : 0.48);

  const cacheKey = `weather-${opts.mode}-${coatColor.getHexString()}-${strength.toFixed(2)}`;
  mat.customProgramCacheKey = () => cacheKey;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCoatColor = { value: coatColor };
    shader.uniforms.uCoatStrength = { value: strength };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWeatherWPos;
varying vec3 vWeatherWNorm;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vWeatherWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vWeatherWNorm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uCoatColor;
uniform float uCoatStrength;
varying vec3 vWeatherWPos;
varying vec3 vWeatherWNorm;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  float breakup = 0.5 + 0.5 * sin(vWeatherWPos.x * 4.3 + vWeatherWPos.z * 3.7)
    * cos(vWeatherWPos.z * 5.1 - vWeatherWPos.y * 2.9);
  float topMask = smoothstep(0.54 - breakup * 0.14, 0.86, vWeatherWNorm.y) * uCoatStrength;
  diffuseColor.rgb = mix(diffuseColor.rgb, uCoatColor, topMask);
}`,
      );
  };

  mat.needsUpdate = true;
}

// ============================================================================
// BOTANICAL ALPHA-CUTOUT FOLIAGE CARDS (REAL LEAVES & CONIFER NEEDLES)
// ============================================================================

export type FoliageCardKind = 'oak' | 'pine' | 'jungle';

interface FoliageCardTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

const foliageTextureCache = new Map<FoliageCardKind, FoliageCardTextureSet>();
const foliageMaterialCache = new Map<string, THREE.MeshStandardMaterial>();

function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildFoliageCardTextures(
  kind: FoliageCardKind,
): FoliageCardTextureSet | null {
  const existing = foliageTextureCache.get(kind);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  if (!ctx) return null;

  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const nCtx = normCanvas.getContext('2d');
  if (!nCtx) return null;

  ctx.clearRect(0, 0, size, size);
  nCtx.fillStyle = 'rgb(128,128,255)';
  nCtx.fillRect(0, 0, size, size);

  const rng = seededRng(
    kind === 'oak' ? 4019 : kind === 'pine' ? 7321 : 9187,
  );

  if (kind === 'oak' || kind === 'jungle') {
    // Draw woody central stem + branching twigs
    ctx.strokeStyle = kind === 'jungle' ? '#3d4f28' : '#4a3724';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.94);
    ctx.quadraticCurveTo(size * 0.48, size * 0.56, size * 0.5, size * 0.18);
    ctx.stroke();

    const twigs: [number, number, number, number][] = [
      [0.5, 0.78, 0.24, 0.56],
      [0.5, 0.74, 0.77, 0.54],
      [0.5, 0.56, 0.2, 0.32],
      [0.5, 0.52, 0.8, 0.3],
      [0.5, 0.36, 0.34, 0.16],
      [0.5, 0.34, 0.67, 0.15],
    ];
    ctx.lineWidth = 4;
    for (const [x0, y0, x1, y1] of twigs) {
      ctx.beginPath();
      ctx.moveTo(x0 * size, y0 * size);
      ctx.lineTo(x1 * size, y1 * size);
      ctx.stroke();
    }

    const leafCount = kind === 'jungle' ? 32 : 52;
    for (let i = 0; i < leafCount; i++) {
      const layer = i / leafCount;
      const angleSpread = rng() * Math.PI * 2;
      const rad = Math.pow(rng(), 0.62) * size * 0.37;
      const cx = size * 0.5 + Math.cos(angleSpread) * rad * 0.98;
      const cy = size * 0.49 + Math.sin(angleSpread) * rad * 0.94;
      const rot = Math.atan2(cy - size * 0.65, cx - size * 0.5) + (rng() - 0.5) * 0.75;
      const len = (kind === 'jungle' ? 56 : 36) + rng() * (kind === 'jungle' ? 38 : 26);
      const wid = len * (kind === 'jungle' ? 0.44 : 0.56);

      // Deeper shadows for back leaves, vibrant sunlit tones for outer leaves
      const shade = 0.62 + layer * 0.48 + (rng() - 0.5) * 0.16;
      const r = Math.min(255, Math.round((kind === 'jungle' ? 92 : 118) * shade));
      const g = Math.min(255, Math.round((kind === 'jungle' ? 168 : 176) * shade));
      const b = Math.min(255, Math.round((kind === 'jungle' ? 76 : 90) * shade));

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      // Tapered organic leaf silhouette
      const grad = ctx.createLinearGradient(-len * 0.45, 0, len * 0.55, 0);
      grad.addColorStop(0, `rgb(${Math.round(r * 0.78)},${Math.round(g * 0.82)},${Math.round(b * 0.75)})`);
      grad.addColorStop(0.55, `rgb(${r},${g},${b})`);
      grad.addColorStop(1, `rgb(${Math.min(255, Math.round(r * 1.18))},${Math.min(255, Math.round(g * 1.14))},${Math.min(255, Math.round(b * 1.02))})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.bezierCurveTo(-len * 0.2, -wid, len * 0.22, -wid * 0.82, len * 0.55, 0);
      ctx.bezierCurveTo(len * 0.22, wid * 0.82, -len * 0.2, wid, -len * 0.5, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle central leaf midrib vein
      ctx.strokeStyle = `rgba(${Math.min(255, r + 35)},${Math.min(255, g + 35)},${Math.min(255, b + 20)},0.45)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, 0);
      ctx.lineTo(len * 0.42, 0);
      ctx.stroke();
      ctx.restore();

      // Matching cupped leaf normal tilt for realistic sunlight grazing
      nCtx.save();
      nCtx.translate(cx, cy);
      nCtx.rotate(rot);
      const nx = Math.round(128 + Math.cos(rot) * 34);
      const ny = Math.round(128 + Math.sin(rot) * 34);
      nCtx.fillStyle = `rgb(${nx},${ny},235)`;
      nCtx.beginPath();
      nCtx.ellipse(0, 0, len * 0.45, wid * 0.55, 0, 0, Math.PI * 2);
      nCtx.fill();
      nCtx.restore();
    }
  } else {
    // 'pine': detailed spruce/pine conifer branch with radiating needle fans
    const branches: [number, number, number, number, number][] = [
      [0.5, 0.95, 0.5, 0.08, 10],
      [0.5, 0.78, 0.16, 0.46, 6],
      [0.5, 0.76, 0.84, 0.44, 6],
      [0.5, 0.56, 0.18, 0.24, 5],
      [0.5, 0.54, 0.82, 0.22, 5],
      [0.5, 0.34, 0.3, 0.1, 4],
      [0.5, 0.32, 0.7, 0.1, 4],
    ];

    // Dense needles along every twig
    for (const [x0, y0, x1, y1, w] of branches) {
      const dx = (x1 - x0) * size;
      const dy = (y1 - y0) * size;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const steps = Math.max(18, Math.round(len / 4.2));

      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const bx = x0 * size + dx * t;
        const by = y0 * size + dy * t;
        for (const side of [-1, 1]) {
          const nLen = (24 + rng() * 24) * (1.1 - t * 0.45);
          const nAng = ang + side * (0.48 + rng() * 0.45);
          const shade = 0.65 + t * 0.42 + (rng() - 0.5) * 0.2;
          const r = Math.min(255, Math.round(92 * shade));
          const g = Math.min(255, Math.round(156 * shade));
          const b = Math.min(255, Math.round(104 * shade));

          ctx.strokeStyle = `rgb(${r},${g},${b})`;
          ctx.lineWidth = 2.6 + rng() * 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(nAng) * nLen, by + Math.sin(nAng) * nLen);
          ctx.stroke();

          nCtx.strokeStyle = `rgb(${Math.round(128 + Math.cos(nAng) * 42)},${Math.round(128 + Math.sin(nAng) * 42)},225)`;
          nCtx.lineWidth = 3;
          nCtx.beginPath();
          nCtx.moveTo(bx, by);
          nCtx.lineTo(bx + Math.cos(nAng) * nLen, by + Math.sin(nAng) * nLen);
          nCtx.stroke();
        }
      }

      // Woody core twig
      ctx.strokeStyle = '#4a3525';
      ctx.lineWidth = w * 0.55;
      ctx.beginPath();
      ctx.moveTo(x0 * size, y0 * size);
      ctx.lineTo(x1 * size, y1 * size);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  const set = { map, normalMap };
  foliageTextureCache.set(kind, set);
  return set;
}

/**
 * Returns a cached photorealistic alpha-cutout foliage card material with gentle
 * GPU wind sway driven by SHARED_SHADER_UNIFORMS.uTime.
 */
export function getFoliageCardMaterial(
  kind: FoliageCardKind,
  tint = 0xffffff,
  windStrength = 0.045,
): THREE.MeshStandardMaterial {
  const key = `${kind}|${tint.toString(16)}|${windStrength.toFixed(3)}`;
  const cached = foliageMaterialCache.get(key);
  if (cached) return cached;

  const tex = buildFoliageCardTextures(kind);
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    map: tex?.map ?? null,
    normalMap: tex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    alphaTest: 0.42,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  if (windStrength > 0.001) {
    mat.customProgramCacheKey = () => `foliage-wind-${windStrength.toFixed(3)}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = SHARED_SHADER_UNIFORMS.uTime;
      shader.uniforms.uWind = { value: windStrength };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uTime;
uniform float uWind;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
{
  vec4 wOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float phase = wOrigin.x * 0.7 + wOrigin.z * 0.5 + position.y * 1.8;
  float gust = sin(uTime * 1.9 + phase) * 0.65 + sin(uTime * 3.4 - phase * 0.7) * 0.35;
  transformed.x += gust * uWind * (0.4 + uv.y * 0.8);
  transformed.z += cos(uTime * 1.5 + phase) * uWind * 0.55 * (0.4 + uv.y * 0.8);
}`,
        );
    };
  }

  mat.userData.sharedResource = true;
  foliageMaterialCache.set(key, mat);
  return mat;
}

// ============================================================================
// SOFT GROUND CONTACT SHADOW DECALS (ELIMINATES FLOATY OBJECT LOOK)
// ============================================================================

let cachedContactShadowMat: THREE.MeshBasicMaterial | null = null;
const SHARED_CONTACT_SHADOW_GEO = new THREE.PlaneGeometry(1, 1);
SHARED_CONTACT_SHADOW_GEO.rotateX(-Math.PI / 2);

function getContactShadowMaterial(): THREE.MeshBasicMaterial | null {
  if (cachedContactShadowMat) return cachedContactShadowMat;
  if (typeof document === 'undefined') return null;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(6, 10, 18, 0.52)');
  grad.addColorStop(0.45, 'rgba(8, 12, 22, 0.28)');
  grad.addColorStop(0.8, 'rgba(10, 15, 25, 0.08)');
  grad.addColorStop(1, 'rgba(10, 15, 25, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;

  cachedContactShadowMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  cachedContactShadowMat.userData.sharedResource = true;
  return cachedContactShadowMat;
}

/**
 * Creates a soft ground-hugging ambient-occlusion contact shadow disc sized to
 * an object's X/Z bounding footprint so it sits firmly grounded on terrain or ledges.
 */
export function createContactShadowMesh(localBox: THREE.Box3): THREE.Mesh | null {
  const mat = getContactShadowMaterial();
  if (!mat) return null;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  localBox.getSize(size);
  localBox.getCenter(center);

  const sx = Math.max(0.32, size.x * 1.25);
  const sz = Math.max(0.32, size.z * 1.25);

  const mesh = new THREE.Mesh(SHARED_CONTACT_SHADOW_GEO, mat);
  mesh.position.set(center.x, 0.014, center.z);
  mesh.scale.set(sx, 1, sz);
  mesh.renderOrder = 2;
  mesh.raycast = () => {
    // Contact shadow never intercepts taps/raycasts
  };
  return mesh;
}
