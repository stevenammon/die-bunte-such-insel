import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  measureLocalBox,
  resolveSafePlacement,
} from '../src/game/antiClipping';
import { BackgroundMusicPlayer, WORLD_TRACKS } from '../src/game/music';
import { GameState } from '../src/game/state';
import { normalizeLoadedModel } from '../src/objects/assetLoader';
import { ALL_OBJECT_SPECS, LEVELS } from '../src/objects/catalog';
import { createObjectMesh, hasObjectBuilder } from '../src/objects';
import type { Difficulty } from '../src/types/game';
import { buildWorld } from '../src/worlds';

describe('Die bunte Such-Insel – Architektur & Integrität', () => {
  it('enthält exakt 6 Welten und 64 eindeutige Suchobjekte', () => {
    expect(LEVELS).toHaveLength(6);
    expect(ALL_OBJECT_SPECS).toHaveLength(64);

    const uniqueIds = new Set(ALL_OBJECT_SPECS.map((o) => o.id));
    expect(uniqueIds.size).toBe(64);

    for (const spec of ALL_OBJECT_SPECS) {
      expect(hasObjectBuilder(spec.id)).toBe(true);
      const mesh = createObjectMesh(spec.id);
      const box = measureLocalBox(mesh);
      const size = new THREE.Vector3();
      box.getSize(size);
      expect(size.x).toBeGreaterThan(0.05);
      expect(size.y).toBeGreaterThan(0.05);
      expect(size.z).toBeGreaterThan(0.05);
    }
  });

  it('platziert alle 64 Objekte in Normal & Knifflig deterministisch mit 0 Box3-Clipping', () => {
    const difficulties: Difficulty[] = ['normal', 'knifflig'];

    for (const level of LEVELS) {
      const world = buildWorld(level.id);
      expect(world.obstacles.length).toBeGreaterThan(3);

      for (const diff of difficulties) {
        const placedBoxes: THREE.Box3[] = [];
        for (const spec of level.items) {
          const visual = createObjectMesh(spec.id);
          const scaleMult = (spec.scale ?? 1) * (diff === 'knifflig' ? 0.84 : 1);
          visual.scale.multiplyScalar(scaleMult);
          if (spec.rotY !== undefined) visual.rotation.y = spec.rotY;

          const localBox = measureLocalBox(visual);
          const placed = resolveSafePlacement(
            spec,
            localBox,
            world,
            diff,
            placedBoxes,
          );

          // Must NOT intersect any world obstacle Box3
          for (const obs of world.obstacles) {
            expect(
              placed.worldBox.intersectsBox(obs.box),
              `Clipping erkannt: ${level.id}/${spec.id} (${diff}) schneidet Hindernis ${obs.id}`,
            ).toBe(false);
          }

          // Must NOT intersect any previously placed hidden object
          for (let i = 0; i < placedBoxes.length; i++) {
            expect(
              placed.worldBox.intersectsBox(placedBoxes[i]),
              `Überlappung zwischen Suchobjekten in ${level.id} (${diff}): ${spec.id}`,
            ).toBe(false);
          }

          placedBoxes.push(placed.worldBox);
        }
      }
    }
  });

  it('platziert den Papagei in der Piraten-Bucht frei sichtbar oben auf seinem Holzpfosten neben dem Leuchtturm', () => {
    const pirateLevel = LEVELS.find((l) => l.id === 'pirate')!;
    const parrotSpec = pirateLevel.items.find((i) => i.id === 'parrot')!;
    const world = buildWorld('pirate');

    const postObs = world.obstacles.find((o) => o.id === 'parrot-wooden-post')!;
    const lighthouseObs = world.obstacles.find((o) => o.id === 'lighthouse')!;
    expect(postObs).toBeDefined();
    expect(lighthouseObs).toBeDefined();

    const visual = createObjectMesh('parrot');
    const localBox = measureLocalBox(visual);
    const placed = resolveSafePlacement(parrotSpec, localBox, world, 'normal', []);

    // Sits cleanly on top of the post without intersecting it or the lighthouse
    expect(placed.worldBox.min.y).toBeGreaterThan(postObs.box.max.y);
    expect(placed.worldBox.min.y - postObs.box.max.y).toBeLessThan(0.05);
    expect(placed.worldBox.intersectsBox(postObs.box)).toBe(false);
    expect(placed.worldBox.intersectsBox(lighthouseObs.box)).toBe(false);
  });

  it('verwaltet Spielzustand, Schwierigkeit & Level-Abschluss unabhängig von WebGL', () => {
    const state = new GameState(LEVELS);
    expect(state.getSnapshot().gameStarted).toBe(false);
    state.startGame();
    expect(state.getSnapshot().gameStarted).toBe(true);

    expect(state.setDifficulty('knifflig')).toBe(true);
    expect(state.getSnapshot().difficulty).toBe('knifflig');

    const island = state.getCurrentLevel();
    let won = false;
    for (const item of island.items) {
      const res = state.markFound(item.id);
      expect(res.newlyFound).toBe(true);
      won = res.wonLevel;
    }
    expect(won).toBe(true);
    expect(state.getSnapshot().winOpen).toBe(true);
    expect(state.getSnapshot().completedLevels.has(0)).toBe(true);

    expect(state.toggleMute()).toBe(true);
    expect(state.toggleMute()).toBe(false);
  });

  it('normalisiert geladene GLTF-Modelle sauber auf Zielgröße und Boden-Nullpunkt', () => {
    const mockRaw = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 2));
    mesh.position.set(10, 5, -3);
    mockRaw.add(mesh);

    const normalized = normalizeLoadedModel(mockRaw, 1.0);
    const box = measureLocalBox(normalized);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    expect(Math.max(size.x, size.y, size.z)).toBeCloseTo(1.0, 3);
    expect(box.min.y).toBeCloseTo(0, 3);
    expect(center.x).toBeCloseTo(0, 3);
    expect(center.z).toBeCloseTo(0, 3);
  });

  it('stellt für alle 6 Welten eigene loopende Hintergrundmusik-Tracks ohne Fehler bereit', () => {
    const player = new BackgroundMusicPlayer();
    for (const level of LEVELS) {
      const track = WORLD_TRACKS[level.id];
      expect(track).toBeDefined();
      expect(track.bpm).toBeGreaterThan(60);
      expect(track.totalSteps).toBeGreaterThanOrEqual(24);
      expect(track.events.length).toBeGreaterThan(20);
      for (const ev of track.events) {
        expect(ev.step).toBeGreaterThanOrEqual(0);
        expect(ev.step).toBeLessThan(track.totalSteps);
        expect(ev.vel).toBeGreaterThan(0);
      }
      // Must work safely even without AudioContext in headless environments
      expect(() => player.playWorld(level.id)).not.toThrow();
    }
    expect(() => player.setMuted(true)).not.toThrow();
    expect(() => player.duckTemporarily(500)).not.toThrow();
    expect(() => player.stop()).not.toThrow();
  });
});
