import type { RegionDef, RegionId } from '../core/types';

export const REGIONS: readonly RegionDef[] = [
  {
    id: 'verdant_mist',
    name: 'Verdant Mist Valley',
    biome: 'Bamboo Hills & Spirit Rivers',
    qiDensity: 0.95,
    dangerLevel: 1,
    dominantFactions: ['jade_pavilion', 'herb_valley'],
    commonResources: ['herb', 'pill', 'manual'],
    priceMultipliers: { herb: 0.85, pill: 0.95, weapon: 1.2, material: 1.08 },
    weathers: ['clear', 'mist', 'rain', 'qi_bloom'],
    description:
      'Gentle terraced valleys veiled in pine-mist where mortal villages pay tribute to cautious righteous sects.',
    bounds: { x0: 0, y0: 0, x1: 0.34, y1: 0.34 },
    accentColor: '#4da37c',
  },
  {
    id: 'bamboo_sea',
    name: 'Whispering Bamboo Sea',
    biome: 'Towering Jade Groves & Mist Gorges',
    qiDensity: 1.12,
    dangerLevel: 3,
    dominantFactions: ['herb_valley', 'jade_pavilion'],
    commonResources: ['herb', 'talisman', 'manual'],
    priceMultipliers: { herb: 0.78, talisman: 0.92, armor: 1.2, material: 1.12 },
    weathers: ['mist', 'rain', 'clear', 'qi_bloom'],
    description:
      'Endless undulating jade canopies hiding reclusive sword-hermits, venomous stalks, and forgotten hermitage tea-houses.',
    bounds: { x0: 0.34, y0: 0, x1: 0.66, y1: 0.34 },
    accentColor: '#5cb88a',
  },
  {
    id: 'shattered_sword',
    name: 'Shattered Sword Peaks',
    biome: 'Iron Ridges & Storm Spires',
    qiDensity: 1.32,
    dangerLevel: 5,
    dominantFactions: ['iron_crane_sect', 'golden_abacus'],
    commonResources: ['weapon', 'material', 'armor'],
    priceMultipliers: { weapon: 0.84, armor: 0.88, herb: 1.3, pill: 1.22 },
    weathers: ['clear', 'storm', 'mist'],
    description:
      'Knife-edged cliffs scarred by ten thousand ancient duels. Sword intent cuts carelessly across unprepared souls.',
    bounds: { x0: 0.66, y0: 0, x1: 1, y1: 0.34 },
    accentColor: '#9eb8c4',
  },
  {
    id: 'sunken_jade',
    name: 'Sunken Jade Marsh',
    biome: 'Miasma Wetlands & Ancient Canals',
    qiDensity: 1.18,
    dangerLevel: 4,
    dominantFactions: ['mire_lotus_cult', 'herb_valley'],
    commonResources: ['herb', 'pill', 'material'],
    priceMultipliers: { herb: 0.8, talisman: 1.18, artifact: 1.15 },
    weathers: ['mist', 'rain', 'storm', 'qi_bloom'],
    description:
      'Submerged ruins choked with pale reeds and venom-laced fog. Apothecaries harvest priceless lotus roots at constant peril.',
    bounds: { x0: 0, y0: 0.34, x1: 0.34, y1: 0.66 },
    accentColor: '#4a8c8f',
  },
  {
    id: 'golden_steppe',
    name: 'Golden Grass Steppe',
    biome: 'Wind-Swept Dunes & Caravan Plains',
    qiDensity: 1.25,
    dangerLevel: 4,
    dominantFactions: ['golden_abacus', 'iron_crane_sect'],
    commonResources: ['treasure', 'material', 'artifact'],
    priceMultipliers: { artifact: 0.9, treasure: 0.9, herb: 1.22, pill: 1.12 },
    weathers: ['clear', 'storm', 'ash', 'qi_bloom'],
    description:
      'Boundless amber savannas crossed by armored merchant trains, roaming beast-tamers, and ruthless horse-clan raiders.',
    bounds: { x0: 0.34, y0: 0.34, x1: 0.66, y1: 0.66 },
    accentColor: '#cfa555',
  },
  {
    id: 'crimson_ash',
    name: 'Crimson Ash Wastes',
    biome: 'Scorched Plateaus & Magma Veins',
    qiDensity: 1.38,
    dangerLevel: 6,
    dominantFactions: ['ashen_fang_cult', 'golden_abacus'],
    commonResources: ['material', 'weapon', 'treasure'],
    priceMultipliers: { material: 0.82, pill: 1.28, herb: 1.4, artifact: 1.08 },
    weathers: ['clear', 'ash', 'storm', 'crimson_moon'],
    description:
      'Wind-scoured red glass desert ruled by demonic forge-masters and savage blood cults. Scarcity breeds ambush and extortion.',
    bounds: { x0: 0.66, y0: 0.34, x1: 1, y1: 0.66 },
    accentColor: '#c95c3c',
  },
  {
    id: 'azure_frost',
    name: 'Azure Frost Plateau',
    biome: 'Ice Monoliths & Silent Libraries',
    qiDensity: 1.58,
    dangerLevel: 7,
    dominantFactions: ['silent_mirror_tower', 'jade_pavilion'],
    commonResources: ['manual', 'intel', 'talisman'],
    priceMultipliers: { intel: 0.85, manual: 0.9, weapon: 1.25, herb: 1.35 },
    weathers: ['clear', 'blizzard', 'mist', 'qi_bloom'],
    description:
      'High sunlit glacier dotted with observation spires and frozen hermitages where Wisdom and Time elders scheme quietly.',
    bounds: { x0: 0, y0: 0.66, x1: 0.34, y1: 1 },
    accentColor: '#79b2db',
  },
  {
    id: 'celestial_ruin',
    name: 'Fallen-Star Ruins',
    biome: 'Shattered Pillars & Ancient Courts',
    qiDensity: 1.78,
    dangerLevel: 8,
    dominantFactions: ['silent_mirror_tower', 'night_lantern_syndicate'],
    commonResources: ['immortal_material', 'manual', 'treasure'],
    priceMultipliers: { manual: 0.9, immortal_material: 0.92, pill: 1.35, weapon: 1.15 },
    weathers: ['mist', 'storm', 'crimson_moon', 'qi_bloom'],
    description:
      'Collapsed marble terraces left by an ancient court of immortals. Dormant arrays still shred careless Core-realm trespassers.',
    bounds: { x0: 0.34, y0: 0.66, x1: 0.66, y1: 1 },
    accentColor: '#c7b887',
  },
  {
    id: 'obsidian_abyss',
    name: 'Obsidian Abyss',
    biome: 'Void Fissures & Starless Crags',
    qiDensity: 2.08,
    dangerLevel: 9,
    dominantFactions: ['night_lantern_syndicate', 'ashen_fang_cult'],
    commonResources: ['immortal_material', 'treasure', 'intel'],
    priceMultipliers: { immortal_material: 0.88, treasure: 0.92, pill: 1.48, talisman: 1.35 },
    weathers: ['ash', 'crimson_moon', 'storm', 'blizzard'],
    description:
      'Bottomless stone chasms beneath fractured skies where dead sovereigns left sealed vaults. Mortals vanish in breaths.',
    bounds: { x0: 0.66, y0: 0.66, x1: 1, y1: 1 },
    accentColor: '#7c62b5',
  },
];

export const REGION_MAP: Record<RegionId, RegionDef> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r]),
) as Record<RegionId, RegionDef>;

export interface VoronoiSeed {
  region: RegionId;
  x: number;
  y: number;
}

export function getVoronoiRegion(
  nx: number,
  ny: number,
  seeds: readonly VoronoiSeed[],
): RegionId {
  let best: RegionId = 'verdant_mist';
  let bestDist = Infinity;
  for (const s of seeds) {
    const dx = nx - s.x;
    const dy = ny - s.y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = s.region;
    }
  }
  return best;
}
