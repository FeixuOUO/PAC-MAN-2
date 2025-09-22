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
    
    // Initialize all cells as walls first
    for (let y = 0; y < MAP_HEIGHT; y++) {
      map[y] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        map[y][x] = 1; // wall by default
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

    // Create main corridors that ensure connectivity
    const centerX = Math.floor(MAP_WIDTH / 2);
    const centerY = Math.floor(MAP_HEIGHT / 2);

    // Horizontal main corridor
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      map[centerY][x] = 0;
      if (centerY > 1) map[centerY - 1][x] = 0; // wider corridor
      if (centerY < MAP_HEIGHT - 2) map[centerY + 1][x] = 0;
    }

    // Vertical main corridor
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
      map[y][centerX] = 0;
      if (centerX > 1) map[y][centerX - 1] = 0; // wider corridor
      if (centerX < MAP_WIDTH - 2) map[y][centerX + 1] = 0;
    }

    // Create diverse room structures
    this.createDiverseRooms(map);

    // Create connecting paths to avoid dead ends
    this.createConnectingPaths(map);

    // Ghost house area (center-bottom)
    const ghostHouseY = Math.floor(MAP_HEIGHT * 0.65);
    for (let y = ghostHouseY; y < ghostHouseY + 5; y++) {
      for (let x = centerX - 3; x <= centerX + 3; x++) {
        if (y === ghostHouseY && (x === centerX - 1 || x === centerX || x === centerX + 1)) {
          map[y][x] = 0; // door to ghost house
        } else if (y > ghostHouseY && y < ghostHouseY + 4 && x > centerX - 3 && x < centerX + 3) {
          map[y][x] = 4; // ghost house interior
        } else if (y >= ghostHouseY && y <= ghostHouseY + 4 && x >= centerX - 3 && x <= centerX + 3) {
          map[y][x] = 1; // ghost house walls
        }
      }
    }

    // Place power pellets in strategic locations with guaranteed access
    const powerPelletPositions = [
      [3, 3], [MAP_WIDTH - 4, 3], 
      [3, MAP_HEIGHT - 4], [MAP_WIDTH - 4, MAP_HEIGHT - 4]
    ];
    
    for (const [px, py] of powerPelletPositions) {
      map[py][px] = 3;
      // Ensure clear paths around power pellets
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = px + dx;
          const ny = py + dy;
          if (nx > 0 && nx < MAP_WIDTH - 1 && ny > 0 && ny < MAP_HEIGHT - 1) {
            if (map[ny][nx] === 1) map[ny][nx] = 0; // clear walls around power pellets
          }
        }
      }
    }

    // Clear Pac-Man starting position
    map[ghostHouseY + 6][centerX] = 0;
    map[ghostHouseY + 7][centerX] = 0;

    // Fill empty spaces with pellets, ensuring connectivity
    this.placePelletsWithConnectivity(map);

    return map;
  }

  private createDiverseRooms(map: number[][]): void {
    // Create varied room structures in different quadrants
    
    // Top-left quadrant - circular rooms
    for (let i = 0; i < 3; i++) {
      const roomX = 4 + i * 6;
      const roomY = 4 + i * 3;
      if (roomX < MAP_WIDTH/2 - 2 && roomY < MAP_HEIGHT/2 - 2) {
        this.createCircularRoom(map, roomX, roomY, 2 + i);
      }
    }

    // Top-right quadrant - rectangular rooms
    for (let i = 0; i < 2; i++) {
      const roomX = MAP_WIDTH/2 + 3 + i * 8;
      const roomY = 3 + i * 6;
      if (roomX < MAP_WIDTH - 5) {
        this.createRectangularRoom(map, roomX, roomY, 4, 3);
      }
    }

    // Bottom-left quadrant - L-shaped rooms
    const lRoomX = 3;
    const lRoomY = MAP_HEIGHT/2 + 3;
    this.createLShapedRoom(map, lRoomX, lRoomY);

    // Bottom-right quadrant - cross-shaped room
    const crossX = MAP_WIDTH - 8;
    const crossY = MAP_HEIGHT/2 + 3;
    if (crossX > MAP_WIDTH/2) {
      this.createCrossRoom(map, crossX, crossY);
    }
  }

  private createCircularRoom(map: number[][], centerX: number, centerY: number, radius: number): void {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx*dx + dy*dy <= radius*radius) {
          const x = centerX + dx;
          const y = centerY + dy;
          if (x > 0 && x < MAP_WIDTH - 1 && y > 0 && y < MAP_HEIGHT - 1) {
            map[y][x] = 0;
          }
        }
      }
    }
  }

  private createRectangularRoom(map: number[][], startX: number, startY: number, width: number, height: number): void {
    for (let y = startY; y < startY + height && y < MAP_HEIGHT - 1; y++) {
      for (let x = startX; x < startX + width && x < MAP_WIDTH - 1; x++) {
        if (x > 0 && y > 0) {
          map[y][x] = 0;
        }
      }
    }
  }

  private createLShapedRoom(map: number[][], startX: number, startY: number): void {
    // Horizontal part of L
    for (let x = startX; x < startX + 6 && x < MAP_WIDTH - 1; x++) {
      for (let y = startY; y < startY + 2 && y < MAP_HEIGHT - 1; y++) {
        if (x > 0 && y > 0) map[y][x] = 0;
      }
    }
    // Vertical part of L
    for (let y = startY; y < startY + 5 && y < MAP_HEIGHT - 1; y++) {
      for (let x = startX; x < startX + 2 && x < MAP_WIDTH - 1; x++) {
        if (x > 0 && y > 0) map[y][x] = 0;
      }
    }
  }

  private createCrossRoom(map: number[][], centerX: number, centerY: number): void {
    // Horizontal bar
    for (let x = centerX - 2; x <= centerX + 2; x++) {
      if (x > 0 && x < MAP_WIDTH - 1) {
        map[centerY][x] = 0;
        if (centerY > 0) map[centerY - 1][x] = 0;
        if (centerY < MAP_HEIGHT - 1) map[centerY + 1][x] = 0;
      }
    }
    // Vertical bar
    for (let y = centerY - 2; y <= centerY + 2; y++) {
      if (y > 0 && y < MAP_HEIGHT - 1) {
        map[y][centerX] = 0;
        if (centerX > 0) map[y][centerX - 1] = 0;
        if (centerX < MAP_WIDTH - 1) map[y][centerX + 1] = 0;
      }
    }
  }

  private createConnectingPaths(map: number[][]): void {
    // Create additional paths to connect isolated areas
    // Diagonal connections
    for (let i = 2; i < MAP_HEIGHT - 2; i += 6) {
      for (let j = 2; j < MAP_WIDTH - 2; j += 6) {
        // Create diagonal path
        if (map[i][j] === 1 && map[i+1][j+1] === 1) {
          map[i][j] = 0;
          map[i+1][j+1] = 0;
        }
      }
    }

    // Additional horizontal connectors
    for (let y = 5; y < MAP_HEIGHT - 5; y += 8) {
      for (let x = 2; x < MAP_WIDTH - 2; x++) {
        if (map[y][x] === 1 && this.countAdjacentWalls(map, x, y) < 3) {
          map[y][x] = 0;
        }
      }
    }
  }

  private countAdjacentWalls(map: number[][], x: number, y: number): number {
    let count = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < MAP_WIDTH && ny >= 0 && ny < MAP_HEIGHT) {
          if (map[ny][nx] === 1) count++;
        }
      }
    }
    return count;
  }

  private placePelletsWithConnectivity(map: number[][]): void {
    // Use flood fill to identify connected regions
    const visited = Array(MAP_HEIGHT).fill(null).map(() => Array(MAP_WIDTH).fill(false));
    const regions: {x: number, y: number}[][] = [];
    
    // Find all connected empty regions
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
      for (let x = 1; x < MAP_WIDTH - 1; x++) {
        if (map[y][x] === 0 && !visited[y][x]) {
          const region = this.floodFill(map, visited, x, y);
          if (region.length > 0) {
            regions.push(region);
          }
        }
      }
    }

    // Connect smaller regions to main region if needed
    if (regions.length > 1) {
      const mainRegion = regions.reduce((largest, current) => 
        current.length > largest.length ? current : largest
      );
      
      for (const region of regions) {
        if (region !== mainRegion) {
          this.connectRegions(map, region, mainRegion);
        }
      }
    }

    // Place pellets in all accessible areas
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
      for (let x = 1; x < MAP_WIDTH - 1; x++) {
        if (map[y][x] === 0) {
          map[y][x] = 2; // place pellet
        }
      }
    }
  }

  private floodFill(map: number[][], visited: boolean[][], startX: number, startY: number): {x: number, y: number}[] {
    const stack = [{x: startX, y: startY}];
    const region: {x: number, y: number}[] = [];
    
    while (stack.length > 0) {
      const {x, y} = stack.pop()!;
      
      if (visited[y][x] || map[y][x] !== 0) continue;
      
      visited[y][x] = true;
      region.push({x, y});
      
      // Check 4 directions
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 1 && nx < MAP_WIDTH - 1 && ny >= 1 && ny < MAP_HEIGHT - 1) {
          if (!visited[ny][nx] && map[ny][nx] === 0) {
            stack.push({x: nx, y: ny});
          }
        }
      }
    }
    
    return region;
  }

  private connectRegions(map: number[][], region1: {x: number, y: number}[], region2: {x: number, y: number}[]): void {
    // Find closest points between regions and create a path
    let minDistance = Infinity;
    let bestPath: {from: {x: number, y: number}, to: {x: number, y: number}} | null = null;
    
    for (const p1 of region1) {
      for (const p2 of region2) {
        const distance = Math.abs(p1.x - p2.x) + Math.abs(p1.y - p2.y);
        if (distance < minDistance) {
          minDistance = distance;
          bestPath = {from: p1, to: p2};
        }
      }
    }
    
    if (bestPath) {
      // Create path from bestPath.from to bestPath.to
      let {x, y} = bestPath.from;
      const {x: targetX, y: targetY} = bestPath.to;
      
      // Move horizontally first, then vertically
      while (x !== targetX) {
        map[y][x] = 0;
        x += x < targetX ? 1 : -1;
      }
      while (y !== targetY) {
        map[y][x] = 0;
        y += y < targetY ? 1 : -1;
      }
    }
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
