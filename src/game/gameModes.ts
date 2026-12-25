import { ALL_OBJECT_SPECS } from '../objects/catalog';
import type {
  GameMode,
  HiddenObjectSpec,
  WorldConfig,
  WorldId,
} from '../types/game';

export interface GameModeMeta {
  id: GameMode;
  emoji: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const GAME_MODES: readonly GameModeMeta[] = [
  {
    id: 'classic',
    emoji: '🔍',
    label: 'Klassisch',
    shortLabel: 'Klassisch',
    description: 'Finde alle Schätze mit Rätseln, Ausgraben & Ausreißern!',
  },
  {
    id: 'quatsch',
    emoji: '🤪',
    label: 'Quatsch-Modus',
    shortLabel: 'Quatsch',
    description: '5 verrückte Dinge, die hier gar nicht hingehören!',
  },
  {
    id: 'blitz',
    emoji: '⏱️',
    label: 'Blitz-Suche',
    shortLabel: 'Blitz 60s',
    description: '60-Sekunden-Wettrennen mit Kombo-Punkten & Zeit-Bonus!',
  },
  {
    id: 'safari',
    emoji: '📸',
    label: 'Foto-Safari',
    shortLabel: 'Foto-Safari',
    description: 'Knipse echte 3D-Schnappschüsse für dein Schatz-Album!',
  },
];

export const BLITZ_DURATION_SECONDS = 60;
export const BLITZ_BONUS_SECONDS = 4;

interface QuatschEntry {
  itemId: string;
  pos: [number, number, number];
  quip: string;
}

/**
 * Hilarious out-of-place hidden objects for every single world ("Was gehört hier nicht hin?").
 * Every itemId references an existing high-detail 3D model from ALL_OBJECT_SPECS!
 */
export const QUATSCH_SETS: Record<WorldId, readonly QuatschEntry[]> = {
  island: [
    { itemId: 'penguin', pos: [-3.9, 0.5, 2.5], quip: 'Hihi! Ein Pinguin auf der warmen Sonnen-Insel?! 🐧☀️' },
    { itemId: 'astronaut', pos: [4.2, 0.5, -2.4], quip: 'Ein Astronaut im Urlaub am Strand?! 🧑‍🚀🏖️' },
    { itemId: 'sled', pos: [-1.8, 0.5, 4.3], quip: 'Schlittenfahren im warmen Sand?! Wie lustig! 🛷' },
    { itemId: 'sword', pos: [3.6, 0.5, 2.2], quip: 'Ein Ritter-Schwert beim Picknick?! ⚔️' },
    { itemId: 'trex', pos: [-4.6, 0.5, -2.6], quip: 'Huch! Ein T-Rex auf der Spiel-Insel?! 🦖' },
  ],
  pirate: [
    { itemId: 'tractor', pos: [-3.5, 0.5, 2.6], quip: 'Ein grüner Traktor bei den Piraten?! 🚜🏴‍☠️' },
    { itemId: 'icecream', pos: [3.9, 0.5, 2.8], quip: 'Ein rosa Eis auf der Piraten-Insel! Lecker! 🍦' },
    { itemId: 'unicorn', pos: [-4.2, 0.5, -1.8], quip: 'Hihi! Ein Zauber-Einhorn auf Schatzsuche! 🦄' },
    { itemId: 'polarbear', pos: [4.3, 0.5, -2.2], quip: 'Ein Eisbär in der warmen Karibik?! 🐻‍❄️🌴' },
    { itemId: 'alien', pos: [0.8, 0.5, 4.1], quip: 'Ein kleiner Alien will Pirat werden! 👾' },
  ],
  forest: [
    { itemId: 'rocket', pos: [3.8, 0.5, -1.6], quip: 'Eine Weltraum-Rakete zwischen den Pilzen?! 🚀🍄' },
    { itemId: 'car', pos: [-3.6, 0.5, 2.4], quip: 'Tuuut! Ein rotes Auto parkt im Zauberwald! 🚗' },
    { itemId: 'anchor', pos: [2.2, 0.5, 3.6], quip: 'Ein schwerer Schiffs-Anker mitten im Wald?! ⚓' },
    { itemId: 'cow', pos: [-4.2, 0.5, -2.1], quip: 'Muuuh! Eine Kuh besucht die Waldfeen! 🐄' },
    { itemId: 'divinghelmet', pos: [0.6, 0.5, -3.2], quip: 'Ein Taucherhelm im Zauberwald?! 🤿' },
  ],
  space: [
    { itemId: 'duck', pos: [2.6, 0.5, 2.4], quip: 'Quak im Weltall?! Eine gelbe Bade-Ente! 🦆🚀' },
    { itemId: 'pig', pos: [-3.6, 0.5, 2.8], quip: 'Oink! Ein Schweinchen spaziert auf dem Mond! 🐷🌙' },
    { itemId: 'pumpkin', pos: [4.1, 0.5, -1.8], quip: 'Ein Kürbis auf der Raumstation?! 🎃' },
    { itemId: 'chest', pos: [-2.8, 0.5, -2.4], quip: 'Eine Piraten-Schatztruhe im Weltraum?! 💰' },
    { itemId: 'seahorse', pos: [0.2, 0.5, 4.2], quip: 'Ein Seepferdchen schwebt in der Schwerelosigkeit! 🐴✨' },
  ],
  alps: [
    { itemId: 'parrot', pos: [3.2, 0.5, 2.3], quip: 'Brrr! Ein Tropen-Papagei im tiefen Schnee?! 🦜❄️' },
    { itemId: 'crab', pos: [-3.1, 0.5, 2.9], quip: 'Eine Strand-Krabbe baut einen Schneemann?! 🦀⛄' },
    { itemId: 'sunflower', pos: [3.8, 0.5, -1.8], quip: 'Eine Sonnenblume mitten in den Schnee-Alpen?! 🌻' },
    { itemId: 'submarine', pos: [-4.1, 0.5, -1.6], quip: 'Ein U-Boot auf dem Skihang?! 🚤❄️' },
    { itemId: 'truck', pos: [0.6, 0.5, 4.2], quip: 'Ein oranger LKW im Tiefschnee! 🚚' },
  ],
  castle: [
    { itemId: 'rocket', pos: [3.4, 0.5, 2.5], quip: 'Eine Rakete im Burghof?! Ritter-Astronauten! 🚀🏰' },
    { itemId: 'tractor', pos: [-3.4, 0.5, 2.8], quip: 'Ein moderner Traktor parkt vor dem Ritterschloss! 🚜' },
    { itemId: 'robot', pos: [2.8, 0.5, -2.1], quip: 'Piep-Piep! Ein Blech-Roboter als Ritter?! 🤖' },
    { itemId: 'octopus', pos: [-2.4, 0.5, -1.8], quip: 'Ein Oktopus klettert aus dem Burggraben?! 🐙' },
    { itemId: 'ufo', pos: [0.8, 2.2, 3.6], quip: 'Ein UFO kreist über der Ritterburg! 🛸' },
  ],
  dino: [
    { itemId: 'snowman', pos: [-3.4, 0.5, 2.4], quip: 'Ein Schneemann neben dem heißen Vulkan?! ⛄🌋' },
    { itemId: 'polarbear', pos: [3.6, 0.5, -1.6], quip: 'Ein Eisbär im tropischen Dino-Dschungel?! 🐻‍❄️' },
    { itemId: 'teddy', pos: [-2.2, 0.5, 4.1], quip: 'Ein kuscheliger Teddybär bei den Dinos! 🧸' },
    { itemId: 'lute', pos: [3.2, 0.5, 3.1], quip: 'Eine Ritter-Laute für ein Dino-Konzert! 🎸' },
    { itemId: 'alien', pos: [-4.2, 0.5, -2.1], quip: 'Ein Alien besucht den T-Rex! 👾🦖' },
  ],
  reef: [
    { itemId: 'truck', pos: [-3.4, 0.5, 2.6], quip: 'Ein oranger LKW fährt auf dem Meeresgrund?! 🚚🌊' },
    { itemId: 'chicken', pos: [3.4, 0.5, 2.2], quip: 'Gack-blubb! Ein Bauernhof-Huhn unter Wasser?! 🐔' },
    { itemId: 'sled', pos: [-2.8, 0.5, -2.4], quip: 'Ein Schneeschlitten im Korallenriff?! 🛷' },
    { itemId: 'horse', pos: [3.6, 0.5, -1.9], quip: 'Ein echtes Ritterpferd statt Seepferdchen?! 🐴' },
    { itemId: 'ball', pos: [0.4, 0.5, 4.1], quip: 'Ein Fußball für die Fische! Tor! ⚽🐠' },
  ],
  farm: [
    { itemId: 'ufo', pos: [2.8, 2.3, 2.4], quip: 'Ein UFO landet heimlich im Bauernhof! 🛸🐄' },
    { itemId: 'polarbear', pos: [-3.6, 0.5, 2.2], quip: 'Ein Eisbär schnüffelt an den Kürbissen?! 🐻‍❄️🎃' },
    { itemId: 'clownfish', pos: [3.4, 0.5, -1.8], quip: 'Ein Clownfisch mitten auf der Wiese?! 🐠' },
    { itemId: 'knight', pos: [-2.8, 0.5, -2.4], quip: 'Ein Ritter-Schild neben der Scheune?! 🛡️' },
    { itemId: 'piratehat', pos: [0.6, 0.5, 3.8], quip: 'Arrr! Ein Piratenhut auf dem Bauernhof! 🏴‍☠️' },
  ],
};

const SPEC_BY_ID = new Map<string, HiddenObjectSpec>(
  ALL_OBJECT_SPECS.map((s) => [s.id, s]),
);

/**
 * Returns the active WorldConfig for the requested GameMode.
 * In 'quatsch' mode, replaces the regular list with the 5 hilarious out-of-place objects!
 */
export function getEffectiveWorldConfig(
  world: WorldConfig,
  mode: GameMode,
): WorldConfig {
  if (mode !== 'quatsch') return world;

  const entries = QUATSCH_SETS[world.id];
  const items: HiddenObjectSpec[] = entries.map((entry, idx) => {
    const base = SPEC_BY_ID.get(entry.itemId);
    return {
      id: entry.itemId,
      name: base?.name ?? entry.itemId,
      emoji: base?.emoji ?? '🤪',
      worldId: world.id,
      pos: entry.pos,
      rotY: ((idx % 4) - 1.5) * 0.45,
      scale: base?.scale ?? 1,
      preserveY: base?.preserveY,
      floatAmp: base?.floatAmp,
      isQuatsch: true,
      quatschQuip: entry.quip,
    };
  });

  return {
    ...world,
    items,
  };
}

export interface ChainPuzzleSpec {
  triggerObstacleId: string;
  triggerLabel: string;
  actionToast: string;
  hintText: string;
  projectileColor: number;
}

/**
 * Signature cause-and-effect mini-puzzle for every single world!
 * Tapping the glowing hero landmark launches a playful 3D effect and pops out a secret treasure.
 */
export const CHAIN_PUZZLE_SPECS: Record<WorldId, ChainPuzzleSpec> = {
  island: {
    triggerObstacleId: 'windmill',
    triggerLabel: 'die Windmühle',
    actionToast: '🌬️ Wusch! Die Windmühle pustet einen Schatz hervor!',
    hintText: '💡 Tipp: Tippe die Windmühle an! 🌬️',
    projectileColor: 0xfde047,
  },
  pirate: {
    triggerObstacleId: 'cannon',
    triggerLabel: 'die Piraten-Kanone',
    actionToast: '💥 KABUMM! Die Kanone sprengt das Geheimversteck auf!',
    hintText: '💡 Tipp: Feuere die Piraten-Kanone ab! 💥',
    projectileColor: 0xff7b29,
  },
  forest: {
    triggerObstacleId: 'crystal-cluster',
    triggerLabel: 'die Zauber-Kristalle',
    actionToast: '✨ Bing! Die Kristalle zaubern einen Schatz herbei!',
    hintText: '💡 Tipp: Tippe die leuchtenden Kristalle an! 💎',
    projectileColor: 0x38bdf8,
  },
  space: {
    triggerObstacleId: 'radar-tower',
    triggerLabel: 'die Radar-Schüssel',
    actionToast: '📡 Piep-Beam! Die Radar-Schüssel beamt einen Schatz her!',
    hintText: '💡 Tipp: Tippe die große Radar-Schüssel an! 📡',
    projectileColor: 0x60a5fa,
  },
  alps: {
    triggerObstacleId: 'alpine-chalet',
    triggerLabel: 'die Berghütte',
    actionToast: '🔔 Klingeling! Aus der Berghütte kullert ein Schatz!',
    hintText: '💡 Tipp: Klopfe an die gemütliche Berghütte! 🏠',
    projectileColor: 0x93c5fd,
  },
  castle: {
    triggerObstacleId: 'courtyard-well',
    triggerLabel: 'den Burgbrunnen',
    actionToast: '⛲ Platsch! Der Burgbrunnen sprudelt einen Schatz hoch!',
    hintText: '💡 Tipp: Tippe den alten Burgbrunnen an! ⛲',
    projectileColor: 0xfacc15,
  },
  dino: {
    triggerObstacleId: 'dino-volcano',
    triggerLabel: 'den Vulkan',
    actionToast: '🌋 RUMMS! Der Vulkan spuckt einen Schatz auf die Lichtung!',
    hintText: '💡 Tipp: Tippe den großen Vulkan an! 🌋',
    projectileColor: 0xff5722,
  },
  reef: {
    triggerObstacleId: 'reef-submarine-wreck',
    triggerLabel: 'das alte U-Boot',
    actionToast: '🫧 PING! Das U-Boot pustet einen Schatz nach oben!',
    hintText: '💡 Tipp: Tippe das gelbe U-Boot an! 🚤',
    projectileColor: 0x2dd4bf,
  },
  farm: {
    triggerObstacleId: 'farm-windmill',
    triggerLabel: 'das Windrad',
    actionToast: '🌾 Huiii! Das Windrad wirbelt einen Schatz aus dem Heu!',
    hintText: '💡 Tipp: Tippe das große Bauernhof-Windrad an! 🌾',
    projectileColor: 0xfbbf24,
  },
};

/**
 * Playful runaway animal/mobile item IDs that scurry/hop cheerfully between safe hiding spots!
 */
export const RUNAWAY_IDS_BY_WORLD: Record<WorldId, readonly string[]> = {
  island: ['duck', 'dino'],
  pirate: ['crab', 'parrot'],
  forest: ['frog', 'fox'],
  space: ['ufo', 'alien'],
  alps: ['penguin', 'reindeer'],
  castle: ['dragon', 'horse'],
  dino: ['trex', 'triceratops'],
  reef: ['clownfish', 'turtle'],
  farm: ['chicken', 'pig'],
};
