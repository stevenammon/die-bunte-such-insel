import * as THREE from 'three';
import pbrScanManifestData from '../../public/textures/manifest.json';

/**
 * Photorealistic PBR texture manager (Albedo + Normal + Roughness):
 * Starts immediately with deterministic procedural PBR canvases (zero flash,
 * headless-safe), then seamlessly upgrades primary surfaces (grass, sand, cobble,
 * stone, rock, wood, bark, snow) in-place with genuine CC0 Poly Haven photogrammetry
 * scans for real-world micro-detail across all 9 worlds.
 */

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

interface ScanManifestEntry {
  map?: string;
  normalMap?: string;
  roughnessMap?: string;
}

const EMBEDDED_SCAN_MANIFEST = pbrScanManifestData as Partial<
  Record<string, ScanManifestEntry>
>;

const textureSetCache = new Map<string, PbrTextureSet>();
const scanImageCache = new Map<string, Promise<HTMLImageElement | null>>();
let cachedWaterNormals: THREE.CanvasTexture | null = null;
let cachedCloudTex: THREE.CanvasTexture | null = null;

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoiseTileable(
  u: number,
  v: number,
  periodX: number,
  periodY: number,
  seed: number,
): number {
  const fx = u * periodX;
  const fy = v * periodY;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);

  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const c00 = hash2(ix0, iy0, seed);
  const c10 = hash2(ix1, iy0, seed);
  const c01 = hash2(ix0, iy1, seed);
  const c11 = hash2(ix1, iy1, seed);

  const a = c00 + (c10 - c00) * sx;
  const b = c01 + (c11 - c01) * sx;
  return a + (b - a) * sy;
}

function fbmTileable(
  u: number,
  v: number,
  basePeriodX: number,
  basePeriodY: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let px = basePeriodX;
  let py = basePeriodY;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoiseTileable(u, v, px, py, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    px *= 2;
    py *= 2;
  }
  return sum / norm;
}

function makeCanvas(size: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function buildNormalFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
): HTMLCanvasElement | null {
  const canvas = makeCanvas(size);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = height[y * size + xm];
      const hR = height[y * size + xp];
      const hD = height[ym * size + x];
      const hU = height[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export type PbrSurfaceKind =
  | 'grass'
  | 'sand'
  | 'wood'
  | 'bark'
  | 'stone'
  | 'cobble'
  | 'plaster'
  | 'snow'
  | 'rock'
  | 'metal'
  | 'fabric'
  | 'foliage'
  | 'regolith'
  | 'shingles';

interface SurfaceSpec {
  size: number;
  repeat: [number, number];
  normalStrength: number;
  sample: (
    u: number,
    v: number,
  ) => { r: number; g: number; b: number; h: number; rough: number };
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

const SURFACE_SPECS: Record<PbrSurfaceKind, SurfaceSpec> = {
  grass: {
    size: 512,
    repeat: [6, 6],
    normalStrength: 2.4,
    sample: (u, v) => {
      const macro = fbmTileable(u, v, 5, 5, 4, 11);
      const blade = fbmTileable(u, v, 48, 48, 3, 29);
      const fine = valueNoiseTileable(u, v, 96, 96, 61);
      const clover = fbmTileable(u, v, 14, 14, 2, 53);
      const h = macro * 0.35 + blade * 0.45 + fine * 0.2;
      const r = 52 + macro * 38 + blade * 20 + fine * 10 + (clover > 0.72 ? 12 : 0);
      const g = 92 + macro * 44 + blade * 32 + fine * 14;
      const b = 36 + macro * 20 + blade * 12 + fine * 6;
      return { r, g, b, h, rough: 0.78 + (1 - blade) * 0.18 };
    },
  },
  sand: {
    size: 512,
    repeat: [6, 6],
    normalStrength: 1.35,
    sample: (u, v) => {
      // Fine natural coastal sand with subtle wind ripples & mineral/shell micro-speckles
      const drift = fbmTileable(u, v, 4, 4, 3, 71);
      const ripple = Math.sin((u * 14 + drift * 2.2) * Math.PI * 2) * 0.5 + 0.5;
      const grain = fbmTileable(u, v, 64, 64, 3, 83);
      const quartz = valueNoiseTileable(u, v, 128, 128, 97);
      const sparkle = quartz > 0.88 ? 16 : 0;
      const h = ripple * 0.28 + grain * 0.42 + quartz * 0.3;
      const r = 210 + drift * 20 + grain * 14 - ripple * 5 + sparkle;
      const g = 192 + drift * 18 + grain * 12 - ripple * 6 + sparkle;
      const b = 152 + drift * 14 + grain * 10 - ripple * 7 + sparkle * 0.7;
      return { r, g, b, h, rough: sparkle > 0 ? 0.42 : 0.82 + grain * 0.14 };
    },
  },
  wood: {
    size: 512,
    repeat: [2, 2],
    normalStrength: 3.2,
    sample: (u, v) => {
      const plankRow = Math.floor(v * 6);
      const plankLocalV = (v * 6) % 1;
      const seam = plankLocalV < 0.035 || plankLocalV > 0.965 ? 1 : 0;
      const grainNoise = fbmTileable(u, v, 6, 32, 4, 101 + plankRow * 7);
      const fineFiber = valueNoiseTileable(u, v, 16, 128, 127 + plankRow * 3);
      const ring = Math.sin((v * 38 + grainNoise * 5.6) * Math.PI) * 0.5 + 0.5;
      const tint = (hash2(plankRow, 3, 19) - 0.5) * 26;
      const dark = seam ? 0.34 : 1.0;
      const h = seam ? 0.06 : 0.42 + ring * 0.34 + grainNoise * 0.14 + fineFiber * 0.1;
      const r = (128 + ring * 34 + fineFiber * 12 + tint) * dark;
      const g = (88 + ring * 24 + fineFiber * 9 + tint * 0.7) * dark;
      const b = (54 + ring * 14 + fineFiber * 6 + tint * 0.5) * dark;
      return { r, g, b, h, rough: seam ? 0.96 : 0.6 + (1 - ring) * 0.26 };
    },
  },
  bark: {
    size: 256,
    repeat: [2, 3],
    normalStrength: 5.0,
    sample: (u, v) => {
      const furrow = fbmTileable(u, v, 18, 5, 4, 131);
      const micro = fbmTileable(u, v, 36, 18, 2, 149);
      const ridge = Math.pow(furrow, 1.35);
      const h = ridge * 0.78 + micro * 0.22;
      const r = 74 + ridge * 58 + micro * 16;
      const g = 56 + ridge * 42 + micro * 12;
      const b = 40 + ridge * 26 + micro * 10;
      return { r, g, b, h, rough: 0.84 + (1 - ridge) * 0.14 };
    },
  },
  stone: {
    size: 256,
    repeat: [3, 3],
    normalStrength: 4.5,
    sample: (u, v) => {
      const rows = 6;
      const cols = 3;
      const rIdx = Math.floor(v * rows);
      const offset = (rIdx % 2) * 0.5;
      const cu = (u * cols + offset) % 1;
      const cv = (v * rows) % 1;
      const mortar = cu < 0.05 || cu > 0.95 || cv < 0.08 || cv > 0.92;
      const blockVar = (hash2(Math.floor(u * cols + offset), rIdx, 211) - 0.5) * 34;
      const grain = fbmTileable(u, v, 16, 16, 4, 223);
      const h = mortar ? 0.12 : 0.55 + grain * 0.45;
      const base = mortar ? 118 + grain * 18 : 152 + blockVar + grain * 36;
      return {
        r: base,
        g: base - 2,
        b: base - 7,
        h,
        rough: mortar ? 0.95 : 0.74 + (1 - grain) * 0.2,
      };
    },
  },
  cobble: {
    size: 256,
    repeat: [4, 4],
    normalStrength: 4.2,
    sample: (u, v) => {
      const n = fbmTileable(u, v, 10, 10, 3, 251);
      const rows = 8;
      const cols = 8;
      const rIdx = Math.floor(v * rows);
      const off = (rIdx % 2) * 0.5;
      const lx = ((u * cols + off) % 1) - 0.5;
      const ly = ((v * rows) % 1) - 0.5;
      const dist = Math.hypot(lx * 1.1, ly * 1.15);
      const stoneMask = Math.max(0, Math.min(1, (0.48 - dist) * 6));
      const shade = (hash2(Math.floor(u * cols + off), rIdx, 269) - 0.5) * 32;
      const h = stoneMask * (0.62 + n * 0.35) + (1 - stoneMask) * 0.1;
      const r = (92 + stoneMask * 68 + shade) + n * 18;
      const g = (94 + stoneMask * 65 + shade) + n * 18;
      const b = (98 + stoneMask * 60 + shade) + n * 16;
      return { r, g, b, h, rough: 0.72 + (1 - stoneMask) * 0.24 };
    },
  },
  plaster: {
    size: 256,
    repeat: [2, 2],
    normalStrength: 1.8,
    sample: (u, v) => {
      const n1 = fbmTileable(u, v, 6, 6, 4, 307);
      const n2 = fbmTileable(u, v, 24, 24, 2, 313);
      const h = n1 * 0.65 + n2 * 0.35;
      const base = 224 + (n1 - 0.5) * 22 + (n2 - 0.5) * 12;
      return { r: base, g: base - 2, b: base - 6, h, rough: 0.76 + n2 * 0.16 };
    },
  },
  snow: {
    size: 256,
    repeat: [5, 5],
    normalStrength: 2.0,
    sample: (u, v) => {
      const drift = fbmTileable(u, v, 5, 5, 4, 347);
      const sparkle = fbmTileable(u, v, 48, 48, 2, 353);
      const h = drift * 0.72 + sparkle * 0.28;
      const glint = sparkle > 0.78 ? 20 : 0;
      return {
        r: 228 + drift * 18 + glint,
        g: 236 + drift * 14 + glint,
        b: 248 + drift * 7 + glint,
        h,
        rough: glint > 0 ? 0.22 : 0.62 + (1 - drift) * 0.22,
      };
    },
  },
  rock: {
    size: 256,
    repeat: [3, 3],
    normalStrength: 5.5,
    sample: (u, v) => {
      const strata = fbmTileable(u, v, 5, 14, 4, 389);
      const crag = fbmTileable(u, v, 20, 20, 3, 401);
      const lichen = fbmTileable(u, v, 8, 8, 2, 419);
      const h = strata * 0.6 + crag * 0.4;
      const moss = lichen > 0.73 ? (lichen - 0.73) * 2.4 : 0;
      const r = 98 + h * 64 - moss * 26;
      const g = 96 + h * 62 + moss * 14;
      const b = 94 + h * 58 - moss * 28;
      return { r, g, b, h, rough: 0.8 + (1 - crag) * 0.16 };
    },
  },
  metal: {
    size: 256,
    repeat: [2, 2],
    normalStrength: 1.5,
    sample: (u, v) => {
      const brush = fbmTileable(u, v, 6, 48, 3, 443);
      const patina = fbmTileable(u, v, 8, 8, 3, 457);
      const h = brush * 0.7 + patina * 0.3;
      const val = 198 + (brush - 0.5) * 34 + (patina - 0.5) * 24;
      return { r: val, g: val, b: val, h, rough: 0.22 + patina * 0.26 };
    },
  },
  fabric: {
    size: 256,
    repeat: [4, 4],
    normalStrength: 2.2,
    sample: (u, v) => {
      const warp = Math.sin(u * 64 * Math.PI) * 0.5 + 0.5;
      const weft = Math.sin(v * 64 * Math.PI) * 0.5 + 0.5;
      const weave = (warp + weft) * 0.5;
      const fold = fbmTileable(u, v, 4, 4, 3, 479);
      const h = weave * 0.4 + fold * 0.6;
      const val = 212 + (weave - 0.5) * 22 + (fold - 0.5) * 26;
      return { r: val, g: val - 4, b: val - 10, h, rough: 0.84 + (1 - weave) * 0.12 };
    },
  },
  foliage: {
    size: 256,
    repeat: [3, 3],
    normalStrength: 3.8,
    sample: (u, v) => {
      const leaf = fbmTileable(u, v, 20, 20, 4, 509);
      const vein = fbmTileable(u, v, 40, 12, 2, 521);
      const h = leaf * 0.72 + vein * 0.28;
      const r = 42 + leaf * 48 + vein * 16;
      const g = 88 + leaf * 68 + vein * 22;
      const b = 34 + leaf * 28;
      return { r, g, b, h, rough: 0.58 + (1 - leaf) * 0.28 };
    },
  },
  regolith: {
    size: 256,
    repeat: [5, 5],
    normalStrength: 4.5,
    sample: (u, v) => {
      const base = fbmTileable(u, v, 8, 8, 4, 563);
      const dust = fbmTileable(u, v, 36, 36, 2, 577);
      const crater = Math.pow(fbmTileable(u, v, 5, 5, 2, 593), 2);
      const h = base * 0.5 + dust * 0.25 + crater * 0.25;
      const val = 104 + h * 68;
      return { r: val, g: val + 2, b: val + 8, h, rough: 0.86 + dust * 0.12 };
    },
  },
  shingles: {
    size: 256,
    repeat: [3, 3],
    normalStrength: 4.6,
    sample: (u, v) => {
      const rows = 8;
      const cols = 6;
      const rIdx = Math.floor(v * rows);
      const off = (rIdx % 2) * 0.5;
      const cu = (u * cols + off) % 1;
      const cv = (v * rows) % 1;
      const lip = cv < 0.12 ? 0.2 : 1.0;
      const gap = cu < 0.05 || cu > 0.95 ? 0.3 : 1.0;
      const n = fbmTileable(u, v, 14, 14, 3, 613);
      const tint = (hash2(Math.floor(u * cols + off), rIdx, 619) - 0.5) * 28;
      const h = cv * 0.7 * gap + n * 0.25;
      const r = (158 + tint + n * 24) * lip * gap;
      const g = (66 + tint * 0.6 + n * 16) * lip * gap;
      const b = (48 + tint * 0.4 + n * 12) * lip * gap;
      return { r, g, b, h, rough: 0.74 + (1 - cv) * 0.2 };
    },
  },
};

interface BaseCanvasSet {
  albedoCanvas: HTMLCanvasElement;
  normalCanvas: HTMLCanvasElement;
  roughCanvas: HTMLCanvasElement;
  albedoTextures: THREE.CanvasTexture[];
  normalTextures: THREE.CanvasTexture[];
  roughTextures: THREE.CanvasTexture[];
}

const baseCanvasCache = new Map<PbrSurfaceKind, BaseCanvasSet>();

function loadScanImage(url: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const existing = scanImageCache.get(url);
  if (existing) return existing;

  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  scanImageCache.set(url, p);
  return p;
}

function upgradeBaseCanvasWithScan(
  canvas: HTMLCanvasElement,
  textures: THREE.CanvasTexture[],
  url: string | undefined,
  isAlbedo: boolean,
  kind: PbrSurfaceKind,
): void {
  if (!url) return;
  void loadScanImage(url).then((img) => {
    if (!img) return;
    // Always preserve full 512x512 photogrammetry sharpness (only 8 deduplicated base canvases total!)
    const targetSize = Math.min(512, Math.max(canvas.width, img.naturalWidth || 512));
    if (canvas.width !== targetSize || canvas.height !== targetSize) {
      canvas.width = targetSize;
      canvas.height = targetSize;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    if (isAlbedo) {
      const bright =
        kind === 'wood' || kind === 'bark'
          ? 1.55
          : kind === 'grass' || kind === 'rock' || kind === 'cobble'
            ? 1.32
            : 1.15;
      ctx.filter = `brightness(${bright}) contrast(1.06)`;
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    for (const tex of textures) {
      tex.needsUpdate = true;
    }
  });
}

function getOrCreateBaseCanvases(kind: PbrSurfaceKind): BaseCanvasSet | null {
  const existing = baseCanvasCache.get(kind);
  if (existing) return existing;

  const spec = SURFACE_SPECS[kind];
  // Use crisp 256px base canvases on mobile/low quality (4x less CPU & VRAM) and 512px on desktop
  const isSmallGpu =
    typeof window !== 'undefined' &&
    Math.min(window.innerWidth, window.innerHeight) < 820;
  const size = isSmallGpu ? Math.min(256, spec.size) : spec.size;

  const albedoCanvas = makeCanvas(size);
  const roughCanvas = makeCanvas(size);
  if (!albedoCanvas || !roughCanvas) return null;

  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  if (!aCtx || !rCtx) return null;

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const s = spec.sample(u, v);
      const i = y * size + x;
      height[i] = s.h;

      const idx = i * 4;
      aImg.data[idx] = clampByte(s.r);
      aImg.data[idx + 1] = clampByte(s.g);
      aImg.data[idx + 2] = clampByte(s.b);
      aImg.data[idx + 3] = 255;

      const rv = clampByte(s.rough * 255);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalCanvas = buildNormalFromHeight(height, size, spec.normalStrength);
  if (!normalCanvas) return null;

  const base: BaseCanvasSet = {
    albedoCanvas,
    normalCanvas,
    roughCanvas,
    albedoTextures: [],
    normalTextures: [],
    roughTextures: [],
  };
  baseCanvasCache.set(kind, base);

  // Seamlessly swap in real CC0 Poly Haven photogrammetry scans once per surface kind!
  const scan = EMBEDDED_SCAN_MANIFEST[kind];
  if (scan) {
    upgradeBaseCanvasWithScan(albedoCanvas, base.albedoTextures, scan.map, true, kind);
    upgradeBaseCanvasWithScan(normalCanvas, base.normalTextures, scan.normalMap, false, kind);
    upgradeBaseCanvasWithScan(roughCanvas, base.roughTextures, scan.roughnessMap, false, kind);
  }

  return base;
}

export function getPbrTextureSet(
  kind: PbrSurfaceKind,
  repeatOverride?: [number, number],
): PbrTextureSet | null {
  if (typeof document === 'undefined') return null;

  const key = repeatOverride
    ? `${kind}:${repeatOverride[0]}x${repeatOverride[1]}`
    : kind;
  const cached = textureSetCache.get(key);
  if (cached) return cached;

  const base = getOrCreateBaseCanvases(kind);
  if (!base) return null;

  const spec = SURFACE_SPECS[kind];
  const rep = repeatOverride ?? spec.repeat;
  const map = configureTexture(base.albedoCanvas, rep[0], rep[1], true);
  const normalMap = configureTexture(base.normalCanvas, rep[0], rep[1], false);
  const roughnessMap = configureTexture(base.roughCanvas, rep[0], rep[1], false);

  base.albedoTextures.push(map);
  base.normalTextures.push(normalMap);
  base.roughTextures.push(roughnessMap);

  const set: PbrTextureSet = { map, normalMap, roughnessMap };
  textureSetCache.set(key, set);
  return set;
}

/**
 * Generates a 256x256 seamless ocean wave normal map for Three.js Water shader.
 */
export function getWaterNormalTexture(): THREE.CanvasTexture | null {
  if (cachedWaterNormals) return cachedWaterNormals;
  if (typeof document === 'undefined') return null;

  const size = 512;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w1 = fbmTileable(u, v, 6, 6, 4, 701);
      const w2 = fbmTileable(u + 0.37, v + 0.19, 18, 18, 3, 733);
      const capillary = valueNoiseTileable(u, v, 48, 48, 761);
      const swell = Math.sin((u * 5 + v * 3 + w1 * 1.4) * Math.PI * 2) * 0.5 + 0.5;
      height[y * size + x] = w1 * 0.42 + w2 * 0.32 + swell * 0.16 + capillary * 0.1;
    }
  }

  const canvas = buildNormalFromHeight(height, size, 3.2);
  if (!canvas) return null;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  cachedWaterNormals = tex;
  return tex;
}

/**
 * Soft photorealistic wispy cloud texture (alpha feathered) for high-altitude sky clouds.
 */
export function getSoftCloudTexture(): THREE.CanvasTexture | null {
  if (cachedCloudTex) return cachedCloudTex;
  if (typeof document === 'undefined') return null;

  const size = 256;
  const canvas = makeCanvas(size);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const dist = Math.hypot(nx * 0.9, ny * 1.35);
      const falloff = Math.max(0, 1 - dist);
      const n = fbmTileable(x / size, y / size, 4, 4, 4, 809);
      const alpha = Math.max(0, Math.min(1, Math.pow(falloff, 1.45) * (n * 1.65 - 0.15)));
      // Subtle sun-lit top vs cool underside gradient
      const topShade = Math.max(0, Math.min(1, 0.5 - ny * 0.55 + n * 0.2));
      const idx = (y * size + x) * 4;
      img.data[idx] = clampByte(225 + topShade * 30);
      img.data[idx + 1] = clampByte(230 + topShade * 25);
      img.data[idx + 2] = clampByte(240 + topShade * 15);
      img.data[idx + 3] = clampByte(alpha * 225);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedCloudTex = tex;
  return tex;
}
