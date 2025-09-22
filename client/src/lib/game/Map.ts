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
    
    // Create maze pattern
    for (let y = 0; y < MAP_HEIGHT; y++) {
      map[y] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Tunnels on all four sides
        if (x === 0 || x === MAP_WIDTH - 1) {
          // Left and right side tunnels (skip corners for walls)
          if (y > 0 && y < MAP_HEIGHT - 1) {
            map[y][x] = 5; // tunnel
          } else {
            map[y][x] = 1; // wall in corners
          }
        } else if (y === 0 || y === MAP_HEIGHT - 1) {
          // Top and bottom tunnels
          map[y][x] = 5; // tunnel
        }
        // Ghost house area (center-bottom)
        else if (x >= 16 && x <= 23 && y >= 12 && y <= 16) {
          if (y === 12 && (x === 19 || x === 20)) {
            map[y][x] = 0; // door to ghost house
          } else if (y >= 13 && y <= 15 && x >= 17 && x <= 22) {
            map[y][x] = 4; // ghost house
          } else {
            map[y][x] = 1; // wall around ghost house
          }
        }
        // Create maze walls
        else if (this.shouldPlaceWall(x, y)) {
          map[y][x] = 1; // wall
        }
        // Power pellets in corners
        else if ((x === 3 && y === 3) || (x === MAP_WIDTH - 4 && y === 3) ||
                 (x === 3 && y === MAP_HEIGHT - 4) || (x === MAP_WIDTH - 4 && y === MAP_HEIGHT - 4)) {
          map[y][x] = 3; // power pellet
        }
        // Regular pellets
        else {
          map[y][x] = 2; // pellet
        }
      }
    }

    // Clear Pac-Man starting position
    map[MAP_HEIGHT - 6][MAP_WIDTH / 2] = 0;
    map[MAP_HEIGHT - 7][MAP_WIDTH / 2] = 0;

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
    return this.pelletCount === 0 && this.powerPelletCount === 0;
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
