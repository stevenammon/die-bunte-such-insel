import type { BuiltWorld, WorldId } from '../types/game';
import { buildIslandWorld } from './island';
import { buildMagicForestWorld } from './magicForest';
import { buildMedievalCastleWorld } from './medievalCastle';
import { buildPirateBayWorld } from './pirateBay';
import { buildSnowAlpsWorld } from './snowAlps';
import { buildSpaceStationWorld } from './spaceStation';

const WORLD_BUILDERS: Record<WorldId, () => BuiltWorld> = {
  island: buildIslandWorld,
  pirate: buildPirateBayWorld,
  forest: buildMagicForestWorld,
  space: buildSpaceStationWorld,
  alps: buildSnowAlpsWorld,
  castle: buildMedievalCastleWorld,
};

export function buildWorld(id: WorldId): BuiltWorld {
  return WORLD_BUILDERS[id]();
}
