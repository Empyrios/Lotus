import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/core/gameState';
import { findPath } from '../src/systems/pathfinding';
import { exportSaveJson, importSaveJson, validateGameState } from '../src/core/save';

describe('World Generation, Living World Simulation & Save System', () => {
  it('generates deterministic seeded worlds with POIs and persistent NPCs', () => {
    const e1 = new GameEngine();
    const e2 = new GameEngine();
    e1.newGame({
      name: 'A',
      gender: 'male',
      backgroundId: 'village_orphan',
      spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel',
      primaryPath: 'alchemy',
      seedLabel: 'SEED-ALPHA',
    });
    e2.newGame({
      name: 'A',
      gender: 'male',
      backgroundId: 'village_orphan',
      spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel',
      primaryPath: 'alchemy',
      seedLabel: 'SEED-ALPHA',
    });

    expect(e1.currentState.pois.length).toBe(e2.currentState.pois.length);
    expect(e1.currentState.pois.length).toBeGreaterThanOrEqual(80);
    expect(e1.currentState.mapWidth).toBe(144);
    expect(e1.currentState.mapHeight).toBe(144);
    expect(e1.currentState.npcs.length).toBe(72);
    expect(e1.currentState.npcs[0]?.name).toBe(e2.currentState.npcs[0]?.name);
  });

  it('simulates NPC progression, breakthroughs, and history over multi-year jumps', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Sleeper',
      gender: 'female',
      backgroundId: 'scribe_scholar',
      spiritRootId: 'dual_spirit_root',
      constitutionId: 'clear_mind',
      primaryPath: 'wisdom',
      seedLabel: 'SIM-YEARS',
    });

    const initialHistory = engine.currentState.history.length;
    for (let i = 0; i < 6; i++) {
      engine.advanceTime(180);
    }

    expect(engine.currentState.day).toBe(1080);
    expect(engine.currentState.history.length).toBeGreaterThan(initialHistory);
  });

  it('finds valid A* paths across walkable tiles', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Walker',
      gender: 'male',
      backgroundId: 'village_orphan',
      spiritRootId: 'earth_three_root',
      constitutionId: 'ordinary_vessel',
      primaryPath: 'sword',
      seedLabel: 'PATH-1',
    });
    const s = engine.currentState;
    const targetPoi = s.pois.find((p) => p.id !== s.pois[0]?.id && p.region === s.player.region)!;
    const path = findPath(
      s.tiles,
      { x: s.player.x, y: s.player.y },
      { x: targetPoi.x, y: targetPoi.y },
      { canFly: false, primaryPath: 'sword' },
      s.mapWidth,
      s.mapHeight,
    );
    expect(path.length).toBeGreaterThan(0);
    expect(path[path.length - 1]).toEqual({ x: targetPoi.x, y: targetPoi.y });
  });

  it('exports, imports, and validates versioned save files', () => {
    const engine = new GameEngine();
    engine.newGame({
      name: 'Archivist',
      gender: 'female',
      backgroundId: 'scribe_scholar',
      spiritRootId: 'silent_mirror_root',
      constitutionId: 'clear_mind',
      primaryPath: 'wisdom',
      seedLabel: 'SAVE-TEST',
    });
    engine.meditate(15, 'balanced');
    const json = exportSaveJson(engine.currentState);
    const restored = importSaveJson(json);
    expect(validateGameState(restored)).toBe(true);
    expect(restored.player.name).toBe('Archivist');
    expect(restored.day).toBe(15);
  });
});
