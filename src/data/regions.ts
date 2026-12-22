import type { RegionDef, RegionId } from '../core/types';

export const REGIONS: readonly RegionDef[] = [
  {
    id: 'verdant_mist',
    name: 'Verdant Mist Valley',
    biome: 'Bamboo Hills & Spirit Rivers',
    qiDensity: 1.0,
    dangerLevel: 1,
    dominantFactions: ['jade_pavilion', 'herb_valley', 'free_wanderers'],
    commonResources: ['herb', 'pill', 'manual'],
    priceMultipliers: { herb: 0.82, pill: 0.9, weapon: 1.15, material: 1.05 },
    weathers: ['clear', 'mist', 'rain', 'qi_bloom'],
    description:
      'Gentle terraces veiled in pine-mist where mortal villages coexist with cautious righteous sects. Mild Qi makes it the cradle of new disciples.',
    bounds: { x0: 0, y0: 0, x1: 0.48, y1: 0.5 },
    accentColor: '#4da37c',
  },
  {
    id: 'sunken_jade',
    name: 'Sunken Jade Marsh',
    biome: 'Miasma Wetlands & Ancient Canals',
    qiDensity: 1.15,
    dangerLevel: 3,
    dominantFactions: ['mire_lotus_cult', 'herb_valley'],
    commonResources: ['herb', 'pill', 'material'],
    priceMultipliers: { herb: 0.78, talisman: 1.15, artifact: 1.12 },
    weathers: ['mist', 'rain', 'storm', 'qi_bloom'],
    description:
      'Submerged ruins choked with pale reeds and venom-laced fog. Alchemists harvest priceless lotus roots while wary of marsh predators.',
    bounds: { x0: 0, y0: 0.5, x1: 0.45, y1: 1 },
    accentColor: '#4a8c8f',
  },
  {
    id: 'shattered_sword',
    name: 'Shattered Sword Peaks',
    biome: 'Iron Ridges & Storm Spires',
    qiDensity: 1.35,
    dangerLevel: 4,
    dominantFactions: ['iron_crane_sect', 'golden_abacus'],
    commonResources: ['weapon', 'material', 'armor'],
    priceMultipliers: { weapon: 0.82, armor: 0.85, herb: 1.25, pill: 1.18 },
    weathers: ['clear', 'storm', 'mist'],
    description:
      'Knife-edged cliffs scarred by ten thousand ancient duels. Sword intent hangs in the clouds; thunder strikes break weak spirits.',
    bounds: { x0: 0.48, y0: 0, x1: 1, y1: 0.42 },
    accentColor: '#9eb8c4',
  },
  {
    id: 'crimson_ash',
    name: 'Crimson Ash Wastes',
    biome: 'Scorched Plateaus & Magma Veins',
    qiDensity: 1.28,
    dangerLevel: 5,
    dominantFactions: ['ashen_fang_cult', 'golden_abacus'],
    commonResources: ['material', 'weapon', 'treasure'],
    priceMultipliers: { material: 0.8, pill: 1.22, herb: 1.35, artifact: 1.05 },
    weathers: ['clear', 'ash', 'storm', 'crimson_moon'],
    description:
      'Wind-scoured red glass desert ruled by harsh clans and demonic forge-masters. Scarcity breeds ruthless trade and sudden ambushes.',
    bounds: { x0: 0.45, y0: 0.42, x1: 1, y1: 0.72 },
    accentColor: '#c95c3c',
  },
  {
    id: 'azure_frost',
    name: 'Azure Frost Plateau',
    biome: 'Ice Monoliths & Silent Libraries',
    qiDensity: 1.55,
    dangerLevel: 6,
    dominantFactions: ['silent_mirror_tower', 'jade_pavilion'],
    commonResources: ['manual', 'intel', 'talisman'],
    priceMultipliers: { intel: 0.85, manual: 0.88, weapon: 1.2, herb: 1.3 },
    weathers: ['clear', 'blizzard', 'mist', 'qi_bloom'],
    description:
      'A high sunlit glacier dotted with observation spires and frozen hermitages. Scholars of Wisdom and Time debate under brittle stars.',
    bounds: { x0: 0.45, y0: 0.72, x1: 0.78, y1: 1 },
    accentColor: '#79b2db',
  },
  {
    id: 'obsidian_abyss',
    name: 'Obsidian Abyss',
    biome: 'Void Fissures & Starless Crags',
    qiDensity: 1.95,
    dangerLevel: 8,
    dominantFactions: ['night_lantern_syndicate', 'ashen_fang_cult'],
    commonResources: ['immortal_material', 'treasure', 'intel'],
    priceMultipliers: { immortal_material: 0.88, treasure: 0.92, pill: 1.4, talisman: 1.3 },
    weathers: ['ash', 'crimson_moon', 'storm', 'blizzard'],
    description:
      'Broken sky over bottomless stone chasms where dead sovereigns left sealed vaults. Mortals vanish instantly; immortals gamble here.',
    bounds: { x0: 0.78, y0: 0.72, x1: 1, y1: 1 },
    accentColor: '#7c62b5',
  },
];

export const REGION_MAP: Record<RegionId, RegionDef> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r]),
) as Record<RegionId, RegionDef>;

export function getRegionAtNormalized(nx: number, ny: number): RegionId {
  if (nx >= 0.74 && ny >= 0.7) return 'obsidian_abyss';
  if (ny >= 0.72 && nx >= 0.42) return 'azure_frost';
  if (nx < 0.46 && ny >= 0.52) return 'sunken_jade';
  if (nx >= 0.46 && ny < 0.4) return 'shattered_sword';
  if (nx >= 0.46 && ny >= 0.4) return 'crimson_ash';
  return 'verdant_mist';
}
