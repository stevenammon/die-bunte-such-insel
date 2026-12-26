import * as THREE from 'three';

export type CreatureShaderMode =
  | 'wing_flap'
  | 'eagle_soar'
  | 'manta_wave'
  | 'fish_swim'
  | 'dolphin_flex'
  | 'quadruped_walk'
  | 'biped_walk'
  | 'crab_scuttle';

export interface CreatureShaderHandle {
  mode: CreatureShaderMode;
  uniforms: {
    uTime: { value: number };
    uWalkPhase: { value: number };
    uWalkActive: { value: number };
  };
  update: (elapsed: number, walkPhase?: number, walkActive?: number) => void;
}

export interface CreatureShaderOptions {
  mode: CreatureShaderMode;
  /** Frequency in rad/s (wingbeat / swim tailbeat / idle speed) */
  freq?: number;
  /** Deformation amplitude in local mesh units */
  amp?: number;
  /** Random or per-instance phase offset */
  phase?: number;
  /** Ratio of mesh height considered legs (for walk modes, default 0.42) */
  legHeightRatio?: number;
  /** Horizontal half-width of torso before wings bend (fraction of half-widthX, default 0.16) */
  torsoWidthRatio?: number;
}

const activeHandles = new Set<CreatureShaderHandle>();

/**
 * Advances every registered global-time creature shader (flying birds, dragons,
 * pterodactyls, manta rays, fish, dolphins) in a single O(N) uniform update.
 * Zero CPU vertex loops, zero extra draw calls!
 */
export function updateGlobalCreatureShaders(elapsed: number): void {
  for (const h of activeHandles) {
    h.uniforms.uTime.value = elapsed;
  }
}

export function clearGlobalCreatureShaders(): void {
  activeHandles.clear();
}

/**
 * Injects a biologically-inspired GPU vertex deformation (`onBeforeCompile`) into
 * all `MeshStandardMaterial`s on a loaded GLB/GLTF or procedural creature mesh.
 *
 * Automatically measures the mesh's local bounding box so wing-span, head-to-tail
 * length, and leg-height cutoff adapt accurately to any normalized GLB model.
 */
export function attachCreatureShader(
  root: THREE.Object3D,
  opts: CreatureShaderOptions,
  registerGlobal = true,
): CreatureShaderHandle {
  const uniforms = {
    uTime: { value: 0 },
    uWalkPhase: { value: 0 },
    uWalkActive: { value: 0 },
  };

  const freq =
    opts.freq ??
    (opts.mode === 'wing_flap'
      ? 6.2
      : opts.mode === 'eagle_soar'
        ? 4.6
        : opts.mode === 'manta_wave'
          ? 2.6
          : opts.mode === 'fish_swim'
            ? 8.5
            : opts.mode === 'dolphin_flex'
              ? 6.4
              : opts.mode === 'crab_scuttle'
                ? 13.0
                : 9.5);

  const amp =
    opts.amp ??
    (opts.mode === 'wing_flap'
      ? 0.46
      : opts.mode === 'eagle_soar'
        ? 0.34
        : opts.mode === 'manta_wave'
          ? 0.24
          : opts.mode === 'fish_swim'
            ? 0.22
            : opts.mode === 'dolphin_flex'
              ? 0.18
              : opts.mode === 'crab_scuttle'
                ? 0.12
                : 0.2);

  const phase = opts.phase ?? 0;
  const legHeightRatio = opts.legHeightRatio ?? 0.42;
  const torsoWidthRatio = opts.torsoWidthRatio ?? 0.16;

  root.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    const geom = mesh.geometry;
    if (!geom) return;
    if (!geom.boundingBox) geom.computeBoundingBox();
    const bb = geom.boundingBox;
    if (!bb) return;

    const minX = bb.min.x;
    const maxX = bb.max.x;
    const minY = bb.min.y;
    const maxY = bb.max.y;
    const minZ = bb.min.z;
    const maxZ = bb.max.z;
    const sizeX = Math.max(0.001, maxX - minX);
    const sizeY = Math.max(0.001, maxY - minY);
    const sizeZ = Math.max(0.001, maxZ - minZ);
    const midX = (minX + maxX) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;
    const halfX = sizeX * 0.5;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const clonedMats = mats.map((m) => {
      if (!m || !('onBeforeCompile' in m)) return m;
      const cloned = m.clone();
      const cacheKey = `creature_${opts.mode}_${minY.toFixed(2)}_${maxY.toFixed(2)}_${phase.toFixed(2)}`;
      cloned.customProgramCacheKey = () => cacheKey;
      cloned.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uniforms.uTime;
        shader.uniforms.uWalkPhase = uniforms.uWalkPhase;
        shader.uniforms.uWalkActive = uniforms.uWalkActive;

        shader.vertexShader =
          `uniform float uTime;\nuniform float uWalkPhase;\nuniform float uWalkActive;\n` +
          shader.vertexShader;

        let deformGlsl = '';

        if (opts.mode === 'wing_flap') {
          deformGlsl = `
            {
              float nx = abs(transformed.x - (${midX.toFixed(4)})) / (${halfX.toFixed(4)});
              float wingMask = clamp((nx - (${torsoWidthRatio.toFixed(4)})) / (1.0 - (${torsoWidthRatio.toFixed(4)})), 0.0, 1.0);
              float nz = (transformed.z - (${midZ.toFixed(4)})) / (${(sizeZ * 0.5).toFixed(4)});
              float ph = uTime * (${freq.toFixed(4)}) + (${phase.toFixed(4)}) - wingMask * 1.15 - (1.0 - nz) * 0.25;
              float flap = sin(ph);
              float bend = pow(wingMask, 1.28);
              transformed.y += flap * bend * (${(amp * sizeX).toFixed(4)});
              // Natural span foreshortening during wing stroke + subtle torso counter-lift
              transformed.x -= sign(transformed.x - (${midX.toFixed(4)})) * abs(flap) * bend * (${(0.075 * halfX).toFixed(4)});
              transformed.y -= cos(uTime * (${freq.toFixed(4)}) + (${phase.toFixed(4)})) * (1.0 - wingMask) * (${(0.045 * sizeY).toFixed(4)});
            }
          `;
        } else if (opts.mode === 'eagle_soar') {
          deformGlsl = `
            {
              float nx = abs(transformed.x - (${midX.toFixed(4)})) / (${halfX.toFixed(4)});
              float wingMask = clamp((nx - (${torsoWidthRatio.toFixed(4)})) / (1.0 - (${torsoWidthRatio.toFixed(4)})), 0.0, 1.0);
              // Majestic eagle cycle: 3 rhythmic power beats followed by a serene thermal glide
              float cycle = mod(uTime * 0.35 + (${phase.toFixed(4)}), 2.4);
              float beatEnv = smoothstep(0.0, 0.25, cycle) * (1.0 - smoothstep(1.15, 1.45, cycle));
              float glideTilt = 0.06 * (1.0 - beatEnv);
              float ph = uTime * (${freq.toFixed(4)}) + (${phase.toFixed(4)}) - wingMask * 1.1;
              float flap = sin(ph) * (0.18 + 0.82 * beatEnv) + glideTilt;
              float bend = pow(wingMask, 1.3);
              transformed.y += flap * bend * (${(amp * sizeX).toFixed(4)});
              transformed.x -= sign(transformed.x - (${midX.toFixed(4)})) * abs(flap) * bend * (${(0.065 * halfX).toFixed(4)});
            }
          `;
        } else if (opts.mode === 'manta_wave') {
          deformGlsl = `
            {
              float nx = abs(transformed.x - (${midX.toFixed(4)})) / (${halfX.toFixed(4)});
              float wingMask = clamp((nx - 0.12) / 0.88, 0.0, 1.0);
              float nz = (transformed.z - (${minZ.toFixed(4)})) / (${sizeZ.toFixed(4)}); // 0 tail .. 1 head
              // Graceful travelling ocean-wing wave from front (+Z) toward trailing edge (-Z)
              float wave = sin(uTime * (${freq.toFixed(4)}) + (${phase.toFixed(4)}) + nz * 3.1 - wingMask * 1.35);
              transformed.y += wave * pow(wingMask, 1.2) * (${(amp * sizeX).toFixed(4)});
              // Gentle whip-tail undulation behind the body
              float tailMask = clamp((0.28 - nz) / 0.28, 0.0, 1.0);
              transformed.y += sin(uTime * (${freq.toFixed(4)}) - 2.2) * tailMask * (${(0.16 * sizeY).toFixed(4)});
            }
          `;
        } else if (opts.mode === 'fish_swim') {
          deformGlsl = `
            {
              // Head is at +Z (maxZ), tail fin is at -Z (minZ)
              float tailT = clamp(((${maxZ.toFixed(4)}) - transformed.z) / (${sizeZ.toFixed(4)}), 0.0, 1.0);
              float wave = sin(uTime * (${freq.toFixed(4)}) + (${phase.toFixed(4)}) - tailT * 4.6);
              // Carangiform swimming: steady nose, sweeping tail fin
              transformed.x += wave * pow(tailT, 1.65) * (${(amp * sizeZ).toFixed(4)});
            }
          `;
        } else if (opts.mode === 'dolphin_flex') {
          deformGlsl = `
            {
              // Head at +Z, horizontal fluke at -Z -> vertical undulation
              float tailT = clamp(((${maxZ.toFixed(4)}) - transformed.z) / (${sizeZ.toFixed(4)}), 0.0, 1.0);
              float wave = sin(uTime * (${freq.toFixed(4)}) + (${phase.toFixed(4)}) - tailT * 3.6);
              transformed.y += wave * pow(tailT, 1.55) * (${(amp * sizeZ).toFixed(4)});
            }
          `;
        } else if (opts.mode === 'quadruped_walk') {
          deformGlsl = `
            {
              float ny = clamp((transformed.y - (${minY.toFixed(4)})) / (${sizeY.toFixed(4)}), 0.0, 1.0);
              float nz = (transformed.z - (${midZ.toFixed(4)})) / (${(sizeZ * 0.5).toFixed(4)});
              // Leg region smoothly tapers from full motion at hooves/paws (ny=0) to 0 at hip/shoulder
              float legMask = clamp(((${legHeightRatio.toFixed(4)}) - ny) / (${legHeightRatio.toFixed(4)}), 0.0, 1.0);
              // Diagonal trot gait: front-left + back-right move together; front-right + back-left opposite
              float sideSign = transformed.x >= (${midX.toFixed(4)}) ? 0.0 : 3.14159265;
              float endSign = transformed.z >= (${midZ.toFixed(4)}) ? 0.0 : 3.14159265;
              float legPh = uWalkPhase + sideSign + endSign;
              float stride = sin(legPh);
              float footLift = max(0.0, cos(legPh));
              transformed.z += stride * legMask * uWalkActive * (${(amp * sizeZ).toFixed(4)});
              transformed.y += footLift * legMask * uWalkActive * (${(amp * 0.42 * sizeY).toFixed(4)});
              // Natural gentle torso breath + head nod while walking or standing idle
              float headMask = smoothstep(0.2, 0.85, nz) * smoothstep(0.35, 0.78, ny);
              transformed.y += sin(uTime * 2.4 + (${phase.toFixed(4)})) * headMask * (${(0.028 * sizeY).toFixed(4)});
              transformed.y += sin(uWalkPhase * 2.0) * (1.0 - legMask) * uWalkActive * (${(0.025 * sizeY).toFixed(4)});
            }
          `;
        } else if (opts.mode === 'biped_walk') {
          deformGlsl = `
            {
              float ny = clamp((transformed.y - (${minY.toFixed(4)})) / (${sizeY.toFixed(4)}), 0.0, 1.0);
              float legMask = clamp(((${legHeightRatio.toFixed(4)}) - ny) / (${legHeightRatio.toFixed(4)}), 0.0, 1.0);
              float sideSign = transformed.x >= (${midX.toFixed(4)}) ? 0.0 : 3.14159265;
              float legPh = uWalkPhase + sideSign;
              float stride = sin(legPh);
              float footLift = max(0.0, cos(legPh));
              transformed.z += stride * legMask * uWalkActive * (${(amp * sizeZ * 1.15).toFixed(4)});
              transformed.y += footLift * legMask * uWalkActive * (${(amp * 0.48 * sizeY).toFixed(4)});
              // Playful beak/head bob synchronized with walking steps
              float headMask = smoothstep(0.58, 0.92, ny);
              transformed.z += sin(uWalkPhase * 2.0) * headMask * uWalkActive * (${(0.045 * sizeZ).toFixed(4)});
              transformed.y += sin(uTime * 2.6 + (${phase.toFixed(4)})) * headMask * (${(0.022 * sizeY).toFixed(4)});
            }
          `;
        } else if (opts.mode === 'crab_scuttle') {
          deformGlsl = `
            {
              float ny = clamp((transformed.y - (${minY.toFixed(4)})) / (${sizeY.toFixed(4)}), 0.0, 1.0);
              float nx = abs(transformed.x - (${midX.toFixed(4)})) / (${halfX.toFixed(4)});
              float legMask = clamp((0.55 - ny) / 0.55, 0.0, 1.0) * smoothstep(0.25, 0.7, nx);
              float ph = uWalkPhase * 1.5 + transformed.z * 9.0 + (transformed.x >= (${midX.toFixed(4)}) ? 0.0 : 3.14159);
              transformed.y += max(0.0, sin(ph)) * legMask * uWalkActive * (${(amp * sizeY).toFixed(4)});
              transformed.x += cos(ph) * legMask * uWalkActive * (${(amp * 0.45 * sizeX).toFixed(4)});
            }
          `;
        }

        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n${deformGlsl}`,
        );
      };
      cloned.needsUpdate = true;
      return cloned;
    });

    mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
  });

  const handle: CreatureShaderHandle = {
    mode: opts.mode,
    uniforms,
    update: (elapsed: number, walkPhase?: number, walkActive?: number) => {
      uniforms.uTime.value = elapsed;
      if (walkPhase !== undefined) uniforms.uWalkPhase.value = walkPhase;
      if (walkActive !== undefined) uniforms.uWalkActive.value = walkActive;
    },
  };

  if (registerGlobal) {
    activeHandles.add(handle);
  }
  return handle;
}
