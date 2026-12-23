import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { findPathInfinite } from '../src/systems/pathfinding';
import { exportSaveJson, importSaveJson, validateGameState } from '../src/core/save';
import { getOrGenerateTile } from '../src/systems/worldChunks';

describe('Infinite Chunk World, Living World Simulation & Save System', () => {
  it('generates deterministic near-infinite chunks across negative and distant coordinates', () => {
    const e1 = new GameEngine();
    const e2 = new GameEngine();
    e1.newGame({
      name: 'A', gender: 'male', backgroundId: 'village_orphan', spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'alchemy', seedLabel: 'INF-ALPHA',
    });
    e2.newGame({
      name: 'A', gender: 'male', backgroundId: 'village_orphan', spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'alchemy', seedLabel: 'INF-ALPHA',
    });

    const farA = getOrGenerateTile(e1.currentState, -120, 215);
    const farB = getOrGenerateTile(e2.currentState, -120, 215);
    expect(farA.terrain).toBe(farB.terrain);
    expect(farA.region).toBe(farB.region);
    expect(e1.currentState.npcs.length).toBeGreaterThanOrEqual(72);
    expect(e1.currentState.npcs[0]?.name).toBe(e2.currentState.npcs[0]?.name);
  });

  it('simulates NPC progression, breakthroughs, and history over multi-year jumps', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Sleeper', gender: 'female', backgroundId: 'scribe_scholar', spiritRootId: 'dual_spirit_root',
      constitutionId: 'clear_mind', primaryPath: 'wisdom', seedLabel: 'SIM-YEARS',
    });

    const initialHistory = engine.currentState.history.length;
    for (let i = 0; i < 6; i++) {
      engine.advanceTime(180);
    }

    expect(engine.currentState.day).toBe(1080);
    expect(engine.currentState.history.length).toBeGreaterThan(initialHistory);
  });

  it('pathfinds smoothly across infinite chunk boundaries including negative coords', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Walker', gender: 'male', backgroundId: 'village_orphan', spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel', primaryPath: 'sword', seedLabel: 'PATH-INF',
    });
    const path = findPathInfinite(
      engine.currentState,
      { x: 0, y: 0 },
      { x: -3, y: 2 },
      { canFly: true, primaryPath: 'sword' },
    );
    expect(path.length).toBeGreaterThan(0);
    expect(path[path.length - 1]).toEqual({ x: -3, y: 2 });
  });

  it('exports, imports, and validates versioned v3 chunk saves', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Archivist', gender: 'female', backgroundId: 'scribe_scholar', spiritRootId: 'silent_mirror_root',
      constitutionId: 'clear_mind', primaryPath: 'wisdom', seedLabel: 'SAVE-TEST',
    });
    engine.meditate(15, 'balanced');
    const json = exportSaveJson(engine.currentState);
    const restored = importSaveJson(json);
    expect(validateGameState(restored)).toBe(true);
    expect(restored.player.name).toBe('Archivist');
    expect(restored.day).toBe(15);
  });
});
