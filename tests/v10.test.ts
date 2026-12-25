import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { DAO_GOALS } from '../src/data/goals';
import { claimGoalReward, getActiveGoal, getUnlockedDockTabs } from '../src/systems/goals';
import { getOrGenerateTile } from '../src/systems/worldChunks';

describe('Lotus v1.0.0 Systems (Progressive Unlocks, Dao Goals, Dry NPC Spawns)', () => {
  it('starts fresh players with a focused core dock and unlocks tabs progressively', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'NewWalker', gender: 'male', backgroundId: 'village_orphan', spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'V10-PROG',
    });

    const initial = getUnlockedDockTabs(engine.currentState);
    expect(initial.has('explore')).toBe(true);
    expect(initial.has('cultivation')).toBe(true);
    expect(initial.has('inventory')).toBe(true);
    expect(initial.has('activities')).toBe(false);
    expect(initial.has('market')).toBe(false);

    engine.advanceTutorial(); // step 1
    expect(getUnlockedDockTabs(engine.currentState).has('activities')).toBe(true);
    engine.advanceTutorial(); // step 2
    expect(getUnlockedDockTabs(engine.currentState).has('map')).toBe(true);
    engine.advanceTutorial(); // step 3
    expect(getUnlockedDockTabs(engine.currentState).has('npcs')).toBe(true);
    engine.advanceTutorial(); // step 4
    expect(getUnlockedDockTabs(engine.currentState).has('market')).toBe(true);
    expect(getUnlockedDockTabs(engine.currentState).has('sect')).toBe(true);

    engine.advanceTutorial(); // step 5 -> complete + all unlocked
    expect(engine.currentState.player.tutorialDone).toBe(true);
    expect(getUnlockedDockTabs(engine.currentState).has('journal')).toBe(true);
  });

  it('tracks Dao Goals and prevents double-claiming rewards', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'GoalSeeker', gender: 'female', backgroundId: 'village_orphan', spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'V10-GOALS',
    });
    expect(DAO_GOALS.length).toBeGreaterThanOrEqual(10);

    // Clear starting pill to verify first incomplete goal is 'first_steps'
    engine.currentState.player.inventory = [];
    const active = getActiveGoal(engine.currentState);
    expect(active?.def.id).toBe('first_steps');
    expect(claimGoalReward(engine.currentState, 'first_steps').ok).toBe(false);

    engine.currentState.day = 2;
    const stonesBefore = engine.currentState.player.spiritStones;
    const r1 = claimGoalReward(engine.currentState, 'first_steps');
    expect(r1.ok).toBe(true);
    expect(engine.currentState.player.spiritStones).toBeGreaterThan(stonesBefore);

    const r2 = claimGoalReward(engine.currentState, 'first_steps');
    expect(r2.ok).toBe(false);
  });

  it('never spawns initial NPCs on water tiles', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'LandCheck', gender: 'male', backgroundId: 'village_orphan', spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'V10-DRY',
    });
    const waterNpcs = engine.currentState.npcs.filter(
      (n) => getOrGenerateTile(engine.currentState, n.x, n.y).terrain === 'water',
    );
    expect(waterNpcs.length).toBe(0);
  });
});
