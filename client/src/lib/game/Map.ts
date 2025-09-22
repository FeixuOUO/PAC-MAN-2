import { Tile, MAP_WIDTH, MAP_HEIGHT } from './types';

export class GameMap {
  private map: number[][];
  private pelletCount: number = 0;
  private powerPelletCount: number = 0;

  constructor() {
    this.map = this.generateMap();
    this.countPellets();
  }

  private generateMap(): number[][] {
    // 0 = empty, 1 = wall, 2 = pellet, 3 = power pellet, 4 = ghost house, 5 = tunnel
    const map: number[][] = [];
    
    // Initialize all cells as pellets first
    for (let y = 0; y < MAP_HEIGHT; y++) {
      map[y] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        map[y][x] = 2; // pellet by default
      }
    }

    // Create tunnels on all edges
    for (let y = 0; y < MAP_HEIGHT; y++) {
      map[y][0] = 5; // left tunnel
      map[y][MAP_WIDTH - 1] = 5; // right tunnel
    }
    for (let x = 0; x < MAP_WIDTH; x++) {
      map[0][x] = 5; // top tunnel
      map[MAP_HEIGHT - 1][x] = 5; // bottom tunnel
    }

    // Create simple wall structure to make it interesting but not block paths
    for (let y = 2; y < MAP_HEIGHT - 2; y++) {
      for (let x = 2; x < MAP_WIDTH - 2; x++) {
        // Create some regular wall patterns with guaranteed paths
        if ((x % 6 === 0 && y % 4 !== 0) || (y % 6 === 0 && x % 4 !== 0)) {
          map[y][x] = 1; // wall
        }
      }
    }

    // Ghost house area (center-bottom)
    const centerX = Math.floor(MAP_WIDTH / 2);
    const centerY = Math.floor(MAP_HEIGHT * 0.6);
    for (let y = centerY; y < centerY + 5; y++) {
      for (let x = centerX - 3; x <= centerX + 3; x++) {
        if (y === centerY && (x === centerX - 1 || x === centerX || x === centerX + 1)) {
          map[y][x] = 0; // door to ghost house
        } else if (y > centerY && y < centerY + 4 && x > centerX - 3 && x < centerX + 3) {
          map[y][x] = 4; // ghost house interior
        } else if (y >= centerY && y <= centerY + 4 && x >= centerX - 3 && x <= centerX + 3) {
          map[y][x] = 1; // ghost house walls
        }
      }
    }

    // Place power pellets in corners with enough space
    map[2][2] = 3; // top-left
    map[2][MAP_WIDTH - 3] = 3; // top-right
    map[MAP_HEIGHT - 3][2] = 3; // bottom-left
    map[MAP_HEIGHT - 3][MAP_WIDTH - 3] = 3; // bottom-right

    // Clear Pac-Man starting position (below ghost house)
    map[centerY + 6][centerX] = 0;
    map[centerY + 7][centerX] = 0;

    // Ensure paths around power pellets
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 || dy === 0) { // cross pattern around power pellets
          if (2 + dy >= 1 && 2 + dx >= 1) map[2 + dy][2 + dx] = 0;
          if (2 + dy >= 1 && MAP_WIDTH - 3 + dx < MAP_WIDTH - 1) map[2 + dy][MAP_WIDTH - 3 + dx] = 0;
          if (MAP_HEIGHT - 3 + dy < MAP_HEIGHT - 1 && 2 + dx >= 1) map[MAP_HEIGHT - 3 + dy][2 + dx] = 0;
          if (MAP_HEIGHT - 3 + dy < MAP_HEIGHT - 1 && MAP_WIDTH - 3 + dx < MAP_WIDTH - 1) map[MAP_HEIGHT - 3 + dy][MAP_WIDTH - 3 + dx] = 0;
        }
      }
    }

    return map;
  }

  private shouldPlaceWall(x: number, y: number): boolean {
    // Create a maze-like pattern
    // Vertical walls
    if (x % 4 === 0 && y % 3 !== 0) return true;
    
    // Horizontal walls
    if (y % 4 === 0 && x % 3 !== 0) return true;
    
    // Some scattered walls for complexity
    if ((x + y) % 7 === 0 && x % 2 === 0) return true;
    
    return false;
  }

  private countPellets(): void {
    this.pelletCount = 0;
    this.powerPelletCount = 0;
    
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.map[y][x] === 2) this.pelletCount++;
        if (this.map[y][x] === 3) this.powerPelletCount++;
      }
    }
  }

  public getTile(x: number, y: number): number {
    if (x < 0 || x >= MAP_WIDTH || y < 0 || y >= MAP_HEIGHT) {
      return 1; // treat out of bounds as wall
    }
    return this.map[y][x];
  }

  public setTile(x: number, y: number, value: number): void {
    if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
      this.map[y][x] = value;
    }
  }

  public eatPellet(x: number, y: number): number {
    const tile = this.getTile(x, y);
    if (tile === 2) {
      this.setTile(x, y, 0);
      this.pelletCount--;
      return 10; // regular pellet score
    } else if (tile === 3) {
      this.setTile(x, y, 0);
      this.powerPelletCount--;
      return 50; // power pellet score
    }
    return 0;
  }

  public isPellet(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    return tile === 2 || tile === 3;
  }

  public isPowerPellet(x: number, y: number): boolean {
    return this.getTile(x, y) === 3;
  }

  public isWall(x: number, y: number): boolean {
    return this.getTile(x, y) === 1;
  }

  public isTunnel(x: number, y: number): boolean {
    return this.getTile(x, y) === 5;
  }

  public isGhostHouse(x: number, y: number): boolean {
    return this.getTile(x, y) === 4;
  }

  public getAllPelletsEaten(): boolean {
    return this.pelletCount === 0; // Only need regular pellets, power pellets optional
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const tileSize = 20;
    
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tile = this.getTile(x, y);
        const pixelX = x * tileSize;
        const pixelY = y * tileSize;
        
        switch (tile) {
          case 1: // wall
            ctx.fillStyle = '#0066ff';
            ctx.fillRect(pixelX, pixelY, tileSize, tileSize);
            break;
          case 2: // pellet
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(pixelX + tileSize/2, pixelY + tileSize/2, 2, 0, Math.PI * 2);
            ctx.fill();
            break;
          case 3: // power pellet
            ctx.fillStyle = '#00ff00';
            ctx.beginPath();
            ctx.arc(pixelX + tileSize/2, pixelY + tileSize/2, 6, 0, Math.PI * 2);
            ctx.fill();
            break;
          case 4: // ghost house
            ctx.fillStyle = '#333333';
            ctx.fillRect(pixelX, pixelY, tileSize, tileSize);
            break;
          case 5: // tunnel
            ctx.fillStyle = '#222222';
            ctx.fillRect(pixelX, pixelY, tileSize, tileSize);
            break;
        }
      }
    }
  }
}
