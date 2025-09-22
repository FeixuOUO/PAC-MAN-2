export type GameState = 'ready' | 'playing' | 'paused' | 'gameOver' | 'levelComplete';

export type GhostMode = 'scatter' | 'chase' | 'frightened';

export type GhostType = 'blinky' | 'pinky' | 'inky' | 'clyde';

export interface Position {
  x: number;
  y: number;
}

export interface GameCallbacks {
  onScoreUpdate: (score: number) => void;
  onLivesUpdate: (lives: number) => void;
  onLevelUpdate: (level: number) => void;
  onHighScoreUpdate: (highScore: number) => void;
  onGameStateUpdate: (state: GameState) => void;
}

export interface Tile {
  type: 'wall' | 'empty' | 'pellet' | 'powerPellet' | 'ghostHouse' | 'tunnel';
  x: number;
  y: number;
}

export const TILE_SIZE = 20;
export const MAP_WIDTH = 40;
export const MAP_HEIGHT = 30;
