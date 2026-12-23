import { fbm2D, hash2D, SeededRNG } from '../core/rng';
import type {
  Alignment,
  GameState,
  NpcEntity,
  PoiKind,
  RegionId,
  Substage,
  TerrainType,
  WorldChunk,
  WorldTile,
} from '../core/types';
import { FACTIONS } from '../data/factions';
import { ALL_PATH_IDS } from '../data/paths';
import { generateNpcPortrait } from '../data/portraits';
import { getRealmDef, REALMS } from '../data/realms';
import { REGION_MAP, REGIONS } from '../data/regions';
import { TECHNIQUES } from '../data/techniques';

export const CHUNK_SIZE = 16;

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function tileToChunk(x: number, y: number): { cx: number; cy: number; lx: number; ly: number } {
  const cx = Math.floor(x / CHUNK_SIZE);
  const cy = Math.floor(y / CHUNK_SIZE);
  const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const ly = ((y % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  return { cx, cy, lx, ly };
}

const REGION_ORDER: readonly RegionId[] = REGIONS.map((r) => r.id);

const POI_PREFIXES = [
  'Mist', 'Ash', 'Jade', 'Iron', 'Pale', 'Red', 'Silent', 'Storm', 'Lotus', 'Frost',
  'Cloud', 'Hollow', 'Amber', 'Black', 'Silver', 'Cinder', 'Reed', 'Bone', 'Star', 'Deep',
  'Broken', 'Night', 'Gilded', 'Sunken', 'Mire', 'Void', 'Dawn', 'Scar', 'Weeping', 'Crimson',
];
const POI_NOUNS: Record<PoiKind, string[]> = {
  village: ['Hamlet', 'Hollow', 'Crossing', 'Terrace', 'Stead', 'Ford'],
  city: ['Bazaar', 'Post', 'Market', 'Gate', 'Haven', 'Citadel'],
  sect_hq: ['Hall', 'Peak', 'Pavilion', 'Stronghold', 'Spire', 'Order'],
  ruins: ['Estate', 'Cellar', 'Courtyard', 'Keep', 'Gallery', 'Tomb'],
  secret_realm: ['Grotto', 'Pocket-Vale', 'Sanctum', 'Vault', 'Garden', 'Mirage'],
  spirit_vein: ['Spring', 'Geyser', 'Ridge', 'Basin', 'Seam', 'Pool'],
  auction_house: ['Hall', 'Exchange', 'Chamber', 'Arcade', 'House'],
  herb_grove: ['Glen', 'Terrace', 'Fen', 'Orchard', 'Hollow', 'Patch'],
  mine: ['Pit', 'Shaft', 'Quarry', 'Vein', 'Dig', 'Crater'],
  forbidden_altar: ['Altar', 'Cairn', 'Stone', 'Rift', 'Mound', 'Monolith'],
  temple: ['Shrine', 'Pagoda', 'Chapel', 'Bell-House', 'Kiosk'],
  dock: ['Pier', 'Landing', 'Ferry', 'Wharf', 'Berth'],
};

const RES_POOLS: Record<RegionId, string[]> = {
  verdant_mist: ['spirit_grass', 'mist_jade_stone', 'beast_pelt'],
  bamboo_sea: ['spirit_grass', 'lotus_silk', 'calming_tea', 'marsh_lotus'],
  sunken_jade: ['marsh_lotus', 'venom_sac', 'soul_lamp_oil', 'marsh_pearl'],
  golden_steppe: ['beast_pelt', 'spirit_ore', 'blood_ginseng', 'beast_core_spirit'],
  shattered_sword: ['spirit_ore', 'sword_iron_shard', 'thunder_bark', 'thunder_copper'],
  crimson_ash: ['cinder_leaf', 'blood_ginseng', 'crimson_core', 'ash_crystal'],
  azure_frost: ['frost_orchid', 'glacier_quartz', 'calming_tea'],
  celestial_ruin: ['soul_jade', 'starlight_moss', 'void_shard', 'celestial_iron'],
  obsidian_abyss: ['void_shard', 'soul_lantern_petal', 'starlight_moss', 'time_sand_vial'],
};

/**
 * Infinite deterministic Voronoi macro-region lookup.
 * Around (0, 0) always starts inside safe Verdant Mist Valley;
 * moving outward forever transitions organically through all 9 cultivation biomes!
 */
export function getInfiniteRegion(x: number, y: number, seed: number): RegionId {
  const dist = Math.hypot(x, y);
  if (dist < 16) return 'verdant_mist';

  // Macro-region cells of 46×46 tiles warped with low-frequency FBM noise
  const scale = 46;
  const wx = x + (fbm2D(x * 0.015, y * 0.015, seed + 17, 3) - 0.5) * 20;
  const wy = y + (fbm2D(x * 0.015, y * 0.015, seed + 83, 3) - 0.5) * 20;
  const cellX = Math.floor(wx / scale);
  const cellY = Math.floor(wy / scale);

  let bestDist = Infinity;
  let bestRegion: RegionId = 'verdant_mist';

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = cellX + dx;
      const cy = cellY + dy;
      const px = (cx + 0.2 + hash2D(cx, cy, seed + 11) * 0.6) * scale;
      const py = (cy + 0.2 + hash2D(cx, cy, seed + 29) * 0.6) * scale;
      const d = (wx - px) ** 2 + (wy - py) ** 2;
      if (d < bestDist) {
        bestDist = d;
        const rIdx = Math.floor(hash2D(cx, cy, seed + 47) * REGION_ORDER.length);
        // Reserve dangerous apex regions further from origin
        const cand = REGION_ORDER[rIdx] ?? 'verdant_mist';
        const cDist = Math.hypot(px, py);
        if (cDist < 42 && (cand === 'obsidian_abyss' || cand === 'celestial_ruin')) {
          bestRegion = cDist < 24 ? 'verdant_mist' : 'bamboo_sea';
        } else {
          bestRegion = cand;
        }
      }
    }
  }
  return bestRegion;
}

function classifyInfiniteTerrain(region: RegionId, elev: number, moist: number, riverNoise: number): TerrainType {
  // Infinite winding ridge rivers!
  if (Math.abs(riverNoise - 0.5) < 0.026 && elev < 0.72) {
    return 'water';
  }
  if (elev > 0.82) return 'mountain';
  switch (region) {
    case 'verdant_mist':
      return moist > 0.53 ? 'forest' : 'plains';
    case 'bamboo_sea':
      return moist > 0.34 ? 'forest' : 'plains';
    case 'sunken_jade':
      if (elev < 0.32) return 'water';
      return moist > 0.44 ? 'swamp' : 'forest';
    case 'golden_steppe':
      return moist > 0.64 ? 'forest' : elev > 0.7 ? 'mountain' : 'desert';
    case 'shattered_sword':
      if (elev > 0.66) return 'mountain';
      return moist > 0.5 ? 'forest' : 'plains';
    case 'crimson_ash':
      if (elev > 0.71 || elev < 0.25) return 'volcanic';
      return 'desert';
    case 'azure_frost':
      return elev > 0.73 ? 'mountain' : 'snow';
    case 'celestial_ruin':
      if (elev > 0.7) return 'mountain';
      return moist > 0.48 ? 'ruins' : 'plains';
    case 'obsidian_abyss':
      if (elev > 0.62) return 'forbidden_zone';
      if (elev < 0.28) return 'ruins';
      return 'volcanic';
  }
}

export function generateChunk(state: GameState, cx: number, cy: number): WorldChunk {
  const key = chunkKey(cx, cy);
  const existing = state.chunks[key];
  if (existing) return existing;

  const seed = state.seed;
  const rng = new SeededRNG(seed ^ Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663));
  const tiles: WorldTile[] = [];

  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const x = cx * CHUNK_SIZE + lx;
      const y = cy * CHUNK_SIZE + ly;

      const region = getInfiniteRegion(x, y, seed);
      const regionDef = REGION_MAP[region];
      const distBonus = Math.min(2.2, Math.hypot(x, y) / 140);

      const elev = fbm2D(x * 0.055, y * 0.055, seed + 131, 4);
      const moist = fbm2D(x * 0.048, y * 0.048, seed + 293, 4);
      const veinNoise = fbm2D(x * 0.088, y * 0.088, seed + 509, 3);
      const riverNoise = fbm2D(x * 0.022, y * 0.022, seed + 997, 3);

      let terrain = classifyInfiniteTerrain(region, elev, moist, riverNoise);
      let qiDensity = (regionDef.qiDensity + distBonus * 0.4) * (0.76 + veinNoise * 0.58);
      let anomaly: WorldTile['anomaly'] = 'none';

      // Keep spawn area right at (0, 0) guaranteed walkable & welcoming
      if (Math.abs(x) <= 2 && Math.abs(y) <= 2) {
        terrain = 'plains';
      } else if (veinNoise > 0.78 && terrain !== 'water') {
        terrain = 'spirit_vein';
        qiDensity *= 1.48;
        anomaly = 'qi_geyser';
      } else if (veinNoise < 0.21 && (region === 'obsidian_abyss' || region === 'celestial_ruin')) {
        anomaly = 'void_rift';
      } else if (veinNoise < 0.2 && region === 'sunken_jade') {
        anomaly = 'soul_fog';
      } else if (veinNoise > 0.74 && region === 'crimson_ash') {
        anomaly = 'blood_mist';
      }

      tiles.push({
        x,
        y,
        terrain,
        region,
        elevation: elev,
        qiDensity: Number(qiDensity.toFixed(2)),
        explored: false,
        visible: false,
        resourceRichness: rng.int(42, 98),
        anomaly,
      });
    }
  }

  const chunk: WorldChunk = { cx, cy, tiles };
  state.chunks[key] = chunk;

  // Place deterministic POIs inside this chunk!
  if (cx === 0 && cy === 0) {
    // Anchor spawn village & nearby starter landmarks
    placeChunkPoi(state, chunk, 0, 0, 'poi_pine_village', 'Pine-Mist Village', 'village', undefined, 1, 0.15, true, false, true, false);
    placeChunkPoi(state, chunk, 7, -4, 'poi_mist_market', 'Lantern-Bridge Town', 'city', 'golden_abacus', 1, 0.25, true, true, true, true);
    placeChunkPoi(state, chunk, -6, 6, 'poi_moss_ruins', 'Old Moss Terrace', 'ruins', undefined, 2, 0.45, false, false, false, false);
    placeChunkPoi(state, chunk, 12, 10, 'poi_jade_pavilion', 'Jade Pavilion Peak', 'sect_hq', 'jade_pavilion', 2, 0.65, true, false, true, true);
  } else if (rng.chance(0.55)) {
    const lx = rng.int(2, CHUNK_SIZE - 3);
    const ly = rng.int(2, CHUNK_SIZE - 3);
    const tile = tiles[ly * CHUNK_SIZE + lx]!;
    const dist = Math.hypot(tile.x, tile.y);
    const reg = REGION_MAP[tile.region];
    const danger = Math.min(10, Math.max(1, reg.dangerLevel + Math.floor(dist / 65)));

    const kind = rng.weightedPick([
      { value: 'ruins' as PoiKind, weight: 22 },
      { value: 'herb_grove' as PoiKind, weight: 16 },
      { value: 'mine' as PoiKind, weight: 14 },
      { value: 'village' as PoiKind, weight: 12 },
      { value: 'city' as PoiKind, weight: 8 },
      { value: 'temple' as PoiKind, weight: 10 },
      { value: 'spirit_vein' as PoiKind, weight: 10 },
      { value: 'forbidden_altar' as PoiKind, weight: 7 },
      { value: 'secret_realm' as PoiKind, weight: 6 },
      { value: 'sect_hq' as PoiKind, weight: 5 },
      { value: 'auction_house' as PoiKind, weight: 4 },
    ]);

    const id = `poi_c_${cx}_${cy}`;
    if (!state.pois.some((p) => p.id === id)) {
      const name = `${rng.pick(POI_PREFIXES)}-${rng.pick(POI_NOUNS[kind])}`;
      const fac = kind === 'sect_hq' ? rng.pick(FACTIONS).id : undefined;
      placeChunkPoi(
        state,
        chunk,
        tile.x,
        tile.y,
        id,
        name,
        kind,
        fac,
        danger,
        Number(rng.float(0.25, kind === 'secret_realm' ? 1.4 : 0.75).toFixed(2)),
        kind === 'city' || kind === 'village' || kind === 'sect_hq' || kind === 'auction_house',
        kind === 'auction_house' || (kind === 'city' && rng.chance(0.45)),
        kind === 'city' || kind === 'village' || kind === 'sect_hq',
        kind === 'city' || kind === 'sect_hq',
      );
      // Spawn a wandering persistent NPC anchored to this newly generated landmark
      if (state.npcs.length < 180 && rng.chance(0.45)) {
        spawnChunkNpc(state, tile.x, tile.y, tile.region, danger, rng, id);
      }
    }
  }

  return chunk;
}

function placeChunkPoi(
  state: GameState,
  chunk: WorldChunk,
  x: number,
  y: number,
  id: string,
  name: string,
  kind: PoiKind,
  factionId: string | undefined,
  dangerLevel: number,
  qiBonus: number,
  hasMarket: boolean,
  hasAuction: boolean,
  hasAlchemy: boolean,
  hasRefinery: boolean,
): void {
  if (state.pois.some((p) => p.id === id)) return;
  const { lx, ly } = tileToChunk(x, y);
  const tile = chunk.tiles[ly * CHUNK_SIZE + lx];
  if (!tile) return;
  tile.terrain = kind === 'ruins' ? 'ruins' : kind === 'spirit_vein' ? 'spirit_vein' : tile.terrain === 'water' || tile.terrain === 'mountain' ? 'plains' : tile.terrain;
  tile.poiId = id;
  tile.qiDensity = Number((tile.qiDensity + qiBonus).toFixed(2));
  const isSecret = kind === 'secret_realm';

  state.pois.push({
    id,
    name,
    kind,
    x,
    y,
    region: tile.region,
    factionId,
    description: `A ${kind.replace('_', ' ')} nestled within ${REGION_MAP[tile.region].name}. Danger tier ${dangerLevel}.`,
    dangerLevel,
    qiBonus,
    discovered: id === 'poi_pine_village' || id === 'poi_mist_market',
    isSecretRealm: isSecret || undefined,
    openCycleYears: isSecret ? 2 + (Math.abs(x + y) % 4) : undefined,
    openWindowMonths: isSecret ? 5 : undefined,
    openState: isSecret ? 'open' : undefined,
    resourceItemIds: [...RES_POOLS[tile.region]],
    hasMarket,
    hasAuction,
    hasAlchemy,
    hasRefinery,
  });
}

function spawnChunkNpc(
  state: GameState,
  x: number,
  y: number,
  region: RegionId,
  danger: number,
  rng: SeededRNG,
  poiId: string,
): void {
  const surnames = ['Shen', 'Gu', 'Bai', 'Mo', 'Su', 'Ye', 'Fang', 'Huo', 'Lu', 'Wen', 'Song', 'Jiang', 'Xue', 'Rong', 'Tang', 'Duan', 'Wei', 'Pei'];
  const given = ['Jue', 'Heng', 'Ming', 'Chen', 'Zhi', 'Yue', 'Feng', 'Ran', 'Bo', 'Shu', 'Yan', 'Lian', 'Wan', 'Qiu', 'Ling', 'Yi'];
  const gender: 'male' | 'female' = rng.chance(0.5) ? 'male' : 'female';
  const factionDef = rng.chance(0.65) ? rng.pick(FACTIONS) : null;
  const path = factionDef ? rng.pick(factionDef.primaryPaths) : rng.pick(ALL_PATH_IDS);
  const realmIdx = Math.min(8, Math.max(1, Math.floor(danger * 0.75) + rng.int(0, 1)));
  const realm = REALMS[realmIdx]!.id;
  const rDef = getRealmDef(realm);
  const alignment: Alignment = factionDef ? factionDef.alignment : rng.pick(['independent', 'demonic', 'neutral']);
  const id = `npc_dyn_${state.npcs.length + 1}_${x}_${y}`;
  if (state.npcs.some((n) => n.id === id)) return;

  const npc: NpcEntity = {
    id,
    name: `${rng.pick(surnames)} ${rng.pick(given)}`,
    title: `${path.toUpperCase()}-Walker`,
    gender,
    alive: true,
    ageDays: rng.int(22, Math.max(30, Math.floor(rDef.baseLifespan * 0.4))) * 360,
    maxLifespanYears: rDef.baseLifespan,
    realm,
    substage: rng.int(0, 3) as Substage,
    qiProgress: rng.int(10, 85),
    foundation: rng.int(65, 95),
    path,
    alignment,
    factionId: factionDef ? factionDef.id : null,
    rank: factionDef ? (realmIdx >= 4 ? 'elder' : 'inner_disciple') : 'none',
    x,
    y,
    poiId,
    spiritStones: Math.round(rng.int(60, 260) * rDef.statMultiplier),
    personality: {
      ambition: rng.int(35, 98),
      ruthlessness: alignment === 'demonic' ? rng.int(65, 98) : rng.int(20, 82),
      cunning: rng.int(35, 96),
      honor: alignment === 'righteous' ? rng.int(40, 88) : rng.int(8, 55),
      caution: rng.int(25, 90),
    },
    goal: rng.pick(['cultivate', 'seek_treasure', 'hunt_beasts', 'revenge']),
    knownPlayerRealm: null,
    metPlayer: false,
    lastSeenDay: 0,
    lastKnownRegion: region,
    relationships: { player: { targetId: 'player', affinity: 0, trust: 25, grudge: 0, tag: 'stranger' } },
    inventoryIds: ['qi_pill_jade'],
    techniques: TECHNIQUES.filter((t) => t.path === path && REALMS.findIndex((r) => r.id === t.minRealm) <= realmIdx).slice(0, 4).map((t) => t.id),
    deeds: [`Guards territory in ${REGION_MAP[region].name}.`],
    isConcealed: rng.chance(0.45),
    portrait: generateNpcPortrait(state.seed ^ x * 97 ^ y * 131, gender, path, alignment),
  };
  state.npcs.push(npc);
}

/**
 * Retrieves a tile at ANY world coordinate (x, y) — generating its chunk on demand.
 */
export function getOrGenerateTile(state: GameState, x: number, y: number): WorldTile {
  const { cx, cy, lx, ly } = tileToChunk(x, y);
  const chunk = state.chunks[chunkKey(cx, cy)] ?? generateChunk(state, cx, cy);
  return chunk.tiles[ly * CHUNK_SIZE + lx]!;
}

export function revealInfiniteFog(
  state: GameState,
  cx: number,
  cy: number,
  radius: number,
  prevX?: number,
  prevY?: number,
): void {
  if (prevX !== undefined && prevY !== undefined) {
    // Clear visibility across all loaded chunks so fast travel never leaves ghost visible tiles
    for (const ch of Object.values(state.chunks)) {
      for (let i = 0; i < ch.tiles.length; i++) {
        const t = ch.tiles[i];
        if (t && t.visible) t.visible = false;
      }
    }
  }
  const r2 = radius * radius;
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) {
        const t = getOrGenerateTile(state, x, y);
        t.explored = true;
        t.visible = true;
      }
    }
  }
  for (const poi of state.pois) {
    if (!poi.discovered && (poi.x - cx) ** 2 + (poi.y - cy) ** 2 <= r2) {
      poi.discovered = true;
    }
  }
}
