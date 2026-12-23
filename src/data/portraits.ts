import { SeededRNG } from '../core/rng';
import type { Alignment, PathId, PortraitConfig } from '../core/types';

export interface PaintedPortraitDef {
  id: string;
  label: string;
  gender: 'male' | 'female';
  archetype: string;
  src: string;
}

export const PAINTED_PORTRAITS: readonly PaintedPortraitDef[] = [
  { id: 'm_sword', label: 'Azure Sword Youth', gender: 'male', archetype: 'Sword', src: './assets/portraits/m_sword.jpg' },
  { id: 'm_jade', label: 'Verdant Daoist', gender: 'male', archetype: 'Righteous', src: './assets/portraits/m_jade.jpg' },
  { id: 'm_scholar', label: 'Jade Alchemist', gender: 'male', archetype: 'Scholar', src: './assets/portraits/m_scholar.jpg' },
  { id: 'm_noble', label: 'Emerald Fan Scion', gender: 'male', archetype: 'Noble', src: './assets/portraits/m_noble.jpg' },
  { id: 'm_demonic', label: 'Crimson Schemer', gender: 'male', archetype: 'Demonic', src: './assets/portraits/m_demonic.jpg' },
  { id: 'm_elder', label: 'Silver Sect Elder', gender: 'male', archetype: 'Elder', src: './assets/portraits/m_elder.jpg' },
  { id: 'f_jade', label: 'Moon-Silk Maiden', gender: 'female', archetype: 'Immortal', src: './assets/portraits/f_jade.jpg' },
  { id: 'f_demonic', label: 'Cinnabar Enchantress', gender: 'female', archetype: 'Demonic', src: './assets/portraits/f_demonic.jpg' },
];

export const PAINTED_PORTRAIT_IDS = new Set(PAINTED_PORTRAITS.map((p) => p.id));

export const PORTRAIT_OPTIONS = {
  skinTones: [
    { label: 'Porcelain', value: '#f0d9c5' },
    { label: 'Warm Jade', value: '#e6c6a8' },
    { label: 'Sun-Baked', value: '#cfa57e' },
    { label: 'Dusk Bronze', value: '#ab7f5a' },
    { label: 'Pale Ash', value: '#dcd6ce' },
  ],
  hairColors: [
    { label: 'Raven Ink', value: '#1a1b20' },
    { label: 'Iron Grey', value: '#5c636b' },
    { label: 'Frost White', value: '#dce3ea' },
    { label: 'Ember Auburn', value: '#6b3228' },
    { label: 'Night Indigo', value: '#252942' },
    { label: 'Pale Gold', value: '#b89858' },
  ],
  eyeColors: [
    { label: 'Obsidian', value: '#1e2124' },
    { label: 'Spirit Jade', value: '#3da882' },
    { label: 'Amber Gold', value: '#c9963b' },
    { label: 'Cinnabar', value: '#b83c35' },
    { label: 'Frost Blue', value: '#589ad1' },
    { label: 'Void Violet', value: '#8564c9' },
  ],
  robeColors: [
    { label: 'Jade Sect', value: '#2e594c' },
    { label: 'Ink Slate', value: '#252d30' },
    { label: 'Cloud Linen', value: '#c9bfa8' },
    { label: 'Crimson Fang', value: '#6e2824' },
    { label: 'Frost Silk', value: '#3a5d78' },
    { label: 'Gilded Gold', value: '#7a602e' },
    { label: 'Abyss Violet', value: '#42305e' },
  ],
  hairStyles: [
    'High Topknot',
    'Flowing Long',
    'Half-Bound Ribbon',
    'Wild Mane',
    'Twin Immortal Loops',
    'Short Rogue Cut',
  ],
  robeStyles: [
    'Cross-Collar Daoist',
    'High-Collar Elder',
    'Layered Scholar',
    'Armored Shoulder',
    'Hooded Wanderer',
  ],
  accessories: [
    'None',
    'Gold Hairpin',
    'Jade Headband',
    'Battle Scar',
    'Spirit Earrings',
    'Lower Veil Mask',
  ],
};

const PATH_ROBE_COLOR: Partial<Record<PathId, string>> = {
  sword: '#3a5d78',
  flame: '#6e2824',
  tide: '#2c5b69',
  thunder: '#4e4866',
  blood: '#6e2226',
  soul: '#42305e',
  venom: '#2e593e',
  iron_body: '#5c4936',
  formation: '#2e594c',
  alchemy: '#69542e',
  refinement: '#593b2e',
  shadow: '#252d30',
  beast: '#4d5432',
  wisdom: '#c9bfa8',
  time: '#7a602e',
  space: '#333b66',
};

/**
 * Resolves any PortraitConfig (including legacy saves without artId)
 * to one of our 8 painted gongbi portraits.
 */
export function resolvePortraitArtId(
  cfg: PortraitConfig,
  opts: { gender?: 'male' | 'female'; path?: PathId; alignment?: Alignment } = {},
): string {
  if (cfg.artId && PAINTED_PORTRAIT_IDS.has(cfg.artId)) {
    return cfg.artId;
  }
  const isDemonic =
    opts.alignment === 'demonic' ||
    opts.path === 'blood' ||
    opts.path === 'venom' ||
    opts.path === 'soul' ||
    opts.path === 'shadow';
  if (opts.gender === 'female') {
    return isDemonic || cfg.accessory === 3 || cfg.accessory === 5 ? 'f_demonic' : 'f_jade';
  }
  if (isDemonic) return 'm_demonic';
  if (cfg.hairColor === '#dce3ea' || cfg.robeStyle === 1) return 'm_elder';
  if (opts.path === 'alchemy' || opts.path === 'wisdom' || opts.path === 'formation' || cfg.robeStyle === 2) {
    return 'm_scholar';
  }
  if (opts.path === 'sword' || opts.path === 'thunder' || opts.path === 'space') return 'm_sword';
  if (cfg.robeStyle === 3 || cfg.accessory === 1) return 'm_noble';
  return 'm_jade';
}

export function defaultPortraitForBackground(
  bgId: string,
  gender: 'male' | 'female',
  path: PathId,
): PortraitConfig {
  const rng = new SeededRNG(`${bgId}_${gender}_${path}`);
  const cfg: PortraitConfig = {
    skinTone: '#e6c6a8',
    hairStyle: gender === 'female' ? (rng.chance(0.5) ? 4 : 1) : (bgId === 'ash_scavenger' ? 3 : 0),
    hairColor: bgId === 'reincarnated_remnant' ? '#dce3ea' : '#1a1b20',
    eyeColor: path === 'blood' ? '#b83c35' : path === 'wisdom' ? '#589ad1' : '#3da882',
    robeStyle: bgId === 'caravan_guard' ? 3 : bgId === 'debt_collector' ? 4 : bgId === 'scribe_scholar' ? 2 : 0,
    robeColor: PATH_ROBE_COLOR[path] ?? '#2e594c',
    accessory: bgId === 'ash_scavenger' ? 3 : bgId === 'debt_collector' ? 5 : 1,
  };
  if (gender === 'female') {
    cfg.artId = path === 'blood' || path === 'soul' || path === 'venom' || bgId === 'debt_collector'
      ? 'f_demonic'
      : 'f_jade';
  } else if (bgId === 'reincarnated_remnant') {
    cfg.artId = 'm_elder';
  } else if (bgId === 'debt_collector' || bgId === 'ash_scavenger' || path === 'blood' || path === 'shadow') {
    cfg.artId = 'm_demonic';
  } else if (bgId === 'scribe_scholar' || path === 'alchemy' || path === 'wisdom') {
    cfg.artId = 'm_scholar';
  } else if (bgId === 'fallen_clan' || bgId === 'caravan_guard') {
    cfg.artId = 'm_noble';
  } else if (path === 'sword') {
    cfg.artId = 'm_sword';
  } else {
    cfg.artId = 'm_jade';
  }
  return cfg;
}

export function randomPortrait(gender: 'male' | 'female', seed?: number | string): PortraitConfig {
  const rng = new SeededRNG(seed ?? `${Date.now()}_${Math.random()}`);
  const pool = PAINTED_PORTRAITS.filter((p) => p.gender === gender);
  return {
    artId: rng.pick(pool).id,
    skinTone: rng.pick(PORTRAIT_OPTIONS.skinTones).value,
    hairStyle: gender === 'female' ? rng.pick([1, 2, 4, 0]) : rng.pick([0, 1, 2, 3, 5]),
    hairColor: rng.pick(PORTRAIT_OPTIONS.hairColors).value,
    eyeColor: rng.pick(PORTRAIT_OPTIONS.eyeColors).value,
    robeStyle: rng.int(0, PORTRAIT_OPTIONS.robeStyles.length - 1),
    robeColor: rng.pick(PORTRAIT_OPTIONS.robeColors).value,
    accessory: rng.int(0, PORTRAIT_OPTIONS.accessories.length - 1),
  };
}

export function generateNpcPortrait(
  seed: number,
  gender: 'male' | 'female',
  path: PathId,
  alignment: Alignment,
): PortraitConfig {
  const rng = new SeededRNG(seed ^ 0x4b771a);
  const p = randomPortrait(gender, rng.getState());
  if (rng.chance(0.65) && PATH_ROBE_COLOR[path]) {
    p.robeColor = PATH_ROBE_COLOR[path]!;
  }
  if (alignment === 'demonic' && rng.chance(0.45)) {
    p.eyeColor = '#b83c35';
    p.accessory = rng.pick([3, 5, 1]);
  }
  if (gender === 'female') {
    p.artId = alignment === 'demonic' || path === 'blood' || path === 'venom'
      ? (rng.chance(0.75) ? 'f_demonic' : 'f_jade')
      : (rng.chance(0.75) ? 'f_jade' : 'f_demonic');
  } else if (alignment === 'demonic') {
    p.artId = rng.chance(0.7) ? 'm_demonic' : rng.pick(['m_elder', 'm_noble']);
  } else if (path === 'alchemy' || path === 'wisdom' || path === 'formation') {
    p.artId = rng.chance(0.65) ? 'm_scholar' : rng.pick(['m_elder', 'm_noble']);
  } else if (path === 'sword' || path === 'thunder') {
    p.artId = rng.chance(0.65) ? 'm_sword' : 'm_jade';
  } else {
    p.artId = rng.pick(['m_jade', 'm_noble', 'm_elder', 'm_sword', 'm_scholar']);
  }
  return p;
}
