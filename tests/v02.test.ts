import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { migrateState, SAVE_VERSION } from '../src/core/save';
import { REGIONS } from '../src/data/regions';

describe('Lotus v0.2.0 Systems (Portraits, 9 Regions, Difficulty, Activities, Tutorial, Save v2)', () => {
  it('generates all 9 macro-regions on the 144×144 procedural world', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Mapper',
      gender: 'female',
      backgroundId: 'village_orphan',
      spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel',
      primaryPath: 'sword',
      seedLabel: 'REGIONS-9',
    });

    expect(REGIONS.length).toBe(9);
    const seen = new Set(engine.currentState.tiles.map((t) => t.region));
    expect(seen.size).toBe(9);
  });

  it('migrates a v1 save cleanly to SAVE_VERSION 2', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'OldSave',
      gender: 'male',
      backgroundId: 'fallen_clan',
      spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel',
      primaryPath: 'sword',
      seedLabel: 'MIG-1',
    });
    const legacy = JSON.parse(JSON.stringify(engine.currentState)) as Record<string, unknown>;
    legacy['version'] = 1;
    delete (legacy['player'] as Record<string, unknown>)['portrait'];
    delete (legacy['player'] as Record<string, unknown>)['difficulty'];
    delete legacy['activeDelve'];

    const migrated = migrateState(legacy, 1);
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.player.portrait).toBeDefined();
    expect(migrated.player.difficulty).toBe('unforgiving');
    expect(migrated.activeDelve).toBeNull();
  });

  it('supports tutorial progression, ruin delves, dao study, and ambush scheme', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Novice',
      gender: 'male',
      backgroundId: 'village_orphan',
      spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel',
      primaryPath: 'alchemy',
      seedLabel: 'TUT-ACT',
    });

    expect(engine.currentState.player.tutorialDone).toBe(false);
    for (let i = 0; i < 7; i++) engine.advanceTutorial();
    expect(engine.currentState.player.tutorialDone).toBe(true);

    // Delve push + extract
    engine.activityStartDelve();
    expect(engine.currentState.activeDelve?.active).toBe(true);
    engine.activityDelvePush();
    if (!engine.currentState.activeCombat) {
      engine.activityDelveExtract();
      expect(engine.currentState.activeDelve).toBeNull();
    }

    // Study Dao path
    const daoBefore = engine.currentState.player.daoPoints;
    engine.activityStudyPath('wisdom');
    expect(engine.currentState.player.daoPoints).toBeGreaterThan(daoBefore);

    // Ambush preparation scheme
    engine.currentState.player.spiritStones = 100;
    const sch = engine.activityScheme('ambush_prep');
    expect(sch.ok).toBe(true);
    expect(engine.currentState.player.ambushBonusNextCombat).toBe(true);
  });
});
