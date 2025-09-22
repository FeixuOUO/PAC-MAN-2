import { Position, GhostMode, GhostType, TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from './types';
import { GameMap } from './Map';
import { PacMan } from './PacMan';
import { pixelToTile, tileToPixel, distance, getDirection } from './utils';

export class Ghost {
  private position: Position;
  private direction: Position = { x: 0, y: 0 };
  private speed: number = 0.6;
  private mode: GhostMode = 'scatter';
  private type: GhostType;
  private color: string;
  private scatterTarget: Position;
  private isEaten: boolean = false;
  private frightenedTimer: number = 0;
  private modeTimer: number = 0;

  constructor(type: GhostType, startX: number, startY: number) {
    this.type = type;
    this.position = tileToPixel(startX, startY);
    
    // Set colors and scatter targets for each ghost
    switch (type) {
      case 'blinky':
        this.color = '#ff0000';
        this.scatterTarget = { x: MAP_WIDTH - 3, y: 3 };
        break;
      case 'pinky':
        this.color = '#ffb8ff';
        this.scatterTarget = { x: 3, y: 3 };
        break;
      case 'inky':
        this.color = '#00ffff';
        this.scatterTarget = { x: MAP_WIDTH - 3, y: 27 };
        break;
      case 'clyde':
        this.color = '#ffb852';
        this.scatterTarget = { x: 3, y: 27 };
        break;
    }
  }

  public getPosition(): Position {
    return { ...this.position };
  }

  public getTilePosition(): Position {
    return pixelToTile(this.position.x, this.position.y);
  }

  public setMode(mode: GhostMode, duration?: number): void {
    this.mode = mode;
    if (mode === 'frightened' && duration) {
      this.frightenedTimer = duration;
    }
    if (mode !== 'frightened') {
      this.frightenedTimer = 0;
    }
  }

  public getMode(): GhostMode {
    return this.mode;
  }

  public setEaten(eaten: boolean): void {
    this.isEaten = eaten;
  }

  public isGhostEaten(): boolean {
    return this.isEaten;
  }

  private getTargetPosition(pacman: PacMan, blinky?: Ghost): Position {
    const pacPos = pacman.getTilePosition();
    const myPos = this.getTilePosition();
    const distToPac = distance(myPos, pacPos);
    
    switch (this.mode) {
      case 'scatter':
        // If very close to Pac-Man during scatter, chase instead
        if (distToPac < 5) {
          return pacPos;
        }
        return this.scatterTarget;
      
      case 'frightened':
        // Random movement when frightened, but try to avoid Pac-Man
        const directions = [
          { x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }
        ];
        const randomDir = directions[Math.floor(Math.random() * 4)];
        return {
          x: myPos.x + randomDir.x * 2,
          y: myPos.y + randomDir.y * 2
        };
      
      case 'chase':
        switch (this.type) {
          case 'blinky':
            // Direct aggressive chase - always target Pac-Man
            return pacPos;
          
          case 'pinky':
            // Target 3 tiles ahead of Pac-Man in his direction
            const pacManDir = pacman.getDirection();
            return {
              x: pacPos.x + pacManDir.x * 3,
              y: pacPos.y + pacManDir.y * 3
            };
          
          case 'inky':
            // More aggressive complex targeting
            if (blinky) {
              const blinkyPos = blinky.getTilePosition();
              const pacAhead = {
                x: pacPos.x + pacman.getDirection().x * 2,
                y: pacPos.y + pacman.getDirection().y * 2
              };
              return {
                x: pacAhead.x + (pacAhead.x - blinkyPos.x),
                y: pacAhead.y + (pacAhead.y - blinkyPos.y)
              };
            }
            return pacPos;
          
          case 'clyde':
            // More aggressive - chase if moderately far, direct chase if close
            if (distToPac > 6) {
              return pacPos;
            } else if (distToPac > 3) {
              // When close but not too close, be more aggressive
              return pacPos;
            } else {
              // Only scatter when very close
              return this.scatterTarget;
            }
        }
        break;
    }
    
    return this.scatterTarget;
  }

  public update(map: GameMap, pacman: PacMan, blinky?: Ghost): void {
    // Update timers
    if (this.frightenedTimer > 0) {
      this.frightenedTimer--;
      if (this.frightenedTimer <= 0) {
        this.mode = 'chase';
      }
    }

    this.modeTimer++;

    // If eaten, return to ghost house faster
    if (this.isEaten) {
      const ghostHouseCenter = { x: Math.floor(MAP_WIDTH/2), y: Math.floor(MAP_HEIGHT*0.65) + 2 };
      const target = ghostHouseCenter;
      this.moveTowards(target, map);
      
      // Check if reached ghost house
      const currentTile = this.getTilePosition();
      if (currentTile.x === target.x && currentTile.y === target.y) {
        this.isEaten = false;
        this.mode = 'chase'; // Start chasing immediately after respawn
      }
      return;
    }

    // Ensure ghosts are always moving - if direction is zero, pick a direction
    if (this.direction.x === 0 && this.direction.y === 0) {
      const directions = [
        { x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }
      ];
      for (const dir of directions) {
        const nextTile = pixelToTile(
          this.position.x + dir.x * TILE_SIZE,
          this.position.y + dir.y * TILE_SIZE
        );
        if (!map.isWall(nextTile.x, nextTile.y)) {
          this.direction = dir;
          break;
        }
      }
    }

    // Get target and move towards it
    const target = this.getTargetPosition(pacman, blinky);
    this.moveTowards(target, map);
  }

  private moveTowards(target: Position, map: GameMap): void {
    const currentTile = this.getTilePosition();
    const directions = [
      { x: 0, y: -1 }, // up
      { x: 1, y: 0 },  // right
      { x: 0, y: 1 },  // down
      { x: -1, y: 0 }  // left
    ];

    let bestDirection = this.direction;
    let bestDistance = Infinity;
    let validDirections: {dir: Position, distance: number}[] = [];

    // Find all valid directions and their distances
    for (const dir of directions) {
      const nextTile = {
        x: currentTile.x + dir.x,
        y: currentTile.y + dir.y
      };

      // Skip if would hit wall
      if (map.isWall(nextTile.x, nextTile.y)) continue;

      const dist = distance(nextTile, target);
      validDirections.push({dir, distance: dist});
    }

    // If no valid directions, allow reverse (ghost is stuck)
    if (validDirections.length === 0) {
      for (const dir of directions) {
        const nextTile = {
          x: currentTile.x + dir.x,
          y: currentTile.y + dir.y
        };
        if (!map.isWall(nextTile.x, nextTile.y)) {
          validDirections.push({dir, distance: distance(nextTile, target)});
        }
      }
    }

    // Choose direction - prioritize forward movement, avoid unnecessary reversing
    if (validDirections.length > 0) {
      // Sort by distance (closest first)
      validDirections.sort((a, b) => a.distance - b.distance);
      
      // Prefer not reversing if there are other good options
      const currentReverse = { x: -this.direction.x, y: -this.direction.y };
      const nonReverseOptions = validDirections.filter(option => 
        !(option.dir.x === currentReverse.x && option.dir.y === currentReverse.y)
      );
      
      // If we have non-reverse options that are close to the best, use them
      if (nonReverseOptions.length > 0 && nonReverseOptions[0].distance <= validDirections[0].distance + 1) {
        bestDirection = nonReverseOptions[0].dir;
      } else {
        bestDirection = validDirections[0].dir;
      }
    } else {
      // Force movement if no valid direction found - pick any non-wall direction
      for (const dir of directions) {
        const nextTile = {
          x: currentTile.x + dir.x,
          y: currentTile.y + dir.y
        };
        if (!map.isWall(nextTile.x, nextTile.y) || map.isTunnel(nextTile.x, nextTile.y)) {
          bestDirection = dir;
          break;
        }
      }
    }

    this.direction = bestDirection;

    // Move
    const newPos = {
      x: this.position.x + this.direction.x * this.speed,
      y: this.position.y + this.direction.y * this.speed
    };

    const newTile = pixelToTile(newPos.x, newPos.y);

    // Handle tunnels for all four directions
    if (map.isTunnel(newTile.x, newTile.y) || newTile.x < 0 || newTile.x >= MAP_WIDTH || newTile.y < 0 || newTile.y >= MAP_HEIGHT) {
      if (newTile.x < 0 || (newTile.x === 0 && this.direction.x < 0)) {
        // Left side - wrap to right side tunnel
        this.position.x = (MAP_WIDTH - 2) * TILE_SIZE + TILE_SIZE / 2;
        this.position.y = newPos.y;
      } else if (newTile.x >= MAP_WIDTH || (newTile.x === MAP_WIDTH - 1 && this.direction.x > 0)) {
        // Right side - wrap to left side tunnel
        this.position.x = TILE_SIZE + TILE_SIZE / 2;
        this.position.y = newPos.y;
      } else if (newTile.y < 0 || (newTile.y === 0 && this.direction.y < 0)) {
        // Top side - wrap to bottom tunnel
        this.position.y = (MAP_HEIGHT - 2) * TILE_SIZE + TILE_SIZE / 2;
        this.position.x = newPos.x;
      } else if (newTile.y >= MAP_HEIGHT || (newTile.y === MAP_HEIGHT - 1 && this.direction.y > 0)) {
        // Bottom side - wrap to top tunnel
        this.position.y = TILE_SIZE + TILE_SIZE / 2;
        this.position.x = newPos.x;
      } else {
        this.position = newPos;
      }
    } else if (!map.isWall(newTile.x, newTile.y)) {
      this.position = newPos;
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const radius = 8;
    
    if (this.isEaten) {
      // Render as eyes only when eaten
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.position.x - 3, this.position.y - 2, 2, 0, Math.PI * 2);
      ctx.arc(this.position.x + 3, this.position.y - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(this.position.x - 3, this.position.y - 2, 1, 0, Math.PI * 2);
      ctx.arc(this.position.x + 3, this.position.y - 2, 1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Regular ghost body
      ctx.fillStyle = this.mode === 'frightened' ? '#0000ff' : this.color;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y - 2, radius, Math.PI, 0);
      ctx.rect(this.position.x - radius, this.position.y - 2, radius * 2, radius + 2);
      ctx.fill();

      // Ghost bottom wavy edge
      ctx.beginPath();
      ctx.moveTo(this.position.x - radius, this.position.y + radius);
      for (let i = 0; i < 4; i++) {
        const x = this.position.x - radius + (i * radius / 2);
        const y = this.position.y + radius + (i % 2 === 0 ? -3 : 0);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(this.position.x + radius, this.position.y + radius);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(this.position.x - 3, this.position.y - 2, 2, 0, Math.PI * 2);
      ctx.arc(this.position.x + 3, this.position.y - 2, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(this.position.x - 3, this.position.y - 2, 1, 0, Math.PI * 2);
      ctx.arc(this.position.x + 3, this.position.y - 2, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public reset(): void {
    // Reset to ghost house
    this.position = tileToPixel(19 + (this.type === 'blinky' ? 0 : this.type === 'pinky' ? 1 : this.type === 'inky' ? 2 : 3), 14);
    this.direction = { x: 0, y: 0 };
    this.mode = 'scatter';
    this.isEaten = false;
    this.frightenedTimer = 0;
    this.modeTimer = 0;
  }
}
