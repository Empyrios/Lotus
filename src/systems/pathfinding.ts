import type { PathId, TerrainType, WorldTile } from '../core/types';
import { getTile, MAP_HEIGHT, MAP_WIDTH } from './worldGen';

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
 * A* grid pathfinding supporting 8-directional movement, terrain cost modifiers,
 * and realm/path traversal unlocks.
 */
export function findPath(
  tiles: readonly WorldTile[],
  start: GridPoint,
  goal: GridPoint,
  opts: TraversalOptions,
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
  maxNodes = 2600,
): GridPoint[] {
  if (start.x === goal.x && start.y === goal.y) return [];
  const goalTile = getTile(tiles, goal.x, goal.y, width, height);
  if (!goalTile || !isWalkableTile(goalTile, opts)) return [];

  const key = (x: number, y: number) => y * width + x;
  const startKey = key(start.x, start.y);
  const goalKey = key(goal.x, goal.y);

  const open: number[] = [startKey];
  const openSet = new Set<number>([startKey]);
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startKey, 0]]);
  const fScore = new Map<number, number>([
    [startKey, Math.hypot(goal.x - start.x, goal.y - start.y)],
  ]);

  let expanded = 0;

  while (open.length > 0 && expanded < maxNodes) {
    // Pick lowest fScore node
    let bestIdx = 0;
    let bestKey = open[0]!;
    let bestF = fScore.get(bestKey) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const k = open[i]!;
      const f = fScore.get(k) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestKey = k;
        bestIdx = i;
      }
    }

    open.splice(bestIdx, 1);
    openSet.delete(bestKey);
    expanded += 1;

    if (bestKey === goalKey) {
      const path: GridPoint[] = [];
      let curr: number | undefined = bestKey;
      while (curr !== undefined && curr !== startKey) {
        path.push({ x: curr % width, y: Math.floor(curr / width) });
        curr = cameFrom.get(curr);
      }
      path.reverse();
      return path;
    }

    const cx = bestKey % width;
    const cy = Math.floor(bestKey / width);
    const cg = gScore.get(bestKey) ?? Infinity;

    for (const d of DIRS) {
      const nx = cx + d.x;
      const ny = cy + d.y;
      const tile = getTile(tiles, nx, ny, width, height);
      if (!tile) continue;
      const cost = getTerrainMoveCost(tile.terrain, opts);
      if (!Number.isFinite(cost)) continue;

      const diagMult = d.x !== 0 && d.y !== 0 ? 1.414 : 1;
      const nk = key(nx, ny);
      const tentative = cg + cost * diagMult;
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, bestKey);
        gScore.set(nk, tentative);
        fScore.set(nk, tentative + Math.hypot(goal.x - nx, goal.y - ny));
        if (!openSet.has(nk)) {
          open.push(nk);
          openSet.add(nk);
        }
      }
    }
  }

  return [];
}
