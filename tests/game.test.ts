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
import {
  createInteractiveHideout,
  getHideoutCountForDifficulty,
} from '../src/worlds/shared/hideouts';

describe('Die bunte Such-Insel – Architektur & Integrität', () => {
  it('enthält exakt 9 Welten und 94 eindeutige Suchobjekte', () => {
    expect(LEVELS).toHaveLength(9);
    expect(ALL_OBJECT_SPECS).toHaveLength(94);

    const uniqueIds = new Set(ALL_OBJECT_SPECS.map((o) => o.id));
    expect(uniqueIds.size).toBe(94);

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

  it('platziert alle 94 Objekte in Normal, Knifflig & Profi mit 0 Box3-Clipping, echtem Versteck-Grad und garantierter 360°-Sichtbarkeit', () => {
    const difficulties: Difficulty[] = ['normal', 'knifflig', 'profi'];

    for (const level of LEVELS) {
      const world = buildWorld(level.id);
      expect(world.obstacles.length).toBeGreaterThan(10);

      for (const diff of difficulties) {
        const placedBoxes: THREE.Box3[] = [];
        let groundedCount = 0;
        let coverHuggingCount = 0;
        let occludedFromStartCount = 0;
        const diffScale = diff === 'profi' ? 0.64 : diff === 'knifflig' ? 0.72 : 0.86;
        const minOrbit = diff === 'profi' ? 2 : 3;

        for (const spec of level.items) {
          const visual = createObjectMesh(spec.id);
          const scaleMult = (spec.scale ?? 1) * diffScale;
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
          ).toBeGreaterThanOrEqual(minOrbit);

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
      'bonus_found',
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
    expect(() => sm.speakBonusFound()).not.toThrow();
    expect(() => sm.speakWorldWelcome('dino', 'Dino-Dschungel')).not.toThrow();
    expect(() => sm.cancelSpeech()).not.toThrow();
  });

  it('bietet interaktive Verstecke, Wimmel-Decoys, Nischen, Schatz-Album, Bonus-Eier & Mixer in allen 9 Welten', () => {
    expect(getHideoutCountForDifficulty('normal')).toBe(2);
    expect(getHideoutCountForDifficulty('knifflig')).toBe(3);
    expect(getHideoutCountForDifficulty('profi')).toBe(4);

    for (const level of LEVELS) {
      const world = buildWorld(level.id);
      const decoys = world.group.getObjectByName('world-decoys');
      expect(decoys, `Wimmel-Decoys fehlen in ${level.id}`).toBeDefined();
      expect(decoys!.children.length).toBeGreaterThanOrEqual(14);
      expect(world.nookAnchors?.length ?? 0).toBeGreaterThanOrEqual(2);

      const hideout = createInteractiveHideout(
        level.id,
        level.items[0].id,
        new THREE.Vector3(0, 0.5, 0),
        0,
        new THREE.Vector3(0.7, 0.7, 0.7),
      );
      expect(hideout.movingParts.length).toBeGreaterThan(0);
      expect(hideout.hitSphere.layers.test(new THREE.Layers())).toBe(false);
    }

    // Profi 3-card quest queue enforcement, Album collection, Bonus Egg & Audio Mixer
    const state = new GameState(LEVELS);
    state.setDifficulty('profi');
    const snap1 = state.getSnapshot();
    expect(snap1.activeQuestIds).toHaveLength(3);

    const level = state.getCurrentLevel();
    const inactiveItem = level.items.find(
      (i) => !snap1.activeQuestIds.includes(i.id),
    )!;
    const blocked = state.markFound(inactiveItem.id);
    expect(blocked.newlyFound).toBe(false);
    expect(blocked.notActiveQuest).toBe(true);

    while (state.getSnapshot().activeQuestIds.length > 0) {
      const nextId = state.getSnapshot().activeQuestIds[0];
      const res = state.markFound(nextId);
      expect(res.newlyFound).toBe(true);
    }
    expect(state.getSnapshot().winOpen).toBe(true);
    expect(state.getSnapshot().completedProfiIds.has(level.id)).toBe(true);
    expect(state.getSnapshot().discoveredItemIds.size).toBeGreaterThanOrEqual(
      level.items.length,
    );

    expect(state.markBonusFound('dino')).toBe(true);
    expect(state.getSnapshot().discoveredBonusWorlds.has('dino')).toBe(true);

    const updatedAudio = state.updateAudioSettings({ musicVol: 0.4, profiSoundHints: false });
    expect(updatedAudio.musicVol).toBe(0.4);
    expect(updatedAudio.profiSoundHints).toBe(false);
  });

  it('wires real CC0 HDRIs, real CC0 glTF models, and valid organic loft geometry', async () => {
    const hdriManifest = (await import('../public/hdri/manifest.json')).default as Record<
      string,
      string
    >;
    const modelManifest = (await import('../public/models/manifest.json')).default as Record<
      string,
      { url: string }
    >;
    const texManifest = (await import('../public/textures/manifest.json')).default as Record<
      string,
      { map: string; normalMap: string; roughnessMap: string }
    >;
    const propManifest = (await import('../public/models/props/manifest.json')).default as Record<
      string,
      string
    >;
    const { createOrganicLoftGeometry } = await import('../src/objects/builders/parts');

    expect(Object.keys(hdriManifest).length).toBeGreaterThanOrEqual(6);
    for (const url of Object.values(hdriManifest)) {
      expect(url.endsWith('.hdr')).toBe(true);
    }

    expect(Object.keys(texManifest).length).toBeGreaterThanOrEqual(8);
    for (const entry of Object.values(texManifest)) {
      expect(entry.map.endsWith('.jpg')).toBe(true);
      expect(entry.normalMap.endsWith('.jpg')).toBe(true);
      expect(entry.roughnessMap.endsWith('.jpg')).toBe(true);
    }

    expect(Object.keys(propManifest).length).toBeGreaterThanOrEqual(4);
    for (const url of Object.values(propManifest)) {
      expect(url.endsWith('.gltf') || url.endsWith('.glb')).toBe(true);
    }

    const allItemIds = new Set(LEVELS.flatMap((l) => l.items.map((i) => i.id)));
    expect(Object.keys(modelManifest).length).toBeGreaterThanOrEqual(90);
    for (const [id, entry] of Object.entries(modelManifest)) {
      expect(allItemIds.has(id)).toBe(true);
      expect(entry.url.endsWith('.gltf') || entry.url.endsWith('.glb')).toBe(true);
    }

    const loft = createOrganicLoftGeometry([
      { pos: [0, 0.1, -0.5], rx: 0.05, ry: 0.05 },
      { pos: [0, 0.3, 0.0], rx: 0.2, ry: 0.22 },
      { pos: [0, 0.5, 0.4], rx: 0.1, ry: 0.1 },
    ]);
    const pos = loft.attributes.position as THREE.BufferAttribute;
    expect(pos.count).toBeGreaterThan(100);
    for (let i = 0; i < pos.count; i++) {
      expect(Number.isFinite(pos.getX(i))).toBe(true);
      expect(Number.isFinite(pos.getY(i))).toBe(true);
      expect(Number.isFinite(pos.getZ(i))).toBe(true);
    }
  });

  it('bietet Quatsch-Modus (0 Clipping), Blitz-Suche, Foto-Safari, 3x-Ausgraben & Kettenrätsel in allen 9 Welten', async () => {
    const {
      CHAIN_PUZZLE_SPECS,
      getEffectiveWorldConfig,
      QUATSCH_SETS,
      RUNAWAY_IDS_BY_WORLD,
    } = await import('../src/game/gameModes');
    const { createChainPuzzle, createDigMound, createLeapingDolphinMesh } = await import(
      '../src/game/puzzles'
    );

    const validIds = new Set(ALL_OBJECT_SPECS.map((s) => s.id));
    for (const level of LEVELS) {
      // 1. Quatsch-Modus: 5 valid out-of-place items with 0 Box3 clipping!
      const quatschEntries = QUATSCH_SETS[level.id];
      expect(quatschEntries.length).toBe(5);
      for (const q of quatschEntries) {
        expect(validIds.has(q.itemId), `Ungültige Quatsch-ID ${q.itemId} in ${level.id}`).toBe(
          true,
        );
      }

      const quatschLvl = getEffectiveWorldConfig(level, 'quatsch');
      const world = buildWorld(level.id);
      const placedBoxes: THREE.Box3[] = [];
      for (const spec of quatschLvl.items) {
        const mesh = createObjectMesh(spec.id);
        const box = measureLocalBox(mesh);
        const res = resolveSafePlacement(
          spec,
          box,
          world,
          'normal',
          placedBoxes,
          level.cameraPos,
          0,
        );
        for (const obs of world.obstacles) {
          expect(res.worldBox.intersectsBox(obs.box)).toBe(false);
        }
        placedBoxes.push(res.worldBox);
      }

      // 2. Chain Puzzle trigger landmark exists in world.obstacles
      const chainSpec = CHAIN_PUZZLE_SPECS[level.id];
      const triggerObs = world.obstacles.find((o) => o.id === chainSpec.triggerObstacleId);
      expect(
        triggerObs,
        `ChainPuzzle-Trigger ${chainSpec.triggerObstacleId} fehlt in ${level.id}`,
      ).toBeDefined();
      const puzzle = createChainPuzzle(
        level.id,
        triggerObs!.box,
        level.items[0].id,
        new THREE.Vector3(1, 0.5, 1),
      );
      expect(puzzle.triggered).toBe(false);

      // 3. Dig Mound & Runaway list valid
      const mound = createDigMound(
        level.id,
        level.items[0].id,
        new THREE.Vector3(0, 0.5, 0),
        new THREE.Vector3(0.6, 0.6, 0.6),
      );
      expect(mound.tapsRemaining).toBe(3);
      expect(RUNAWAY_IDS_BY_WORLD[level.id].length).toBeGreaterThanOrEqual(2);
    }

    // 4. Leaping dolphin mesh valid
    expect(createLeapingDolphinMesh().children.length).toBeGreaterThanOrEqual(4);

    // 5. GameState: Quatsch, Blitz timer + combos, Foto-Safari Polaroid storage
    const st = new GameState(LEVELS);
    expect(st.setGameMode('quatsch')).toBe(true);
    expect(st.getCurrentLevel().items.length).toBe(5);
    expect(st.setGameMode('blitz')).toBe(true);
    st.startGame();
    const r1 = st.markFound(st.getCurrentLevel().items[0].id);
    const r2 = st.markFound(st.getCurrentLevel().items[1].id);
    expect(r1.combo).toBe(1);
    expect(r2.combo).toBe(2);
    expect(st.getSnapshot().blitzScore).toBe(300); // 100 + 200
    st.tickBlitzSecond();
    expect(st.getSnapshot().blitzTimeLeft).toBeGreaterThan(0);

    expect(st.setGameMode('safari')).toBe(true);
    st.recordSafariPhoto('car', 'data:image/jpeg;base64,abc');
    expect(st.getSnapshot().safariPhotos['car']).toBe('data:image/jpeg;base64,abc');
  });
});
