import { Position, GhostMode, GhostType, TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from './types';
import { GameMap } from './Map';
import { PacMan } from './PacMan';
import { pixelToTile, tileToPixel, distance, getDirection } from './utils';

export class Ghost {
  private position: Position;
  private direction: Position = { x: 0, y: 0 };
  private speed: number = 0.8;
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
    
    switch (this.mode) {
      case 'scatter':
        return this.scatterTarget;
      
      case 'frightened':
        // Random movement when frightened
        const directions = [
          { x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }
        ];
        return {
          x: this.getTilePosition().x + directions[Math.floor(Math.random() * 4)].x,
          y: this.getTilePosition().y + directions[Math.floor(Math.random() * 4)].y
        };
      
      case 'chase':
        switch (this.type) {
          case 'blinky':
            // Direct chase
            return pacPos;
          
          case 'pinky':
            // Target 4 tiles ahead of Pac-Man
            return {
              x: pacPos.x + pacman.getPosition().x > this.position.x ? 4 : -4,
              y: pacPos.y + pacman.getPosition().y > this.position.y ? 4 : -4
            };
          
          case 'inky':
            // Complex targeting based on Pac-Man and Blinky
            if (blinky) {
              const blinkyPos = blinky.getTilePosition();
              const pacAhead = {
                x: pacPos.x + (pacman.getPosition().x > this.position.x ? 2 : -2),
                y: pacPos.y + (pacman.getPosition().y > this.position.y ? 2 : -2)
              };
              return {
                x: pacAhead.x + (pacAhead.x - blinkyPos.x),
                y: pacAhead.y + (pacAhead.y - blinkyPos.y)
              };
            }
            return pacPos;
          
          case 'clyde':
            // Chase if far, scatter if close
            const dist = distance(this.getTilePosition(), pacPos);
            if (dist > 8) {
              return pacPos;
            } else {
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

    // If eaten, return to ghost house
    if (this.isEaten) {
      const ghostHouseCenter = { x: 20, y: 14 };
      const target = ghostHouseCenter;
      this.moveTowards(target, map);
      
      // Check if reached ghost house
      const currentTile = this.getTilePosition();
      if (currentTile.x === target.x && currentTile.y === target.y) {
        this.isEaten = false;
        this.mode = 'scatter';
      }
      return;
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

    // Find best direction (excluding reverse unless necessary)
    for (const dir of directions) {
      const nextTile = {
        x: currentTile.x + dir.x,
        y: currentTile.y + dir.y
      };

      // Skip if would hit wall
      if (map.isWall(nextTile.x, nextTile.y)) continue;

      // Skip reverse direction unless stuck
      if (dir.x === -this.direction.x && dir.y === -this.direction.y) continue;

      const dist = distance(nextTile, target);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestDirection = dir;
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
