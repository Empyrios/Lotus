import type { GameState } from '../core/types';
import { getRealmDef } from './realms';

export interface DaoGoalDef {
  id: string;
  chapter: 1 | 2 | 3;
  title: string;
  description: string;
  hint: string;
  rewardStones: number;
  rewardDao: number;
  rewardItemId?: string;
  check: (s: GameState) => boolean;
}

export const CHAPTER_TITLES: Record<1 | 2 | 3, string> = {
  1: 'Ch. I · Mortal Dust',
  2: 'Ch. II · Walking the Path',
  3: 'Ch. III · Defying Heaven',
};

export const DAO_GOALS: readonly DaoGoalDef[] = [
  // ── Chapter I: Mortal Dust ──
  {
    id: 'first_steps',
    chapter: 1,
    title: 'Leave the Threshold',
    description: 'Step beyond Pine-Mist Village onto the open continent.',
    hint: 'Click or tap any nearby green tile, or press WASD.',
    rewardStones: 25,
    rewardDao: 2,
    check: (s) => Math.hypot(s.player.x, s.player.y) >= 2 || s.day >= 1,
  },
  {
    id: 'first_seclusion',
    chapter: 1,
    title: 'Gather First Breath',
    description: 'Meditate in seclusion to reach 35% Qi progress (or advance a substage).',
    hint: 'Open Cultivate (C) and meditate for 10 Days or 1 Month.',
    rewardStones: 30,
    rewardDao: 3,
    rewardItemId: 'healing_salve',
    check: (s) => s.player.qiProgress >= 35 || s.player.substage > 0 || getRealmDef(s.player.realm).index >= 1,
  },
  {
    id: 'first_clash',
    chapter: 1,
    title: 'Test the World’s Edge',
    description: 'Win 1 battle or resolve 1 encounter across the continent.',
    hint: 'Press Explore (E) or hunt in Activities.',
    rewardStones: 45,
    rewardDao: 4,
    check: (s) => s.player.kills >= 1 || s.player.completedEncounters.length >= 1,
  },
  {
    id: 'acquire_catalyst',
    chapter: 1,
    title: 'Secure a Breakthrough Catalyst',
    description: 'Acquire a Minor Qi Pill before attempting Qi Awakening.',
    hint: 'Buy at a Market, loot ruins, or craft via Alchemy.',
    rewardStones: 50,
    rewardDao: 5,
    check: (s) =>
      getRealmDef(s.player.realm).index >= 1 ||
      s.player.inventory.some((i) => i.itemId === 'qi_pill_minor' && i.qty > 0),
  },

  // ── Chapter II: Walking the Path ──
  {
    id: 'enter_qi_awakening',
    chapter: 2,
    title: 'Open the Spirit Aperture',
    description: 'Break through from Mortal dust into the Qi Awakening realm.',
    hint: 'Reach Peak Mortal (100% Qi), gather required Dao & catalyst, then break through.',
    rewardStones: 90,
    rewardDao: 8,
    check: (s) => getRealmDef(s.player.realm).index >= 1,
  },
  {
    id: 'scheme_or_ally',
    chapter: 2,
    title: 'Threads of Favor & Leverage',
    description: 'Investigate, poison, or blackmail a cultivator — or earn +20 Affinity.',
    hint: 'Click any NPC on the map or inside the NPCs directory.',
    rewardStones: 80,
    rewardDao: 8,
    check: (s) =>
      s.player.poisonedNpcIds.length > 0 ||
      s.player.blackmailNpcIds.length > 0 ||
      s.npcs.some((n) => (n.relationships['player']?.affinity ?? 0) >= 20),
  },
  {
    id: 'sect_or_rogue',
    chapter: 2,
    title: 'Choose Your Standing',
    description: 'Join a cultivation sect or master 5+ techniques as a lone walker.',
    hint: 'Open Sect to pledge yourself, or study manuals in Bag & Arts.',
    rewardStones: 120,
    rewardDao: 10,
    check: (s) => !!s.player.factionId || s.player.knownTechniques.length >= 5,
  },

  // ── Chapter III: Defying Heaven ──
  {
    id: 'spirit_sea_ascension',
    chapter: 3,
    title: 'Carve the Spirit Sea',
    description: 'Ascend to the Spirit Sea realm and command flight across regions.',
    hint: 'Delve ancient ruins and secure earth-grade pills.',
    rewardStones: 300,
    rewardDao: 20,
    rewardItemId: 'substitute_doll',
    check: (s) => getRealmDef(s.player.realm).index >= 3,
  },
  {
    id: 'survive_tribulation',
    chapter: 3,
    title: 'Defy the Lightning Eye',
    description: 'Survive Heavenly Tribulation and condense your Core.',
    hint: 'Prepare healing pills, ward artifacts, and guard during heavy lightning intents.',
    rewardStones: 600,
    rewardDao: 35,
    check: (s) => getRealmDef(s.player.realm).index >= 4,
  },
  {
    id: 'immortal_grotto',
    chapter: 3,
    title: 'Birth an Inner World',
    description: 'Reach Grotto Immortal and awaken your personal pocket-world.',
    hint: 'An entire dimension awaits management inside the Cultivate panel.',
    rewardStones: 1500,
    rewardDao: 80,
    check: (s) => s.player.grotto.unlocked,
  },
];
