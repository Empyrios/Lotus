import type { GameState, PathId, TerrainType, WorldTile } from '../core/types';
import { getOrGenerateTile } from './worldChunks';

export interface GridPoint {
  x: number;
  y: number;
}

export interface TraversalOptions {
  canFly: boolean;
  primaryPath?: PathId;
  secondaryPath?: PathId | null;
}

export function getTerrainMoveCost(terrain: TerrainType, opts: TraversalOptions): number {
  const hasSpace = opts.primaryPath === 'space' || opts.secondaryPath === 'space';
  const hasTide = opts.primaryPath === 'tide' || opts.secondaryPath === 'tide';
  const hasSword = opts.primaryPath === 'sword' || opts.secondaryPath === 'sword';
  const hasBody = opts.primaryPath === 'iron_body' || opts.secondaryPath === 'iron_body';

  if (opts.canFly) {
    return hasSpace ? 0.6 : hasSword ? 0.8 : 1.0;
  }

  switch (terrain) {
    case 'plains':
    case 'spirit_vein':
    case 'ruins':
      return 1.0;
    case 'forest':
    case 'desert':
    case 'snow':
      return 1.35;
    case 'swamp':
    case 'volcanic':
      return hasBody ? 1.3 : 1.8;
    case 'forbidden_zone':
      return hasBody ? 2.0 : 2.8;
    case 'water':
      return hasTide ? 1.5 : Infinity;
    case 'mountain':
      return hasSword ? 2.2 : Infinity;
  }
}

export function isWalkableTile(tile: WorldTile, opts: TraversalOptions): boolean {
  return Number.isFinite(getTerrainMoveCost(tile.terrain, opts));
}

const DIRS: readonly GridPoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 1, y: 1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
];

/**
 * Infinite-world A* pathfinding across streamed chunks (works for negative & arbitrarily large coordinates).
 */
export function findPathInfinite(
  state: GameState,
  start: GridPoint,
  goal: GridPoint,
  opts: TraversalOptions,
  maxNodes = 1200,
): GridPoint[] {
  if (start.x === goal.x && start.y === goal.y) return [];
  const goalTile = getOrGenerateTile(state, goal.x, goal.y);
  if (!isWalkableTile(goalTile, opts)) return [];

  const key = (x: number, y: number) => `${x},${y}`;
  const startKey = key(start.x, start.y);
  const goalKey = key(goal.x, goal.y);

  const open: GridPoint[] = [start];
  const openSet = new Set<string>([startKey]);
  const cameFrom = new Map<string, GridPoint>();
  const gScore = new Map<string, number>([[startKey, 0]]);
  const fScore = new Map<string, number>([[startKey, Math.hypot(goal.x - start.x, goal.y - start.y)]]);

  let expanded = 0;

  while (open.length > 0 && expanded < maxNodes) {
    let bestIdx = 0;
    let bestPt = open[0]!;
    let bestF = fScore.get(key(bestPt.x, bestPt.y)) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const pt = open[i]!;
      const f = fScore.get(key(pt.x, pt.y)) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestPt = pt;
        bestIdx = i;
      }
    }

    open.splice(bestIdx, 1);
    const ck = key(bestPt.x, bestPt.y);
    openSet.delete(ck);
    expanded += 1;

    if (ck === goalKey) {
      const path: GridPoint[] = [];
      let curr: GridPoint | undefined = bestPt;
      while (curr && (curr.x !== start.x || curr.y !== start.y)) {
        path.push(curr);
        curr = cameFrom.get(key(curr.x, curr.y));
      }
      path.reverse();
      return path;
    }

    const cg = gScore.get(ck) ?? Infinity;
    for (const d of DIRS) {
      const nx = bestPt.x + d.x;
      const ny = bestPt.y + d.y;
      if (Math.hypot(nx - start.x, ny - start.y) > 48) continue;
      const tile = getOrGenerateTile(state, nx, ny);
      const cost = getTerrainMoveCost(tile.terrain, opts);
      if (!Number.isFinite(cost)) continue;
      const nk = key(nx, ny);
      const tentative = cg + cost * (d.x !== 0 && d.y !== 0 ? 1.414 : 1);
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, bestPt);
        gScore.set(nk, tentative);
        fScore.set(nk, tentative + Math.hypot(goal.x - nx, goal.y - ny));
        if (!openSet.has(nk)) {
          open.push({ x: nx, y: ny });
          openSet.add(nk);
        }
      }
    }
  }

  return [];
}
