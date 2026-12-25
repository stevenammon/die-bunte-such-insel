import * as THREE from 'three';
import { optimizeStaticWorldBatching } from '../graphics/staticBatcher';
import type { BuiltWorld, WorldId } from '../types/game';
import { buildCoralReefWorld } from './coralReef';
import { buildDinoJungleWorld } from './dinoJungle';
import { buildIslandWorld } from './island';
import { buildMagicForestWorld } from './magicForest';
import { buildMedievalCastleWorld } from './medievalCastle';
import { buildPirateBayWorld } from './pirateBay';
import { populateWorldDecoys } from './shared/decoys';
import { buildSnowAlpsWorld } from './snowAlps';
import { buildSpaceStationWorld } from './spaceStation';
import { buildSunnyFarmWorld } from './sunnyFarm';

const WORLD_BUILDERS: Record<WorldId, () => BuiltWorld> = {
  island: buildIslandWorld,
  pirate: buildPirateBayWorld,
  forest: buildMagicForestWorld,
  space: buildSpaceStationWorld,
  alps: buildSnowAlpsWorld,
  castle: buildMedievalCastleWorld,
  dino: buildDinoJungleWorld,
  reef: buildCoralReefWorld,
  farm: buildSunnyFarmWorld,
};

const ELEVATED_NOOK_KEYWORDS = [
  'crate',
  'table',
  'barrel',
  'dock',
  'wall',
  'bench',
  'rock',
  'boulder',
  'cart',
  'stall',
  'pod',
  'tank',
  'shed',
  'boat',
  'hay',
];

function extractElevatedNooks(world: BuiltWorld): THREE.Vector3[] {
  const nooks: THREE.Vector3[] = [];
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();

  for (const obs of world.obstacles) {
    const idLower = obs.id.toLowerCase();
    if (!ELEVATED_NOOK_KEYWORDS.some((kw) => idLower.includes(kw))) continue;

    obs.box.getCenter(center);
    obs.box.getSize(size);

    // Suitable elevated perch/shelf: reasonable height & flat enough footprint
    if (obs.box.max.y < 0.55 || obs.box.max.y > 2.25) continue;
    if (size.x < 0.55 || size.z < 0.55) continue;
    if (Math.hypot(center.x, center.z) > world.playRadius - 0.8) continue;

    // Slight edge offset so tucked objects peek over ledges/crates realistically
    nooks.push(new THREE.Vector3(center.x, obs.box.max.y, center.z));
  }
  return nooks;
}

export function buildWorld(id: WorldId): BuiltWorld {
  const world = WORLD_BUILDERS[id]();
  populateWorldDecoys(world, id);
  world.nookAnchors = [...(world.nookAnchors ?? []), ...extractElevatedNooks(world)];
  optimizeStaticWorldBatching(world);
  return world;
}
