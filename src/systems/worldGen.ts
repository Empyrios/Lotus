import { fbm2D, SeededRNG } from '../core/rng';
import type { PoiKind, PoiNode, RegionId, TerrainType, WorldTile } from '../core/types';
import { getVoronoiRegion, REGION_MAP, REGIONS, type VoronoiSeed } from '../data/regions';

export const MAP_WIDTH = 144;
export const MAP_HEIGHT = 144;

export interface GeneratedWorld {
  width: number;
  height: number;
  tiles: WorldTile[];
  pois: PoiNode[];
}

export function tileIndex(x: number, y: number, width = MAP_WIDTH): number {
  return y * width + x;
}

export function getTile(
  tiles: readonly WorldTile[],
  x: number,
  y: number,
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
): WorldTile | undefined {
  if (x < 0 || y < 0 || x >= width || y >= height) return undefined;
  return tiles[tileIndex(x, y, width)];
}

interface PoiBlueprint {
  id: string;
  name: string;
  kind: PoiKind;
  region: RegionId;
  factionId?: string;
  description: string;
  dangerLevel: number;
  qiBonus: number;
  resourceItemIds: string[];
  hasMarket?: boolean;
  hasAuction?: boolean;
  hasAlchemy?: boolean;
  hasRefinery?: boolean;
  isSecretRealm?: boolean;
  openCycleYears?: number;
  openWindowMonths?: number;
}

const ANCHOR_POIS: readonly PoiBlueprint[] = [
  // Verdant Mist Valley (Starter)
  { id: 'poi_pine_village', name: 'Pine-Mist Village', kind: 'village', region: 'verdant_mist', description: 'Terraced mortal hamlet sending tribute rice and spirit grass up the valley ridge.', dangerLevel: 1, qiBonus: 0.12, resourceItemIds: ['spirit_grass', 'spirit_wheat'], hasMarket: true, hasAlchemy: true },
  { id: 'poi_jade_pavilion', name: 'Jade Pavilion Peak', kind: 'sect_hq', region: 'verdant_mist', factionId: 'jade_pavilion', description: 'White-walled righteous stronghold terraced atop a clear spring.', dangerLevel: 2, qiBonus: 0.65, resourceItemIds: ['mist_jade_stone', 'spirit_grass'], hasMarket: true, hasAlchemy: true, hasRefinery: true },
  { id: 'poi_herb_valley_hq', name: 'Nine-Cauldron Hollow', kind: 'sect_hq', region: 'verdant_mist', factionId: 'herb_valley', description: 'Warm basin thick with incense and steaming jade alchemy roofs.', dangerLevel: 2, qiBonus: 0.55, resourceItemIds: ['spirit_grass', 'marsh_lotus'], hasMarket: true, hasAlchemy: true },
  { id: 'poi_mist_market', name: 'Lantern-Bridge Town', kind: 'city', region: 'verdant_mist', factionId: 'golden_abacus', description: 'Bustling river crossroads where outer disciples barter pelts, herbs, and rumours.', dangerLevel: 1, qiBonus: 0.25, resourceItemIds: ['spirit_grass', 'beast_pelt'], hasMarket: true, hasAuction: true, hasAlchemy: true, hasRefinery: true },
  { id: 'poi_valley_realm', name: 'Jade-Spring Secret Realm', kind: 'secret_realm', region: 'verdant_mist', description: 'A mist-locked pocket glen opening once every two years for eager juniors.', dangerLevel: 3, qiBonus: 0.85, resourceItemIds: ['marsh_lotus', 'mist_jade_stone', 'qi_pill_jade'], isSecretRealm: true, openCycleYears: 2, openWindowMonths: 6 },

  // Whispering Bamboo Sea
  { id: 'poi_bamboo_market', name: 'Emerald-Reed Market', kind: 'city', region: 'bamboo_sea', description: 'Lantern-lit timber walkways suspended between towering spirit bamboos.', dangerLevel: 3, qiBonus: 0.35, resourceItemIds: ['spirit_grass', 'lotus_silk'], hasMarket: true, hasAlchemy: true },
  { id: 'poi_bamboo_shrine', name: 'Quiet Flute Hermitage', kind: 'temple', region: 'bamboo_sea', description: 'Secluded moss shrine where wandering sword-sages debate silent forms.', dangerLevel: 4, qiBonus: 0.72, resourceItemIds: ['mist_jade_stone', 'calming_tea'] },
  { id: 'poi_bamboo_realm', name: 'Green-Breeze Pocket Grove', kind: 'secret_realm', region: 'bamboo_sea', description: 'Hidden valley opening through bamboo fog every three years.', dangerLevel: 4, qiBonus: 0.95, resourceItemIds: ['marsh_lotus', 'lotus_silk', 'dao_insight_pill'], isSecretRealm: true, openCycleYears: 3, openWindowMonths: 5 },

  // Shattered Sword Peaks
  { id: 'poi_iron_crane_hq', name: 'Iron Crane Spire', kind: 'sect_hq', region: 'shattered_sword', factionId: 'iron_crane_sect', description: 'Soaring granite monastery lashed by mountain gales and sword hymns.', dangerLevel: 5, qiBonus: 0.88, resourceItemIds: ['spirit_ore', 'sword_iron_shard'], hasMarket: true, hasRefinery: true },
  { id: 'poi_anvil_town', name: 'Whetstone Pass', kind: 'city', region: 'shattered_sword', factionId: 'golden_abacus', description: 'Smoky ridge city built around armorers, duel rings, and pawnshops.', dangerLevel: 4, qiBonus: 0.42, resourceItemIds: ['spirit_ore', 'thunder_copper'], hasMarket: true, hasAuction: true, hasRefinery: true },
  { id: 'poi_storm_realm', name: 'Broken-Edge Sword Tomb', kind: 'secret_realm', region: 'shattered_sword', description: 'Graveyard of forgotten sovereign blades opening every four years.', dangerLevel: 6, qiBonus: 1.25, resourceItemIds: ['sword_iron_shard', 'celestial_iron', 'thunder_copper'], isSecretRealm: true, openCycleYears: 4, openWindowMonths: 5 },

  // Sunken Jade Marsh
  { id: 'poi_mire_lotus_hq', name: 'Drowned Pagoda Hall', kind: 'sect_hq', region: 'sunken_jade', factionId: 'mire_lotus_cult', description: 'Crooked black-wood towers linked by swaying chains above green mire.', dangerLevel: 4, qiBonus: 0.72, resourceItemIds: ['marsh_lotus', 'venom_sac'], hasMarket: true, hasAlchemy: true },
  { id: 'poi_reed_market', name: 'Stilt-Post Bazaar', kind: 'city', region: 'sunken_jade', description: 'Lawless dock where poison sellers and apothecaries trade behind oilcloths.', dangerLevel: 3, qiBonus: 0.25, resourceItemIds: ['venom_sac', 'marsh_pearl'], hasMarket: true, hasAlchemy: true },
  { id: 'poi_mire_realm', name: 'Mire-Root Sealed Vault', kind: 'secret_realm', region: 'sunken_jade', description: 'Ancient alchemist’s drowned garden resurfacing every three years.', dangerLevel: 5, qiBonus: 1.05, resourceItemIds: ['thousand_year_lotus', 'lotus_silk', 'soul_jade'], isSecretRealm: true, openCycleYears: 3, openWindowMonths: 5 },

  // Golden Grass Steppe
  { id: 'poi_abacus_steppe', name: 'Amber-Bell Caravan City', kind: 'city', region: 'golden_steppe', factionId: 'golden_abacus', description: 'Walled ochre bazaar pulsing with beast-riders, auction criers, and bounty hunters.', dangerLevel: 4, qiBonus: 0.45, resourceItemIds: ['beast_pelt', 'beast_core_spirit', 'spirit_stone_note'], hasMarket: true, hasAuction: true, hasRefinery: true },
  { id: 'poi_steppe_vein', name: 'Sun-Drum Spirit Mound', kind: 'spirit_vein', region: 'golden_steppe', description: 'Ancient burial ridge humming with warm earthy Qi beneath wild wheat.', dangerLevel: 5, qiBonus: 0.9, resourceItemIds: ['spirit_ore', 'blood_ginseng', 'beast_core_earth'] },

  // Crimson Ash Wastes
  { id: 'poi_ashen_fang_hq', name: 'Crimson Furnace Bastion', kind: 'sect_hq', region: 'crimson_ash', factionId: 'ashen_fang_cult', description: 'Fortified black-iron crater glowing with magma veins and war banners.', dangerLevel: 6, qiBonus: 0.92, resourceItemIds: ['crimson_core', 'cinder_leaf'], hasMarket: true, hasRefinery: true, hasAlchemy: true },
  { id: 'poi_abacus_grand', name: 'Golden Abacus Grand Hall', kind: 'auction_house', region: 'crimson_ash', factionId: 'golden_abacus', description: 'Towering gilded oasis where righteous elders and demonic lords bid side by side.', dangerLevel: 5, qiBonus: 0.55, resourceItemIds: ['spirit_ore', 'cinder_leaf'], hasMarket: true, hasAuction: true, hasAlchemy: true, hasRefinery: true },
  { id: 'poi_scar_altar', name: 'Bone-Ash Crossroads', kind: 'forbidden_altar', region: 'crimson_ash', description: 'Windswept sacrifice stone where desperate rogues trade morality for power.', dangerLevel: 7, qiBonus: 0.95, resourceItemIds: ['blood_vial', 'blood_ginseng', 'phoenix_ash'] },

  // Azure Frost Plateau
  { id: 'poi_mirror_tower_hq', name: 'Silent Mirror Citadel', kind: 'sect_hq', region: 'azure_frost', factionId: 'silent_mirror_tower', description: 'Glass-pale obelisk rising out of drifting snow, humming softly with deductive arrays.', dangerLevel: 7, qiBonus: 1.18, resourceItemIds: ['glacier_quartz', 'frost_orchid'], hasMarket: true, hasAlchemy: true },
  { id: 'poi_frost_market', name: 'White-Lantern Haven', kind: 'city', region: 'azure_frost', description: 'Huddled stone inn warmed by thermal vents for visiting archivists.', dangerLevel: 5, qiBonus: 0.55, resourceItemIds: ['glacier_quartz', 'calming_tea'], hasMarket: true, hasAuction: true },
  { id: 'poi_frost_vein', name: 'Glacier-Mirror Ridge', kind: 'spirit_vein', region: 'azure_frost', description: 'Blinding blue shelf reflecting sky and latent soul ripples.', dangerLevel: 7, qiBonus: 1.28, resourceItemIds: ['frost_orchid', 'glacier_quartz', 'time_bloom'] },

  // Fallen-Star Ruins
  { id: 'poi_star_court', name: 'Shattered Jade Plaza', kind: 'ruins', region: 'celestial_ruin', description: 'Immense fallen courtyard ringed by half-lit pillar arrays from a bygone dynasty.', dangerLevel: 8, qiBonus: 1.45, resourceItemIds: ['ancient_seal_fragment', 'soul_jade', 'celestial_iron'] },
  { id: 'poi_star_realm', name: 'Fallen-Crown Palace', kind: 'secret_realm', region: 'celestial_ruin', description: 'Drifting celestial sanctum aligning every five years over starless marble.', dangerLevel: 9, qiBonus: 1.7, resourceItemIds: ['immortal_essence_stone', 'time_sand_vial', 'celestial_iron'], isSecretRealm: true, openCycleYears: 5, openWindowMonths: 5 },
  { id: 'poi_star_market', name: 'Pale-Dust Trading Post', kind: 'city', region: 'celestial_ruin', factionId: 'golden_abacus', description: 'Armed outpost where explorers sell ancient shards and buy desperate healing.', dangerLevel: 7, qiBonus: 0.85, resourceItemIds: ['soul_jade', 'starlight_moss'], hasMarket: true, hasAuction: true, hasAlchemy: true },

  // Obsidian Abyss
  { id: 'poi_lantern_hq', name: 'Night-Lantern Spire', kind: 'sect_hq', region: 'obsidian_abyss', factionId: 'night_lantern_syndicate', description: 'Violet lanterns dangling along sheer abyss chains marking the shadow market.', dangerLevel: 8, qiBonus: 1.45, resourceItemIds: ['void_shard', 'soul_lantern_petal'], hasMarket: true, hasAuction: true, hasRefinery: true },
  { id: 'poi_abyss_gate', name: 'Nine-Petal Starless Vault', kind: 'secret_realm', region: 'obsidian_abyss', description: 'Mythical broken immortal domain holding remnants of an apex sovereign.', dangerLevel: 10, qiBonus: 1.95, resourceItemIds: ['void_shard', 'time_sand_vial', 'celestial_iron', 'immortal_essence_stone'], isSecretRealm: true, openCycleYears: 5, openWindowMonths: 6 },
  { id: 'poi_void_altar', name: 'Fractured Sky Rift', kind: 'forbidden_altar', region: 'obsidian_abyss', description: 'A permanent wound in space radiating terrifying law-pressure.', dangerLevel: 9, qiBonus: 1.85, resourceItemIds: ['void_shard', 'starlight_moss', 'grotto_source_crystal'] },
];

const PROC_PREFIXES = [
  'Mist', 'Ash', 'Jade', 'Iron', 'Pale', 'Red', 'Silent', 'Storm', 'Lotus', 'Frost',
  'Cloud', 'Hollow', 'Amber', 'Black', 'Silver', 'Cinder', 'Reed', 'Bone', 'Star', 'Deep',
];
const PROC_NOUNS: Record<PoiKind, string[]> = {
  village: ['Hamlet', 'Hollow', 'Crossing', 'Terrace', 'Stead'],
  city: ['Bazaar', 'Post', 'Market', 'Gate', 'Haven'],
  sect_hq: ['Hall', 'Peak', 'Pavilion', 'Citadel', 'Spire'],
  ruins: ['Estate', 'Cellar', 'Courtyard', 'Keep', 'Gallery'],
  secret_realm: ['Grotto', 'Pocket-Vale', 'Sanctum', 'Vault', 'Garden'],
  spirit_vein: ['Spring', 'Geyser', 'Ridge', 'Basin', 'Seam'],
  auction_house: ['Hall', 'Mart', 'Chamber', 'Exchange', 'Arcade'],
  herb_grove: ['Glen', 'Terrace', 'Fen', 'Orchard', 'Hollow'],
  mine: ['Pit', 'Shaft', 'Quarry', 'Vein', 'Dig'],
  forbidden_altar: ['Altar', 'Cairn', 'Stone', 'Rift', 'Mound'],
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

function classifyTerrain(region: RegionId, elev: number, moist: number): TerrainType {
  if (elev > 0.85) return 'mountain';
  switch (region) {
    case 'verdant_mist':
      if (elev < 0.24) return 'water';
      return moist > 0.54 ? 'forest' : 'plains';
    case 'bamboo_sea':
      if (elev < 0.2) return 'water';
      return moist > 0.34 ? 'forest' : 'plains';
    case 'sunken_jade':
      if (elev < 0.33) return 'water';
      return moist > 0.44 ? 'swamp' : 'forest';
    case 'golden_steppe':
      if (elev < 0.18) return 'water';
      return moist > 0.62 ? 'forest' : elev > 0.72 ? 'mountain' : 'desert';
    case 'shattered_sword':
      if (elev > 0.66) return 'mountain';
      if (elev < 0.21) return 'water';
      return moist > 0.5 ? 'forest' : 'plains';
    case 'crimson_ash':
      if (elev > 0.72 || elev < 0.23) return 'volcanic';
      return 'desert';
    case 'azure_frost':
      if (elev > 0.74) return 'mountain';
      if (elev < 0.2) return 'water';
      return 'snow';
    case 'celestial_ruin':
      if (elev > 0.7) return 'mountain';
      if (elev < 0.22) return 'water';
      return moist > 0.5 ? 'ruins' : 'plains';
    case 'obsidian_abyss':
      if (elev > 0.63) return 'forbidden_zone';
      if (elev < 0.28) return 'ruins';
      return 'volcanic';
  }
}

function makeVoronoiSeeds(rng: SeededRNG): VoronoiSeed[] {
  // Keep regions positioned cleanly around their macro grid with random jitter per seed
  return REGIONS.map((r) => {
    const cx = (r.bounds.x0 + r.bounds.x1) / 2;
    const cy = (r.bounds.y0 + r.bounds.y1) / 2;
    return {
      region: r.id,
      x: Math.min(0.95, Math.max(0.05, cx + rng.float(-0.08, 0.08))),
      y: Math.min(0.95, Math.max(0.05, cy + rng.float(-0.08, 0.08))),
    };
  });
}

function carveRiver(tiles: WorldTile[], sx: number, sy: number, rng: SeededRNG): void {
  let x = sx;
  let y = sy;
  const maxSteps = 95;
  for (let i = 0; i < maxSteps; i++) {
    const t = getTile(tiles, x, y);
    if (!t) break;
    if (!t.poiId) t.terrain = 'water';
    // Drift gently south-west or south-east along downhill slope
    const dx = rng.weightedPick([
      { value: 0, weight: 3 },
      { value: 1, weight: 2 },
      { value: -1, weight: 2 },
    ]);
    const dy = rng.weightedPick([
      { value: 1, weight: 4 },
      { value: 0, weight: 2 },
      { value: -1, weight: 1 },
    ]);
    x += dx;
    y += dy;
    if (x < 2 || y < 2 || x >= MAP_WIDTH - 2 || y >= MAP_HEIGHT - 2) break;
  }
}

function carveRoad(tiles: WorldTile[], ax: number, ay: number, bx: number, by: number): void {
  let x = ax;
  let y = ay;
  let guard = 0;
  while ((x !== bx || y !== by) && guard < 240) {
    guard += 1;
    const t = getTile(tiles, x, y);
    if (t && !t.poiId && (t.terrain === 'forest' || t.terrain === 'mountain' || t.terrain === 'forbidden_zone' || t.terrain === 'swamp')) {
      t.terrain = 'plains';
    }
    if (Math.abs(bx - x) > Math.abs(by - y)) {
      x += Math.sign(bx - x);
    } else if (by !== y) {
      y += Math.sign(by - y);
    } else if (bx !== x) {
      x += Math.sign(bx - x);
    }
  }
}

export function generateWorld(seed: number): GeneratedWorld {
  const rng = new SeededRNG(seed ^ 0x51a9e3);
  const voronoiSeeds = makeVoronoiSeeds(rng);
  const tiles: WorldTile[] = [];

  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const nx = x / (MAP_WIDTH - 1);
      const ny = y / (MAP_HEIGHT - 1);

      const warpX = (fbm2D(nx * 5.2, ny * 5.2, seed + 17, 3) - 0.5) * 0.14;
      const warpY = (fbm2D(nx * 5.2, ny * 5.2, seed + 83, 3) - 0.5) * 0.14;
      const region = getVoronoiRegion(
        Math.min(1, Math.max(0, nx + warpX)),
        Math.min(1, Math.max(0, ny + warpY)),
        voronoiSeeds,
      );
      const regionDef = REGION_MAP[region];

      const elev = fbm2D(nx * 8.4, ny * 8.4, seed + 131, 4);
      const moist = fbm2D(nx * 6.8, ny * 6.8, seed + 293, 4);
      const veinNoise = fbm2D(nx * 12.2, ny * 12.2, seed + 509, 3);

      let terrain = classifyTerrain(region, elev, moist);
      let qiDensity = regionDef.qiDensity * (0.76 + veinNoise * 0.58);
      let anomaly: WorldTile['anomaly'] = 'none';

      if (veinNoise > 0.78 && terrain !== 'water') {
        terrain = 'spirit_vein';
        qiDensity *= 1.42;
        anomaly = 'qi_geyser';
      } else if (veinNoise < 0.21 && (region === 'obsidian_abyss' || region === 'celestial_ruin')) {
        anomaly = 'void_rift';
      } else if (veinNoise < 0.2 && region === 'sunken_jade') {
        anomaly = 'soul_fog';
      } else if (veinNoise > 0.74 && region === 'crimson_ash') {
        anomaly = 'blood_mist';
      } else if (veinNoise > 0.73 && (region === 'shattered_sword' || region === 'azure_frost')) {
        anomaly = 'ancient_echo';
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
        resourceRichness: rng.int(40, 95),
        anomaly,
      });
    }
  }

  // Carve 5 procedural winding rivers
  for (let i = 0; i < 5; i++) {
    carveRiver(tiles, rng.int(16, MAP_WIDTH - 18), rng.int(8, 52), rng);
  }

  // Group tiles by region to place anchor POIs inside their true Voronoi territories
  const regionTiles = new Map<RegionId, WorldTile[]>();
  for (const r of REGIONS) regionTiles.set(r.id, []);
  for (const t of tiles) {
    if (t.x > 10 && t.y > 10 && t.x < MAP_WIDTH - 11 && t.y < MAP_HEIGHT - 11) {
      regionTiles.get(t.region)!.push(t);
    }
  }

  const pois: PoiNode[] = [];
  for (const bp of ANCHOR_POIS) {
    const candidates = regionTiles.get(bp.region) ?? [];
    let chosen: WorldTile | undefined;
    for (let attempt = 0; attempt < 80; attempt++) {
      const cand = candidates.length > 0 ? rng.pick(candidates) : getTile(tiles, rng.int(8, MAP_WIDTH - 8), rng.int(8, MAP_HEIGHT - 8));
      if (!cand || cand.poiId) continue;
      const farEnough = pois.every((p) => Math.hypot(p.x - cand.x, p.y - cand.y) >= 8);
      if (farEnough) {
        chosen = cand;
        break;
      }
    }
    if (!chosen) continue;
    chosen.terrain = bp.kind === 'ruins' ? 'ruins' : chosen.terrain === 'water' || chosen.terrain === 'mountain' ? 'plains' : chosen.terrain;
    chosen.poiId = bp.id;
    chosen.qiDensity = Number((chosen.qiDensity + bp.qiBonus).toFixed(2));
    pois.push({
      id: bp.id,
      name: bp.name,
      kind: bp.kind,
      x: chosen.x,
      y: chosen.y,
      region: bp.region,
      factionId: bp.factionId,
      description: bp.description,
      dangerLevel: bp.dangerLevel,
      qiBonus: bp.qiBonus,
      discovered: bp.region === 'verdant_mist' && (bp.kind === 'village' || bp.kind === 'city'),
      isSecretRealm: bp.isSecretRealm,
      openCycleYears: bp.openCycleYears,
      openWindowMonths: bp.openWindowMonths,
      openState: bp.isSecretRealm ? 'closed' : undefined,
      resourceItemIds: [...bp.resourceItemIds],
      hasMarket: bp.hasMarket,
      hasAuction: bp.hasAuction,
      hasAlchemy: bp.hasAlchemy,
      hasRefinery: bp.hasRefinery,
    });
  }

  // Carve walkable dirt roads connecting major cities and sect HQs
  const hubs = pois.filter((p) => p.kind === 'city' || p.kind === 'sect_hq' || p.kind === 'village');
  for (let i = 0; i < hubs.length - 1; i++) {
    const a = hubs[i]!;
    const b = hubs[i + 1]!;
    if (Math.hypot(a.x - b.x, a.y - b.y) < 58) {
      carveRoad(tiles, a.x, a.y, b.x, b.y);
    }
  }

  // Add 64 procedural POIs across the 144×144 continent for vast replayability
  const procKinds: PoiKind[] = [
    'ruins', 'herb_grove', 'mine', 'temple', 'village', 'spirit_vein', 'forbidden_altar', 'secret_realm',
  ];
  let placed = 0;
  let attempts = 0;
  while (placed < 64 && attempts < 1400) {
    attempts += 1;
    const x = rng.int(5, MAP_WIDTH - 6);
    const y = rng.int(5, MAP_HEIGHT - 6);
    const tile = getTile(tiles, x, y);
    if (!tile || tile.poiId || tile.terrain === 'water' || tile.terrain === 'mountain') continue;
    if (pois.some((p) => Math.hypot(p.x - x, p.y - y) < 8)) continue;

    const kind = rng.weightedPick([
      { value: 'ruins' as PoiKind, weight: 20 },
      { value: 'herb_grove' as PoiKind, weight: 18 },
      { value: 'mine' as PoiKind, weight: 16 },
      { value: 'temple' as PoiKind, weight: 12 },
      { value: 'village' as PoiKind, weight: 10 },
      { value: 'spirit_vein' as PoiKind, weight: 10 },
      { value: 'forbidden_altar' as PoiKind, weight: 7 },
      { value: 'secret_realm' as PoiKind, weight: 7 },
    ]) ?? rng.pick(procKinds);

    const reg = REGION_MAP[tile.region];
    const name = `${rng.pick(PROC_PREFIXES)}-${rng.pick(PROC_NOUNS[kind])}`;
    const id = `poi_proc_${placed + 1}`;
    tile.poiId = id;
    if (kind === 'ruins') tile.terrain = 'ruins';
    if (kind === 'spirit_vein') tile.terrain = 'spirit_vein';
    const isSecret = kind === 'secret_realm';

    pois.push({
      id,
      name,
      kind,
      x,
      y,
      region: tile.region,
      description: `An uncharted ${kind.replace('_', ' ')} discovered inside ${reg.name}.`,
      dangerLevel: Math.min(10, reg.dangerLevel + rng.int(0, 2)),
      qiBonus: Number(rng.float(0.22, isSecret ? 1.15 : 0.65).toFixed(2)),
      discovered: false,
      isSecretRealm: isSecret || undefined,
      openCycleYears: isSecret ? rng.int(2, 5) : undefined,
      openWindowMonths: isSecret ? rng.int(4, 7) : undefined,
      openState: isSecret ? 'closed' : undefined,
      resourceItemIds: rng.shuffle(RES_POOLS[tile.region]).slice(0, rng.int(1, 2)),
      hasMarket: kind === 'village',
      hasAlchemy: kind === 'village' && rng.chance(0.5),
    });
    placed += 1;
  }

  return { width: MAP_WIDTH, height: MAP_HEIGHT, tiles, pois };
}

/**
 * Optimized bounded fog-of-war update avoiding full 20,736-tile scans on every move.
 */
export function revealFogAround(
  tiles: WorldTile[],
  pois: PoiNode[],
  cx: number,
  cy: number,
  radius: number,
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
  prevX?: number,
  prevY?: number,
): void {
  if (prevX !== undefined && prevY !== undefined) {
    const cr = radius + 3;
    for (let y = Math.max(0, prevY - cr); y <= Math.min(height - 1, prevY + cr); y++) {
      for (let x = Math.max(0, prevX - cr); x <= Math.min(width - 1, prevX + cr); x++) {
        const t = tiles[tileIndex(x, y, width)];
        if (t) t.visible = false;
      }
    }
  } else {
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (t && t.visible) t.visible = false;
    }
  }

  const r2 = radius * radius;
  const minX = Math.max(0, cx - radius);
  const maxX = Math.min(width - 1, cx + radius);
  const minY = Math.max(0, cy - radius);
  const maxY = Math.min(height - 1, cy + radius);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        const t = tiles[tileIndex(x, y, width)];
        if (t) {
          t.explored = true;
          t.visible = true;
        }
      }
    }
  }

  for (const poi of pois) {
    if (!poi.discovered && (poi.x - cx) ** 2 + (poi.y - cy) ** 2 <= r2) {
      poi.discovered = true;
    }
  }
}
