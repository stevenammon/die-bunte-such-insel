import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { TimeOfDay, WorldId } from '../types/game';
import { getActiveGraphicsQuality } from './performanceProfile';

/**
 * Lightweight filmic color grading + smart vibrance + split-tone warmth + gentle
 * cinema-lens vignette pass. Transforms flat WebGL frames into vivid, luminous
 * Pixar/Unreal-style diorama photography without blowing out highlights.
 */
export const CinematicGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVibrance: { value: 0.24 },
    uContrast: { value: 1.07 },
    uWarmth: { value: 0.035 },
    uVignette: { value: 0.15 },
    uTiltShift: { value: 1.0 },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVibrance;
    uniform float uContrast;
    uniform float uWarmth;
    uniform float uVignette;
    uniform float uTiltShift;
    uniform vec2 uTexelSize;
    varying vec2 vUv;

    void main() {
      vec4 centerSample = texture2D(tDiffuse, vUv);
      vec3 col = centerSample.rgb;

      // 0) Optional Miniature Tilt-Shift Diorama Bokeh (keeps central 56% razor sharp!)
      if (uTiltShift > 0.01) {
        float edgeDist = abs(vUv.y - 0.5);
        float blurAmt = smoothstep(0.28, 0.5, edgeDist) * 2.6 * uTiltShift;
        if (blurAmt > 0.05) {
          vec2 px = uTexelSize * blurAmt;
          vec3 acc = col * 0.24;
          acc += texture2D(tDiffuse, vUv + vec2( px.x,  0.0)).rgb * 0.095;
          acc += texture2D(tDiffuse, vUv + vec2(-px.x,  0.0)).rgb * 0.095;
          acc += texture2D(tDiffuse, vUv + vec2( 0.0,  px.y)).rgb * 0.095;
          acc += texture2D(tDiffuse, vUv + vec2( 0.0, -px.y)).rgb * 0.095;
          acc += texture2D(tDiffuse, vUv + vec2( px.x * 0.72,  px.y * 0.72)).rgb * 0.095;
          acc += texture2D(tDiffuse, vUv + vec2(-px.x * 0.72,  px.y * 0.72)).rgb * 0.095;
          acc += texture2D(tDiffuse, vUv + vec2( px.x * 0.72, -px.y * 0.72)).rgb * 0.095;
          acc += texture2D(tDiffuse, vUv + vec2(-px.x * 0.72, -px.y * 0.72)).rgb * 0.095;
          col = acc;
        }
      }

      // 1) Gentle filmic S-curve contrast around mid-grey
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

      // 2) Smart vibrance: boosts muted greens/blues/woods while protecting already vivid pixels
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      float vibBoost = uVibrance * (1.0 - clamp(sat * 1.15, 0.0, 1.0));
      col = mix(vec3(luma), col, 1.0 + vibBoost);

      // 3) Subtle warm golden sunlight lift in highlights, clean cool crispness in deep shadows
      float hi = smoothstep(0.45, 0.95, luma);
      float lo = 1.0 - smoothstep(0.05, 0.42, luma);
      col += vec3(uWarmth, uWarmth * 0.52, -uWarmth * 0.35) * hi;
      col += vec3(-uWarmth * 0.2, 0.0, uWarmth * 0.42) * lo;

      // 4) Soft photographic lens vignette framing the 3D scene
      vec2 centered = (vUv - 0.5) * vec2(1.12, 1.0);
      float dist = length(centered);
      float vig = 1.0 - smoothstep(0.42, 0.92, dist) * uVignette;
      col *= vig;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), centerSample.a);
    }
  `,
};

export function createCinematicGradingPass(width = 1280, height = 720): ShaderPass {
  const pass = new ShaderPass(CinematicGradingShader);
  pass.uniforms.uTexelSize.value.set(1 / Math.max(1, width), 1 / Math.max(1, height));
  return pass;
}

// ============================================================================
// LIVING AMBIENT ATMOSPHERE PARTICLES (FIREFLIES, SNOW, POLLEN, EMBERS, PLANKTON)
// ============================================================================

let cachedSoftDotTex: THREE.CanvasTexture | null = null;

function getSoftGlowParticleTexture(): THREE.CanvasTexture | null {
  if (cachedSoftDotTex) return cachedSoftDotTex;
  if (typeof document === 'undefined') return null;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.32, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.68, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedSoftDotTex = tex;
  return tex;
}

export interface AmbientParticleField {
  points: THREE.Points;
  update: (elapsed: number, dt: number, timeOfDay: TimeOfDay) => void;
  dispose: () => void;
}

interface ParticleTheme {
  count: number;
  color: number;
  nightColor: number;
  size: number;
  opacity: number;
  mode: 'pollen' | 'fireflies' | 'snow' | 'embers' | 'plankton' | 'stardust';
}

const WORLD_PARTICLE_THEMES: Record<WorldId, ParticleTheme> = {
  island: {
    count: 95,
    color: 0xfff4c2,
    nightColor: 0xffe484,
    size: 0.22,
    opacity: 0.62,
    mode: 'pollen',
  },
  pirate: {
    count: 85,
    color: 0xe6f8ff,
    nightColor: 0xffe08a,
    size: 0.2,
    opacity: 0.55,
    mode: 'pollen',
  },
  forest: {
    count: 130,
    color: 0xfef08a,
    nightColor: 0xfde047,
    size: 0.28,
    opacity: 0.85,
    mode: 'fireflies',
  },
  space: {
    count: 90,
    color: 0xbae6fd,
    nightColor: 0xc4b5fd,
    size: 0.2,
    opacity: 0.65,
    mode: 'stardust',
  },
  alps: {
    count: 210,
    color: 0xffffff,
    nightColor: 0xdbeafe,
    size: 0.24,
    opacity: 0.82,
    mode: 'snow',
  },
  castle: {
    count: 110,
    color: 0xffebb3,
    nightColor: 0xfbbf24,
    size: 0.24,
    opacity: 0.72,
    mode: 'fireflies',
  },
  dino: {
    count: 120,
    color: 0xff944d,
    nightColor: 0xff6b2b,
    size: 0.26,
    opacity: 0.78,
    mode: 'embers',
  },
  reef: {
    count: 140,
    color: 0xa5f3fc,
    nightColor: 0x5eead4,
    size: 0.21,
    opacity: 0.66,
    mode: 'plankton',
  },
  farm: {
    count: 100,
    color: 0xfff6cc,
    nightColor: 0xfde047,
    size: 0.22,
    opacity: 0.64,
    mode: 'pollen',
  },
};

/**
 * Spawns soft glowing 3D atmosphere particles (fireflies, falling alpine snow,
 * volcanic embers, underwater plankton, sunlit pollen) so every world breathes with life.
 */
export function createAmbientWorldParticles(worldId: WorldId): AmbientParticleField {
  const theme = WORLD_PARTICLE_THEMES[worldId];
  const quality = getActiveGraphicsQuality();
  const n =
    quality === 'low'
      ? Math.max(28, Math.round(theme.count * 0.45))
      : quality === 'medium'
        ? Math.max(40, Math.round(theme.count * 0.72))
        : theme.count;
  const positions = new Float32Array(n * 3);
  const seeds = new Float32Array(n * 3);

  let rng = 1337 + worldId.charCodeAt(0) * 97;
  const next = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  for (let i = 0; i < n; i++) {
    const rad = Math.sqrt(next()) * 11.5;
    const ang = next() * Math.PI * 2;
    positions[i * 3] = Math.cos(ang) * rad;
    positions[i * 3 + 1] = 0.6 + next() * (theme.mode === 'snow' ? 11.5 : 6.2);
    positions[i * 3 + 2] = Math.sin(ang) * rad;

    seeds[i * 3] = next() * Math.PI * 2;
    seeds[i * 3 + 1] = 0.55 + next() * 0.9;
    seeds[i * 3 + 2] = 0.4 + next() * 0.8;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: theme.color,
    map: getSoftGlowParticleTexture() ?? null,
    size: theme.size,
    transparent: true,
    opacity: theme.opacity,
    depthWrite: false,
    blending:
      theme.mode === 'snow' ? THREE.NormalBlending : THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.name = `ambient-particles-${worldId}`;
  points.frustumCulled = false;

  const dayCol = new THREE.Color(theme.color);
  const nightCol = new THREE.Color(theme.nightColor);

  return {
    points,
    update: (elapsed: number, dt: number, timeOfDay: TimeOfDay) => {
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;

      const isNight = timeOfDay === 'night';
      mat.color.copy(isNight ? nightCol : dayCol);
      mat.opacity =
        theme.mode === 'fireflies'
          ? isNight
            ? 0.96
            : timeOfDay === 'sunset'
              ? 0.88
              : 0.65
          : theme.opacity;

      for (let i = 0; i < n; i++) {
        const idx = i * 3;
        const ph = seeds[idx];
        const spd = seeds[idx + 1];
        const amp = seeds[idx + 2];

        if (theme.mode === 'snow') {
          arr[idx] += Math.sin(elapsed * 0.9 + ph) * dt * 0.45 * amp;
          arr[idx + 1] -= dt * (0.95 + spd * 0.55);
          arr[idx + 2] += Math.cos(elapsed * 0.75 + ph) * dt * 0.35 * amp;
          if (arr[idx + 1] < 0.2) arr[idx + 1] = 11.8;
        } else if (theme.mode === 'embers' || theme.mode === 'plankton') {
          arr[idx] += Math.sin(elapsed * 1.1 + ph) * dt * 0.28 * amp;
          arr[idx + 1] += dt * (theme.mode === 'embers' ? 0.68 : 0.32) * spd;
          arr[idx + 2] += Math.cos(elapsed * 0.95 + ph) * dt * 0.28 * amp;
          const capY = theme.mode === 'embers' ? 7.6 : 6.8;
          if (arr[idx + 1] > capY) arr[idx + 1] = 0.5;
        } else {
          // Gentle firefly / sunlit pollen drift
          arr[idx] += Math.sin(elapsed * 0.7 * spd + ph) * dt * 0.32 * amp;
          arr[idx + 1] += Math.cos(elapsed * 1.15 * spd + ph) * dt * 0.22 * amp;
          arr[idx + 2] += Math.cos(elapsed * 0.65 * spd - ph) * dt * 0.32 * amp;
          if (arr[idx + 1] < 0.6) arr[idx + 1] = 0.65;
          if (arr[idx + 1] > 6.6) arr[idx + 1] = 6.5;
        }
      }
      posAttr.needsUpdate = true;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
