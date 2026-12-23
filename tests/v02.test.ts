import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { migrateState, SAVE_VERSION } from '../src/core/save';
import { PAINTED_PORTRAITS, resolvePortraitArtId } from '../src/data/portraits';
import { REGIONS } from '../src/data/regions';
import { evaluateBreakthrough } from '../src/systems/cultivation';
import { getOrGenerateTile } from '../src/systems/worldChunks';

describe('Lotus v0.3.0 Systems (Infinite World, Catalysts, Lethal Combat, Schemes, Save v3)', () => {
  it('generates all 9 macro-regions across distant streaming coordinates', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Mapper', gender: 'female', backgroundId: 'village_orphan', spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'REGIONS-INF',
    });

    expect(REGIONS.length).toBe(9);
    const seen = new Set<string>();
    for (let y = -300; y <= 300; y += 30) {
      for (let x = -300; x <= 300; x += 30) {
        seen.add(getOrGenerateTile(engine.currentState, x, y).region);
      }
    }
    expect(seen.size).toBe(9);
  });

  it('migrates a v1 save cleanly to SAVE_VERSION 3', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'OldSave', gender: 'male', backgroundId: 'fallen_clan', spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'MIG-3',
    });
    const legacy = JSON.parse(JSON.stringify(engine.currentState)) as Record<string, unknown>;
    legacy['version'] = 1;
    delete (legacy['player'] as Record<string, unknown>)['portrait'];
    delete (legacy['player'] as Record<string, unknown>)['difficulty'];
    delete (legacy['player'] as Record<string, unknown>)['bountyLevel'];
    delete legacy['activeDelve'];
    delete legacy['chunks'];

    const migrated = migrateState(legacy, 1);
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.player.portrait).toBeDefined();
    expect(migrated.player.difficulty).toBe('unforgiving');
    expect(migrated.player.bountyLevel).toBe(0);
    expect(migrated.activeDelve).toBeNull();
    expect(migrated.chunks).toBeDefined();
  });

  it('enforces breakthrough catalyst pills on Unforgiving mode', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Climber', gender: 'male', backgroundId: 'village_orphan', spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'CAT-1',
    });
    const p = engine.currentState.player;
    p.substage = 3;
    p.qiProgress = 100;
    p.daoPoints = 50;
    p.spiritStones = 200;
    p.inventory = [];
    const bt = evaluateBreakthrough(p);
    expect(bt.ready).toBe(false);
    expect(bt.catalystItemId).toBe('qi_pill_minor');
  });

  it('supports tutorial progression, ruin delves, dao study, and Reverend Insanity schemes', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Schemer', gender: 'male', backgroundId: 'debt_collector', spiritRootId: 'silent_mirror_root',
      constitutionId: 'clear_mind', primaryPath: 'wisdom', seedLabel: 'SCHEME-1',
    });

    expect(engine.currentState.player.tutorialDone).toBe(false);
    for (let i = 0; i < 7; i++) engine.advanceTutorial();
    expect(engine.currentState.player.tutorialDone).toBe(true);

    const npc = engine.currentState.npcs[0]!;
    engine.schemeInvestigate(npc.id);
    engine.currentState.player.spiritStones = 500;
    expect(engine.schemeCraftDoll().ok).toBe(true);
    expect(engine.currentState.player.inventory.some((i) => i.itemId === 'substitute_doll')).toBe(true);

    const daoBefore = engine.currentState.player.daoPoints;
    engine.activityStudyPath('wisdom');
    expect(engine.currentState.player.daoPoints).toBeGreaterThan(daoBefore);
  });

  it('resolves painted portraits for explicit artId and legacy saves', () => {
    expect(PAINTED_PORTRAITS.length).toBeGreaterThanOrEqual(8);
    const engine = new GameEngine();
    engine.newGame({
      name: 'ArtCheck', gender: 'female', backgroundId: 'village_orphan', spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'ART-1',
    });
    const p = engine.currentState.player.portrait;
    expect(resolvePortraitArtId(p, { gender: 'female', path: 'sword' })).toBe('f_jade');
    expect(resolvePortraitArtId({ ...p, artId: 'm_demonic' }, { gender: 'male', path: 'blood' })).toBe('m_demonic');
    expect(resolvePortraitArtId({ ...p, artId: undefined }, { gender: 'male', path: 'blood', alignment: 'demonic' })).toBe('m_demonic');
    expect(resolvePortraitArtId({ ...p, artId: 'nonexistent' }, { gender: 'male', path: 'alchemy' })).toBe('m_scholar');
  });
});
