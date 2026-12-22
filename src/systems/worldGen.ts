import { fbm2D, SeededRNG } from '../core/rng';
import type { PoiKind, PoiNode, RegionId, TerrainType, WorldTile } from '../core/types';
import { getRegionAtNormalized, REGION_MAP } from '../data/regions';

export const MAP_WIDTH = 84;
export const MAP_HEIGHT = 84;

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
  nx: number;
  ny: number;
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

const HANDCRAFTED_POIS: readonly PoiBlueprint[] = [
  // Verdant Mist Valley
  {
    id: 'poi_pine_village',
    name: 'Pine-Mist Village',
    kind: 'village',
    nx: 0.14,
    ny: 0.18,
    region: 'verdant_mist',
    description: 'Terraced mortal hamlet sending tribute rice and spirit grass up the valley ridge.',
    dangerLevel: 1,
    qiBonus: 0.1,
    resourceItemIds: ['spirit_grass', 'spirit_wheat'],
    hasMarket: true,
    hasAlchemy: true,
  },
  {
    id: 'poi_jade_pavilion',
    name: 'Jade Pavilion Peak',
    kind: 'sect_hq',
    nx: 0.28,
    ny: 0.14,
    region: 'verdant_mist',
    factionId: 'jade_pavilion',
    description: 'White-walled righteous stronghold terraced atop a clear spring.',
    dangerLevel: 2,
    qiBonus: 0.65,
    resourceItemIds: ['mist_jade_stone', 'spirit_grass'],
    hasMarket: true,
    hasAlchemy: true,
    hasRefinery: true,
  },
  {
    id: 'poi_herb_valley_hq',
    name: 'Nine-Cauldron Hollow',
    kind: 'sect_hq',
    nx: 0.2,
    ny: 0.36,
    region: 'verdant_mist',
    factionId: 'herb_valley',
    description: 'Warm basin thick with incense and steaming jade alchemy roofs.',
    dangerLevel: 2,
    qiBonus: 0.55,
    resourceItemIds: ['spirit_grass', 'marsh_lotus'],
    hasMarket: true,
    hasAlchemy: true,
  },
  {
    id: 'poi_mist_market',
    name: 'Lantern-Bridge Town',
    kind: 'city',
    nx: 0.36,
    ny: 0.29,
    region: 'verdant_mist',
    factionId: 'golden_abacus',
    description: 'Bustling river crossroads where outer disciples barter pelts, herbs, and rumours.',
    dangerLevel: 1,
    qiBonus: 0.25,
    resourceItemIds: ['spirit_grass', 'beast_pelt'],
    hasMarket: true,
    hasAuction: true,
    hasAlchemy: true,
    hasRefinery: true,
  },
  {
    id: 'poi_moss_ruins',
    name: 'Old Moss Terrace',
    kind: 'ruins',
    nx: 0.1,
    ny: 0.38,
    region: 'verdant_mist',
    description: 'Collapsed estate rumored to belong to an extinct Qi-era clan.',
    dangerLevel: 2,
    qiBonus: 0.4,
    resourceItemIds: ['mist_jade_stone', 'old_copper_coin'],
  },
  {
    id: 'poi_dew_grove',
    name: 'Dew-Leaf Spirit Grove',
    kind: 'herb_grove',
    nx: 0.32,
    ny: 0.42,
    region: 'verdant_mist',
    description: 'Protected bamboo glade shimmering with early morning Qi.',
    dangerLevel: 2,
    qiBonus: 0.45,
    resourceItemIds: ['spirit_grass', 'marsh_lotus'],
  },
  {
    id: 'poi_valley_realm',
    name: 'Jade-Spring Secret Realm',
    kind: 'secret_realm',
    nx: 0.41,
    ny: 0.19,
    region: 'verdant_mist',
    description: 'A mist-locked pocket glen opening once every two years for eager juniors.',
    dangerLevel: 3,
    qiBonus: 0.8,
    resourceItemIds: ['marsh_lotus', 'mist_jade_stone', 'qi_pill_jade'],
    isSecretRealm: true,
    openCycleYears: 2,
    openWindowMonths: 6,
  },

  // Sunken Jade Marsh
  {
    id: 'poi_mire_lotus_hq',
    name: 'Drowned Pagoda Hall',
    kind: 'sect_hq',
    nx: 0.22,
    ny: 0.72,
    region: 'sunken_jade',
    factionId: 'mire_lotus_cult',
    description: 'Crooked black-wood towers linked by swaying chains above green mire.',
    dangerLevel: 4,
    qiBonus: 0.7,
    resourceItemIds: ['marsh_lotus', 'venom_sac'],
    hasMarket: true,
    hasAlchemy: true,
  },
  {
    id: 'poi_reed_market',
    name: 'Stilt-Post Bazaar',
    kind: 'city',
    nx: 0.13,
    ny: 0.59,
    region: 'sunken_jade',
    description: 'Lawless dock where poison sellers and apothecaries trade behind oilcloths.',
    dangerLevel: 3,
    qiBonus: 0.25,
    resourceItemIds: ['venom_sac', 'marsh_pearl'],
    hasMarket: true,
    hasAlchemy: true,
  },
  {
    id: 'poi_lotus_fen',
    name: 'Sinking Lotus Fen',
    kind: 'herb_grove',
    nx: 0.34,
    ny: 0.65,
    region: 'sunken_jade',
    description: 'Shallow glowing pool guarded by pale vipers and sweet toxic fog.',
    dangerLevel: 4,
    qiBonus: 0.55,
    resourceItemIds: ['marsh_lotus', 'blood_ginseng', 'thousand_year_lotus'],
  },
  {
    id: 'poi_sunken_temple',
    name: 'Bell-Mouth Cistern',
    kind: 'temple',
    nx: 0.29,
    ny: 0.86,
    region: 'sunken_jade',
    description: 'Half-drowned sanctuary echoing with muffled chimes beneath the mud.',
    dangerLevel: 5,
    qiBonus: 0.85,
    resourceItemIds: ['soul_lamp_oil', 'soul_lantern_petal'],
  },
  {
    id: 'poi_mire_realm',
    name: 'Mire-Root Sealed Vault',
    kind: 'secret_realm',
    nx: 0.12,
    ny: 0.82,
    region: 'sunken_jade',
    description: 'Ancient alchemist’s drowned garden resurfacing every three years.',
    dangerLevel: 5,
    qiBonus: 1.0,
    resourceItemIds: ['thousand_year_lotus', 'lotus_silk', 'soul_jade'],
    isSecretRealm: true,
    openCycleYears: 3,
    openWindowMonths: 5,
  },

  // Shattered Sword Peaks
  {
    id: 'poi_iron_crane_hq',
    name: 'Iron Crane Spire',
    kind: 'sect_hq',
    nx: 0.72,
    ny: 0.14,
    region: 'shattered_sword',
    factionId: 'iron_crane_sect',
    description: 'Soaring granite monastery lashed by mountain gales and sword hymns.',
    dangerLevel: 5,
    qiBonus: 0.85,
    resourceItemIds: ['spirit_ore', 'sword_iron_shard'],
    hasMarket: true,
    hasRefinery: true,
  },
  {
    id: 'poi_anvil_town',
    name: 'Whetstone Pass',
    kind: 'city',
    nx: 0.58,
    ny: 0.24,
    region: 'shattered_sword',
    factionId: 'golden_abacus',
    description: 'Smoky ridge city built around armorers, duel rings, and pawnshops.',
    dangerLevel: 4,
    qiBonus: 0.4,
    resourceItemIds: ['spirit_ore', 'thunder_copper'],
    hasMarket: true,
    hasAuction: true,
    hasRefinery: true,
  },
  {
    id: 'poi_cold_mine',
    name: 'Cold-Vein Shaft',
    kind: 'mine',
    nx: 0.85,
    ny: 0.28,
    region: 'shattered_sword',
    description: 'Deep ridge pit echoing with pickaxes and stray lightning arcs.',
    dangerLevel: 4,
    qiBonus: 0.5,
    resourceItemIds: ['spirit_ore', 'thunder_copper', 'sword_iron_shard'],
  },
  {
    id: 'poi_sword_scar_vein',
    name: 'Ten-Thousand Blade Ridge',
    kind: 'spirit_vein',
    nx: 0.61,
    ny: 0.11,
    region: 'shattered_sword',
    description: 'Serrated crest overflowing with sharp sword-Qi and storm sparks.',
    dangerLevel: 5,
    qiBonus: 1.05,
    resourceItemIds: ['sword_iron_shard', 'thunder_bark'],
  },
  {
    id: 'poi_storm_realm',
    name: 'Broken-Edge Sword Tomb',
    kind: 'secret_realm',
    nx: 0.89,
    ny: 0.13,
    region: 'shattered_sword',
    description: 'A graveyard of forgotten sovereign blades accessible every four years.',
    dangerLevel: 6,
    qiBonus: 1.25,
    resourceItemIds: ['sword_iron_shard', 'celestial_iron', 'thunder_copper'],
    isSecretRealm: true,
    openCycleYears: 4,
    openWindowMonths: 5,
  },

  // Crimson Ash Wastes
  {
    id: 'poi_ashen_fang_hq',
    name: 'Crimson Furnace Bastion',
    kind: 'sect_hq',
    nx: 0.82,
    ny: 0.54,
    region: 'crimson_ash',
    factionId: 'ashen_fang_cult',
    description: 'Fortified black-iron crater glowing with magma veins and war banners.',
    dangerLevel: 6,
    qiBonus: 0.9,
    resourceItemIds: ['crimson_core', 'cinder_leaf'],
    hasMarket: true,
    hasRefinery: true,
    hasAlchemy: true,
  },
  {
    id: 'poi_abacus_grand',
    name: 'Golden Abacus Grand Hall',
    kind: 'auction_house',
    nx: 0.6,
    ny: 0.51,
    region: 'crimson_ash',
    factionId: 'golden_abacus',
    description: 'Towering gilded oasis where righteous elders and demonic lords bid side by side.',
    dangerLevel: 4,
    qiBonus: 0.5,
    resourceItemIds: ['spirit_ore', 'cinder_leaf'],
    hasMarket: true,
    hasAuction: true,
    hasAlchemy: true,
    hasRefinery: true,
  },
  {
    id: 'poi_cinder_basin',
    name: 'Ash-Vent Caldera',
    kind: 'spirit_vein',
    nx: 0.72,
    ny: 0.61,
    region: 'crimson_ash',
    description: 'Boiling crimson plateau cherished by Flame and Body cultivators.',
    dangerLevel: 6,
    qiBonus: 1.0,
    resourceItemIds: ['cinder_leaf', 'sunfire_pepper', 'crimson_core'],
  },
  {
    id: 'poi_scar_altar',
    name: 'Bone-Ash Crossroads',
    kind: 'forbidden_altar',
    nx: 0.92,
    ny: 0.48,
    region: 'crimson_ash',
    description: 'Windswept sacrifice stone where desperate rouges trade morality for power.',
    dangerLevel: 6,
    qiBonus: 0.85,
    resourceItemIds: ['blood_vial', 'blood_ginseng', 'phoenix_ash'],
  },

  // Azure Frost Plateau
  {
    id: 'poi_mirror_tower_hq',
    name: 'Silent Mirror Citadel',
    kind: 'sect_hq',
    nx: 0.6,
    ny: 0.84,
    region: 'azure_frost',
    factionId: 'silent_mirror_tower',
    description: 'Glass-pale obelisk rising out of drifting snow, humming softly with deductive arrays.',
    dangerLevel: 6,
    qiBonus: 1.15,
    resourceItemIds: ['glacier_quartz', 'frost_orchid'],
    hasMarket: true,
    hasAlchemy: true,
  },
  {
    id: 'poi_frost_market',
    name: 'White-Lantern Haven',
    kind: 'city',
    nx: 0.5,
    ny: 0.78,
    region: 'azure_frost',
    description: 'Huddled stone inn warmed by thermal vents for visiting archivists.',
    dangerLevel: 5,
    qiBonus: 0.55,
    resourceItemIds: ['glacier_quartz', 'calming_tea'],
    hasMarket: true,
    hasAuction: true,
  },
  {
    id: 'poi_frost_vein',
    name: 'Glacier-Mirror Ridge',
    kind: 'spirit_vein',
    nx: 0.68,
    ny: 0.91,
    region: 'azure_frost',
    description: 'Blinding blue shelf reflecting both sky and latent soul ripples.',
    dangerLevel: 7,
    qiBonus: 1.25,
    resourceItemIds: ['frost_orchid', 'glacier_quartz', 'time_bloom'],
  },

  // Obsidian Abyss
  {
    id: 'poi_lantern_hq',
    name: 'Night-Lantern Spire',
    kind: 'sect_hq',
    nx: 0.87,
    ny: 0.8,
    region: 'obsidian_abyss',
    factionId: 'night_lantern_syndicate',
    description: 'Violet lanterns dangling along sheer abyss chains marking the shadow market.',
    dangerLevel: 8,
    qiBonus: 1.4,
    resourceItemIds: ['void_shard', 'soul_lantern_petal'],
    hasMarket: true,
    hasAuction: true,
    hasRefinery: true,
  },
  {
    id: 'poi_abyss_gate',
    name: 'Nine-Petal Starless Vault',
    kind: 'secret_realm',
    nx: 0.91,
    ny: 0.91,
    region: 'obsidian_abyss',
    description: 'Mythical broken immortal domain holding remnants of an apex sovereign.',
    dangerLevel: 9,
    qiBonus: 1.9,
    resourceItemIds: ['void_shard', 'time_sand_vial', 'celestial_iron', 'immortal_essence_stone'],
    isSecretRealm: true,
    openCycleYears: 5,
    openWindowMonths: 6,
  },
  {
    id: 'poi_void_altar',
    name: 'Fractured Sky Rift',
    kind: 'forbidden_altar',
    nx: 0.81,
    ny: 0.9,
    region: 'obsidian_abyss',
    description: 'A permanent wound in space radiating terrifying law-pressure.',
    dangerLevel: 9,
    qiBonus: 1.8,
    resourceItemIds: ['void_shard', 'starlight_moss', 'grotto_source_crystal'],
  },
];

function classifyTerrain(
  region: RegionId,
  elev: number,
  moist: number,
): TerrainType {
  if (elev > 0.84) return 'mountain';
  if (region === 'sunken_jade') {
    if (elev < 0.34) return 'water';
    if (moist > 0.45) return 'swamp';
    return 'forest';
  }
  if (region === 'verdant_mist') {
    if (elev < 0.25) return 'water';
    if (moist > 0.56) return 'forest';
    return 'plains';
  }
  if (region === 'shattered_sword') {
    if (elev > 0.68) return 'mountain';
    if (elev < 0.24) return 'water';
    return moist > 0.52 ? 'forest' : 'plains';
  }
  if (region === 'crimson_ash') {
    if (elev > 0.72) return 'volcanic';
    if (elev < 0.24) return 'volcanic';
    return 'desert';
  }
  if (region === 'azure_frost') {
    if (elev > 0.76) return 'mountain';
    if (elev < 0.22) return 'water';
    return 'snow';
  }
  // obsidian_abyss
  if (elev > 0.64) return 'forbidden_zone';
  if (elev < 0.3) return 'ruins';
  return 'volcanic';
}

export function generateWorld(seed: number): GeneratedWorld {
  const rng = new SeededRNG(seed ^ 0x51a9e3);
  const tiles: WorldTile[] = [];

  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const nx = x / (MAP_WIDTH - 1);
      const ny = y / (MAP_HEIGHT - 1);

      // Add organic noise warp so region borders look natural rather than boxy.
      const warpX = (fbm2D(nx * 4.5, ny * 4.5, seed + 17, 3) - 0.5) * 0.14;
      const warpY = (fbm2D(nx * 4.5, ny * 4.5, seed + 83, 3) - 0.5) * 0.14;
      const region = getRegionAtNormalized(
        Math.min(1, Math.max(0, nx + warpX)),
        Math.min(1, Math.max(0, ny + warpY)),
      );
      const regionDef = REGION_MAP[region];

      const elev = fbm2D(nx * 7.2, ny * 7.2, seed + 131, 4);
      const moist = fbm2D(nx * 6.0, ny * 6.0, seed + 293, 4);
      const veinNoise = fbm2D(nx * 10.5, ny * 10.5, seed + 509, 3);

      let terrain = classifyTerrain(region, elev, moist);
      let qiDensity = regionDef.qiDensity * (0.78 + veinNoise * 0.55);
      let anomaly: WorldTile['anomaly'] = 'none';

      if (veinNoise > 0.77 && terrain !== 'water') {
        terrain = 'spirit_vein';
        qiDensity *= 1.38;
        anomaly = 'qi_geyser';
      } else if (veinNoise < 0.22 && region === 'obsidian_abyss') {
        anomaly = 'void_rift';
      } else if (veinNoise < 0.2 && region === 'sunken_jade') {
        anomaly = 'soul_fog';
      } else if (veinNoise > 0.73 && region === 'crimson_ash') {
        anomaly = 'blood_mist';
      } else if (veinNoise > 0.72 && (region === 'shattered_sword' || region === 'azure_frost')) {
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

  // Place handcrafted POIs, flattening impassable water/mountains beneath them.
  const pois: PoiNode[] = [];
  for (const bp of HANDCRAFTED_POIS) {
    const px = Math.min(MAP_WIDTH - 2, Math.max(1, Math.round(bp.nx * (MAP_WIDTH - 1))));
    const py = Math.min(MAP_HEIGHT - 2, Math.max(1, Math.round(bp.ny * (MAP_HEIGHT - 1))));
    const tile = tiles[tileIndex(px, py)];
    if (!tile) continue;

    // Ensure POI sits on walkable terrain and has clean neighbors
    if (tile.terrain === 'water' || tile.terrain === 'mountain' || tile.terrain === 'forbidden_zone') {
      tile.terrain = bp.kind === 'ruins' ? 'ruins' : 'plains';
    }
    tile.region = bp.region;
    tile.poiId = bp.id;
    tile.qiDensity = Number((tile.qiDensity + bp.qiBonus).toFixed(2));

    pois.push({
      id: bp.id,
      name: bp.name,
      kind: bp.kind,
      x: px,
      y: py,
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

  // Sprinkle 14 procedural minor ruins / herb groves / mines for replayability.
  const extraNames: Record<'ruins' | 'herb_grove' | 'mine' | 'temple', string[]> = {
    ruins: ['Broken Pillar Estate', 'Silent Stone Cellar', 'Ashen Courtyard', 'Fallen Clan Keep'],
    herb_grove: ['Wild Lotus Terrace', 'Dew-Scent Glen', 'Mossy Root Hollow', 'Frost-Reed Patch'],
    mine: ['Rust-Iron Vein', 'Quiet Slate Pit', 'Hollow Quartz Seam', 'Cinder-Stone Quarry'],
    temple: ['Cracked Incense Shrine', 'Nameless Ferry Chapel', 'Weeping Bell Pavilion', 'Grey Lantern Altar'],
  };
  const extraKinds: ('ruins' | 'herb_grove' | 'mine' | 'temple')[] = [
    'ruins',
    'herb_grove',
    'mine',
    'temple',
  ];

  let placed = 0;
  let attempts = 0;
  while (placed < 14 && attempts < 300) {
    attempts += 1;
    const x = rng.int(4, MAP_WIDTH - 5);
    const y = rng.int(4, MAP_HEIGHT - 5);
    const tile = tiles[tileIndex(x, y)];
    if (!tile || tile.poiId || tile.terrain === 'water' || tile.terrain === 'mountain') continue;
    const tooClose = pois.some((p) => Math.hypot(p.x - x, p.y - y) < 6);
    if (tooClose) continue;

    const kind = rng.pick(extraKinds);
    const regionDef = REGION_MAP[tile.region];
    const name = `${rng.pick(extraNames[kind])} ${placed + 1}`;
    const id = `poi_proc_${placed + 1}`;
    tile.poiId = id;
    if (kind === 'ruins') tile.terrain = 'ruins';

    const resPool: Record<RegionId, string[]> = {
      verdant_mist: ['spirit_grass', 'mist_jade_stone', 'beast_pelt'],
      sunken_jade: ['marsh_lotus', 'venom_sac', 'soul_lamp_oil'],
      shattered_sword: ['spirit_ore', 'sword_iron_shard', 'thunder_bark'],
      crimson_ash: ['cinder_leaf', 'blood_ginseng', 'crimson_core'],
      azure_frost: ['frost_orchid', 'glacier_quartz', 'calming_tea'],
      obsidian_abyss: ['void_shard', 'soul_lantern_petal', 'starlight_moss'],
    };

    pois.push({
      id,
      name,
      kind,
      x,
      y,
      region: tile.region,
      description: `An overlooked ${kind.replace('_', ' ')} tucked within ${regionDef.name}.`,
      dangerLevel: Math.min(10, regionDef.dangerLevel + rng.int(0, 1)),
      qiBonus: Number(rng.float(0.2, 0.55).toFixed(2)),
      discovered: false,
      resourceItemIds: [rng.pick(resPool[tile.region])],
    });
    placed += 1;
  }

  return { width: MAP_WIDTH, height: MAP_HEIGHT, tiles, pois };
}

export function revealFogAround(
  tiles: WorldTile[],
  pois: PoiNode[],
  cx: number,
  cy: number,
  radius: number,
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
): void {
  // Clear active visible flag near old center efficiently across full grid
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (t && t.visible) t.visible = false;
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
