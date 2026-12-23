import { SeededRNG } from '../core/rng';
import type { Alignment, PathId, PortraitConfig } from '../core/types';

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

export function defaultPortraitForBackground(
  bgId: string,
  gender: 'male' | 'female',
  path: PathId,
): PortraitConfig {
  const rng = new SeededRNG(`${bgId}_${gender}_${path}`);
  return {
    skinTone: '#e6c6a8',
    hairStyle: gender === 'female' ? (rng.chance(0.5) ? 4 : 1) : (bgId === 'ash_scavenger' ? 3 : 0),
    hairColor: bgId === 'reincarnated_remnant' ? '#dce3ea' : '#1a1b20',
    eyeColor: path === 'blood' ? '#b83c35' : path === 'wisdom' ? '#589ad1' : '#3da882',
    robeStyle: bgId === 'caravan_guard' ? 3 : bgId === 'debt_collector' ? 4 : bgId === 'scribe_scholar' ? 2 : 0,
    robeColor: PATH_ROBE_COLOR[path] ?? '#2e594c',
    accessory: bgId === 'ash_scavenger' ? 3 : bgId === 'debt_collector' ? 5 : 1,
  };
}

export function randomPortrait(gender: 'male' | 'female', seed?: number | string): PortraitConfig {
  const rng = new SeededRNG(seed ?? `${Date.now()}_${Math.random()}`);
  return {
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
  return p;
}
