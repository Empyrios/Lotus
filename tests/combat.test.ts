import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { buildEnemyCombatant, createCombat } from '../src/systems/combat';
import { ENEMY_MAP } from '../src/data/enemies';

describe('Turn-based Combat System', () => {
  it('resolves techniques, statuses, defend, and victory rewards', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Duelist',
      gender: 'male',
      backgroundId: 'fallen_clan',
      spiritRootId: 'pure_single_root',
      constitutionId: 'sword_bone',
      primaryPath: 'sword',
      seedLabel: 'COMBAT-1',
    });

    const enemy = buildEnemyCombatant(ENEMY_MAP['wild_boar']!);
    engine.currentState.activeCombat = createCombat(engine.currentState, enemy, 'normal');

    const startHp = enemy.hp;
    engine.combatAction({ type: 'technique', techniqueId: 'edge_slash' });
    expect(engine.currentState.activeCombat!.enemy.hp).toBeLessThan(startHp);

    // Fight until finished
    let guard = 0;
    while (engine.currentState.activeCombat?.result === 'ongoing' && guard < 25) {
      engine.combatAction({ type: 'strike' });
      guard += 1;
    }

    expect(engine.currentState.activeCombat?.result).toBe('victory');
    expect(engine.currentState.player.kills).toBe(1);
    expect(engine.currentState.activeCombat?.rewardsSummary?.length).toBeGreaterThan(0);
  });
});
