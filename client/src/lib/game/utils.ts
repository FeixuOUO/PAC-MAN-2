import { Position, TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from './types';

export function pixelToTile(x: number, y: number): Position {
  return {
    x: Math.floor(x / TILE_SIZE),
    y: Math.floor(y / TILE_SIZE)
  };
}

export function tileToPixel(x: number, y: number): Position {
  return {
    x: x * TILE_SIZE + TILE_SIZE / 2,
    y: y * TILE_SIZE + TILE_SIZE / 2
  };
}

export function wrapPosition(pos: Position): Position {
  let { x, y } = pos;
  
  // Horizontal wrapping
  if (x < 0) {
    x = MAP_WIDTH - 1;
  } else if (x >= MAP_WIDTH) {
    x = 0;
  }
  
  // Vertical wrapping
  if (y < 0) {
    y = MAP_HEIGHT - 1;
  } else if (y >= MAP_HEIGHT) {
    y = 0;
  }
  
  return { x, y };
}

export function distance(pos1: Position, pos2: Position): number {
  const dx = pos1.x - pos2.x;
  const dy = pos1.y - pos2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function manhattanDistance(pos1: Position, pos2: Position): number {
  return Math.abs(pos1.x - pos2.x) + Math.abs(pos1.y - pos2.y);
}

export function getDirection(from: Position, to: Position): Position {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  
  if (Math.abs(dx) > Math.abs(dy)) {
    return { x: dx > 0 ? 1 : -1, y: 0 };
  } else {
    return { x: 0, y: dy > 0 ? 1 : -1 };
  }
}

export function isValidPosition(map: number[][], pos: Position): boolean {
  if (pos.x < 0 || pos.x >= MAP_WIDTH || pos.y < 0 || pos.y >= MAP_HEIGHT) {
    return false;
  }
  return map[pos.y][pos.x] !== 1; // 1 = wall
}
