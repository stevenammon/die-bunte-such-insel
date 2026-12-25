import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import voiceManifest from '../public/voice/manifest.json';
import {
  measureLocalBox,
  resolveSafePlacement,
} from '../src/game/antiClipping';
import { selectBestGermanVoice, SoundManager } from '../src/game/audio';
import { BackgroundMusicPlayer, WORLD_SOUNDSCAPES } from '../src/game/music';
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

  it('platziert alle 64 Objekte in Normal & Knifflig mit 0 Box3-Clipping, echtem Versteck-Grad und garantierter 360°-Sichtbarkeit', () => {
    const difficulties: Difficulty[] = ['normal', 'knifflig'];

    for (const level of LEVELS) {
      const world = buildWorld(level.id);
      expect(world.obstacles.length).toBeGreaterThan(10);

      for (const diff of difficulties) {
        const placedBoxes: THREE.Box3[] = [];
        let groundedCount = 0;
        let coverHuggingCount = 0;
        let occludedFromStartCount = 0;

        for (const spec of level.items) {
          const visual = createObjectMesh(spec.id);
          const scaleMult = (spec.scale ?? 1) * (diff === 'knifflig' ? 0.74 : 0.86);
          visual.scale.multiplyScalar(scaleMult);
          if (spec.rotY !== undefined) visual.rotation.y = spec.rotY;

          const localBox = measureLocalBox(visual);
          const placed = resolveSafePlacement(
            spec,
            localBox,
            world,
            diff,
            placedBoxes,
            level.cameraPos,
          );

          // Invariant 1: ZERO Box3 overlap with any world obstacle
          for (const obs of world.obstacles) {
            expect(
              placed.worldBox.intersectsBox(obs.box),
              `Clipping erkannt: ${level.id}/${spec.id} (${diff}) schneidet Hindernis ${obs.id}`,
            ).toBe(false);
          }

          // Invariant 1b: ZERO overlap between hidden objects
          for (let i = 0; i < placedBoxes.length; i++) {
            expect(
              placed.worldBox.intersectsBox(placedBoxes[i]),
              `Überlappung zwischen Suchobjekten in ${level.id} (${diff}): ${spec.id}`,
            ).toBe(false);
          }

          // Invariant 2: Guaranteed discoverable from multiple 360-degree orbit angles (never buried/invisible!)
          expect(
            placed.visibleOrbitAngles,
            `Objekt ${level.id}/${spec.id} (${diff}) wäre zu stark vergraben (nur ${placed.visibleOrbitAngles}/12 Sichtwinkel)`,
          ).toBeGreaterThanOrEqual(3);

          if (!spec.preserveY && !spec.anchorId) {
            groundedCount += 1;
            if (placed.nearestCoverDist <= 0.75) {
              coverHuggingCount += 1;
            }
          }
          if (placed.occludedFromStart) {
            occludedFromStartCount += 1;
          }

          placedBoxes.push(placed.worldBox);
        }

        // Invariant 3: Objects are genuinely tucked beside cover (never stranded in empty open terrain)
        expect(
          coverHuggingCount / Math.max(1, groundedCount),
          `Zu viele offene Objekte in ${level.id} (${diff}): ${coverHuggingCount}/${groundedCount} an Deckung`,
        ).toBeGreaterThanOrEqual(0.8);

        // At least 3 objects per world must require rotating the 3D world from the starting camera!
        expect(
          occludedFromStartCount,
          `Zu wenige start-verdeckte Objekte in ${level.id} (${diff}): ${occludedFromStartCount}`,
        ).toBeGreaterThanOrEqual(3);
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

  it('stellt für alle 6 Welten eigene generative Atmosphären-Soundscapes ohne Fehler bereit', () => {
    const player = new BackgroundMusicPlayer();
    for (const level of LEVELS) {
      const soundscape = WORLD_SOUNDSCAPES[level.id];
      expect(soundscape).toBeDefined();
      expect(soundscape.chords.length).toBeGreaterThanOrEqual(5);
      expect(soundscape.melodyScale.length).toBeGreaterThanOrEqual(7);
      expect(soundscape.phrasePauseSec[0]).toBeGreaterThanOrEqual(3.5);
      expect(soundscape.chordIntervalSec[0]).toBeGreaterThanOrEqual(8.0);
      expect(soundscape.reverbWet).toBeGreaterThan(0.5);
      // Must work safely even without AudioContext in headless environments
      expect(() => player.playWorld(level.id)).not.toThrow();
    }
    expect(() => player.setMuted(true)).not.toThrow();
    expect(() => player.duckTemporarily(500)).not.toThrow();
    expect(() => player.stop()).not.toThrow();
  });

  it('mischt Verstecke per roundSeed dynamisch neu mit 0 Clipping und schaltet Tageszeiten sauber durch', () => {
    const pirate = LEVELS.find((l) => l.id === 'pirate')!;
    const world = buildWorld('pirate');

    const placeRound = (seed: number) => {
      const boxes: THREE.Box3[] = [];
      return pirate.items.map((spec) => {
        const mesh = createObjectMesh(spec.id);
        mesh.scale.multiplyScalar((spec.scale ?? 1) * 0.86);
        const localBox = measureLocalBox(mesh);
        const placed = resolveSafePlacement(
          spec,
          localBox,
          world,
          'normal',
          boxes,
          pirate.cameraPos,
          seed,
        );
        for (const obs of world.obstacles) {
          expect(placed.worldBox.intersectsBox(obs.box)).toBe(false);
        }
        expect(placed.visibleOrbitAngles).toBeGreaterThanOrEqual(3);
        boxes.push(placed.worldBox);
        return placed.position;
      });
    };

    const r0 = placeRound(0);
    const r1 = placeRound(1);
    const movedCount = r0.filter((p, idx) => p.distanceTo(r1[idx]) > 0.5).length;
    expect(movedCount).toBeGreaterThanOrEqual(5);

    const state = new GameState(LEVELS);
    expect(state.getSnapshot().timeOfDay).toBe('day');
    expect(state.cycleTimeOfDay()).toBe('sunset');
    expect(state.cycleTimeOfDay()).toBe('night');
    expect(state.cycleTimeOfDay()).toBe('day');

    const seedBefore = state.getSnapshot().roundSeed;
    state.resetCurrentLevel(true);
    expect(state.getSnapshot().roundSeed).toBe(seedBefore + 1);
  });

  it('stellt vollständige deutsche Neural-Sprachclips und smartes Fallback-Stimmenranking bereit', () => {
    const manifest = voiceManifest as Record<string, string>;

    const requiredKeys = [
      'praise_0',
      'praise_1',
      'praise_2',
      'praise_3',
      'praise_4',
      'seek_0',
      'seek_1',
      'here_0',
      'reshuffle',
      ...LEVELS.flatMap((l) => [`world_${l.id}`, `win_${l.id}`]),
      ...ALL_OBJECT_SPECS.map((item) => `item_${item.id}`),
    ];

    for (const key of requiredKeys) {
      const rel = manifest[key];
      expect(rel, `Fehlender Voice-Clip im Manifest: ${key}`).toBeDefined();
      expect(rel).toBe(`./voice/${key}.mp3`);
    }

    // Verify smart Web Speech API fallback prefers Natural/Neural over robotic localService
    const mockVoices = [
      { name: 'Microsoft Hedda - German (Germany)', lang: 'de-DE', localService: true },
      { name: 'eSpeak German', lang: 'de-DE', localService: true },
      { name: 'Microsoft Katja Online (Natural) - German', lang: 'de-DE', localService: false },
      { name: 'Google Deutsch', lang: 'de-DE', localService: false },
    ] as unknown as SpeechSynthesisVoice[];

    const chosen = selectBestGermanVoice(mockVoices);
    expect(chosen?.name).toContain('Natural');

    // Headless safety
    const sm = new SoundManager();
    expect(() => sm.speakFoundItem('car', 'Rotes Auto')).not.toThrow();
    expect(() => sm.speakWorldWelcome('island', 'Sonnige Spiel-Insel')).not.toThrow();
    expect(() => sm.cancelSpeech()).not.toThrow();
  });
});
