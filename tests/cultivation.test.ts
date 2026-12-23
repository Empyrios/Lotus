import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { evaluateBreakthrough } from '../src/systems/cultivation';
import { SeededRNG } from '../src/core/rng';
import { performMeditation } from '../src/systems/cultivation';

describe('Cultivation & Progression', () => {
  it('meditation increases Qi progress, Dao insight, and advances world time', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Test Wanderer',
      gender: 'male',
      backgroundId: 'village_orphan',
      spiritRootId: 'dual_spirit_root',
      constitutionId: 'ordinary_vessel',
      primaryPath: 'sword',
      seedLabel: 'CULT-TEST-1',
    });

    const beforeQi = engine.currentState.player.qiProgress;
    const beforeDay = engine.currentState.day;
    engine.meditate(30, 'balanced');

    expect(engine.currentState.day).toBe(beforeDay + 30);
    expect(engine.currentState.player.qiProgress).toBeGreaterThan(beforeQi);
    expect(engine.currentState.player.daoPoints).toBeGreaterThan(4);
  });

  it('can trigger Qi deviation when pushing unstable seclusion', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Reckless Cultivator',
      gender: 'female',
      backgroundId: 'ash_scavenger',
      spiritRootId: 'broken_meridian',
      constitutionId: 'ember_veins',
      primaryPath: 'blood',
      seedLabel: 'DEV-TEST',
    });
    engine.currentState.player.stability = 5;
    let triggered = false;
    const rng = new SeededRNG(42);
    for (let i = 0; i < 15; i++) {
      const r = performMeditation(engine.currentState, 30, rng, 'push');
      if (r.deviationTriggered) triggered = true;
    }
    expect(triggered).toBe(true);
  });

  it('evaluates breakthrough requirements and advances substage/realm', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Climber',
      gender: 'male',
      backgroundId: 'sect_outer',
      spiritRootId: 'jade_lotus_root',
      constitutionId: 'clear_mind',
      primaryPath: 'formation',
      seedLabel: 'BREAK-TEST',
    });

    const p = engine.currentState.player;
    p.qiProgress = 100;
    p.foundation = 100;
    p.stability = 100;
    const check = evaluateBreakthrough(p);
    expect(check.ready).toBe(true);
    expect(check.isMajor).toBe(false);

    // Push to peak mortal and check catalyst requirement on Unforgiving mode
    p.substage = 3;
    p.daoPoints = 20;
    p.spiritStones = 100;
    const major = evaluateBreakthrough(p);
    expect(major.ready).toBe(true);
    expect(major.isMajor).toBe(true);
    expect(major.catalystItemId).toBe('qi_pill_minor');
    expect(major.requiresTribulation).toBe(false);
  });
});
