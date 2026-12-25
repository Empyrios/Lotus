import type { GameState, SaveFile, SaveMeta } from './types';

export const SAVE_VERSION = 3;
export const AUTOSAVE_SLOT = 'autosave';
export const MANUAL_SLOTS = ['slot1', 'slot2', 'slot3'] as const;

const STORAGE_PREFIX = 'lotus_save_v1_';
const META_KEY = 'lotus_save_meta_v1';

type MigrationFn = (state: Record<string, unknown>) => Record<string, unknown>;

const MIGRATIONS: Record<number, MigrationFn> = {
  1: (s) => {
    const defaultPortrait = {
      skinTone: '#e8cbb0',
      hairStyle: 1,
      hairColor: '#1d1c22',
      eyeColor: '#2c3d38',
      robeStyle: 0,
      robeColor: '#36594f',
      accessory: 1,
    };
    const player = (s['player'] as Record<string, unknown>) ?? {};
    const npcs = Array.isArray(s['npcs']) ? (s['npcs'] as Record<string, unknown>[]) : [];
    const weather = { ...((s['weather'] as Record<string, unknown>) ?? {}) };
    weather['golden_steppe'] ??= 'clear';
    weather['bamboo_sea'] ??= 'mist';
    weather['celestial_ruin'] ??= 'storm';
    return {
      ...s,
      version: 2,
      activeDelve: s['activeDelve'] ?? null,
      weather,
      player: {
        ...player,
        portrait: player['portrait'] ?? defaultPortrait,
        difficulty: player['difficulty'] ?? 'unforgiving',
        tutorialStep: typeof player['tutorialStep'] === 'number' ? player['tutorialStep'] : 7,
        tutorialDone: typeof player['tutorialDone'] === 'boolean' ? player['tutorialDone'] : true,
      },
      npcs: npcs.map((n, idx) => ({
        ...n,
        portrait: n['portrait'] ?? {
          ...defaultPortrait,
          hairStyle: idx % 6,
          robeStyle: idx % 5,
          accessory: idx % 6,
        },
      })),
    };
  },
  2: (s) => {
    const player = (s['player'] as Record<string, unknown>) ?? {};
    return {
      ...s,
      version: 3,
      chunks: s['chunks'] ?? {},
      player: {
        ...player,
        bountyLevel: typeof player['bountyLevel'] === 'number' ? player['bountyLevel'] : 0,
        poisonedNpcIds: Array.isArray(player['poisonedNpcIds']) ? player['poisonedNpcIds'] : [],
        blackmailNpcIds: Array.isArray(player['blackmailNpcIds']) ? player['blackmailNpcIds'] : [],
        claimedGoalIds: Array.isArray(player['claimedGoalIds']) ? player['claimedGoalIds'] : [],
        allTabsUnlocked: typeof player['allTabsUnlocked'] === 'boolean' ? player['allTabsUnlocked'] : Boolean(player['tutorialDone']),
      },
    };
  },
};

export function migrateState(raw: unknown, fromVersion: number): GameState {
  let current = raw as Record<string, unknown>;
  let ver = fromVersion;
  while (ver < SAVE_VERSION) {
    const fn = MIGRATIONS[ver];
    if (!fn) {
      throw new Error(`No save migration available from version ${ver} to ${ver + 1}`);
    }
    current = fn(current);
    ver += 1;
  }
  current['version'] = SAVE_VERSION;
  return current as unknown as GameState;
}

export function validateGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<GameState>;
  return (
    typeof s.version === 'number' &&
    typeof s.seed === 'number' &&
    typeof s.day === 'number' &&
    !!s.chunks &&
    typeof s.chunks === 'object' &&
    Array.isArray(s.pois) &&
    Array.isArray(s.npcs) &&
    !!s.player &&
    typeof s.player.name === 'string' &&
    !!s.factions &&
    typeof s.factions === 'object'
  );
}

export function buildSaveFile(state: GameState, slot: string): SaveFile {
  const savedAt = new Date().toISOString();
  const meta: SaveMeta = {
    slot,
    name: state.player.name,
    realm: state.player.realm,
    substage: state.player.substage,
    day: state.day,
    region: state.player.region,
    savedAt,
    version: SAVE_VERSION,
  };
  return { version: SAVE_VERSION, savedAt, meta, state };
}

function getStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function listSaves(storage: Storage | null = getStorage()): SaveMeta[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(META_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SaveMeta[]) : [];
  } catch {
    return [];
  }
}

function writeMeta(meta: SaveMeta, storage: Storage): void {
  const existing = listSaves(storage).filter((m) => m.slot !== meta.slot);
  existing.unshift(meta);
  storage.setItem(META_KEY, JSON.stringify(existing));
}

export function saveToSlot(
  state: GameState,
  slot: string,
  storage: Storage | null = getStorage(),
): SaveMeta | null {
  if (!storage) return null;
  const saveFile = buildSaveFile(state, slot);
  storage.setItem(`${STORAGE_PREFIX}${slot}`, JSON.stringify(saveFile));
  writeMeta(saveFile.meta, storage);
  return saveFile.meta;
}

export function loadFromSlot(
  slot: string,
  storage: Storage | null = getStorage(),
): GameState | null {
  if (!storage) return null;
  const raw = storage.getItem(`${STORAGE_PREFIX}${slot}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveFile>;
    if (typeof parsed.version !== 'number' || !parsed.state) return null;
    const migrated =
      parsed.version < SAVE_VERSION
        ? migrateState(parsed.state, parsed.version)
        : (parsed.state as GameState);
    return validateGameState(migrated) ? migrated : null;
  } catch {
    return null;
  }
}

export function deleteSlot(slot: string, storage: Storage | null = getStorage()): void {
  if (!storage) return;
  storage.removeItem(`${STORAGE_PREFIX}${slot}`);
  const remaining = listSaves(storage).filter((m) => m.slot !== slot);
  storage.setItem(META_KEY, JSON.stringify(remaining));
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(buildSaveFile(state, 'export'), null, 2);
}

export function importSaveJson(json: string): GameState {
  const parsed = JSON.parse(json) as Partial<SaveFile>;
  if (typeof parsed.version !== 'number' || !parsed.state) {
    throw new Error('Invalid Lotus save file format.');
  }
  const migrated =
    parsed.version < SAVE_VERSION
      ? migrateState(parsed.state, parsed.version)
      : (parsed.state as GameState);
  if (!validateGameState(migrated)) {
    throw new Error('Save file failed schema validation.');
  }
  return migrated;
}
