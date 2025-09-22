import { Position, TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from './types';
import { GameMap } from './Map';
import { pixelToTile, tileToPixel, wrapPosition } from './utils';

export class PacMan {
  private position: Position;
  private direction: Position = { x: 0, y: 0 };
  private nextDirection: Position = { x: 0, y: 0 };
  private speed: number = 0.7;
  private animationFrame: number = 0;
  private mouthOpen: boolean = true;

  constructor() {
    // Start at bottom center
    this.position = tileToPixel(MAP_WIDTH / 2, 24);
  }

  public getPosition(): Position {
    return { ...this.position };
  }

  public getTilePosition(): Position {
    return pixelToTile(this.position.x, this.position.y);
  }

  public setDirection(dir: Position): void {
    this.nextDirection = { ...dir };
  }

  public getDirection(): Position {
    return { ...this.direction };
  }

  public update(map: GameMap): void {
    // Try to change direction if requested
    if (this.nextDirection.x !== 0 || this.nextDirection.y !== 0) {
      const nextPos = {
        x: this.position.x + this.nextDirection.x * this.speed,
        y: this.position.y + this.nextDirection.y * this.speed
      };
      
      const nextTile = pixelToTile(nextPos.x, nextPos.y);
      
      if (!map.isWall(nextTile.x, nextTile.y)) {
        this.direction = { ...this.nextDirection };
        this.nextDirection = { x: 0, y: 0 };
      }
    }

    // Move in current direction
    if (this.direction.x !== 0 || this.direction.y !== 0) {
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
      }
      // Check for walls
      else if (!map.isWall(newTile.x, newTile.y)) {
        this.position = newPos;
      } else {
        // Stop if hit wall
        this.direction = { x: 0, y: 0 };
      }
    }

    // Update animation
    this.animationFrame = (this.animationFrame + 1) % 20;
    this.mouthOpen = this.animationFrame < 10;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const radius = 8;
    
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    
    if (this.mouthOpen) {
      // Calculate mouth direction based on movement
      let startAngle = 0;
      let endAngle = Math.PI * 2;
      
      if (this.direction.x > 0) { // moving right
        startAngle = 0.2 * Math.PI;
        endAngle = 1.8 * Math.PI;
      } else if (this.direction.x < 0) { // moving left
        startAngle = 1.2 * Math.PI;
        endAngle = 0.8 * Math.PI;
      } else if (this.direction.y > 0) { // moving down
        startAngle = 0.7 * Math.PI;
        endAngle = 0.3 * Math.PI;
      } else if (this.direction.y < 0) { // moving up
        startAngle = 1.7 * Math.PI;
        endAngle = 1.3 * Math.PI;
      }
      
      ctx.arc(this.position.x, this.position.y, radius, startAngle, endAngle);
      ctx.lineTo(this.position.x, this.position.y);
    } else {
      ctx.arc(this.position.x, this.position.y, radius, 0, Math.PI * 2);
    }
    
    ctx.fill();
  }

  public reset(): void {
    this.position = tileToPixel(MAP_WIDTH / 2, 24);
    this.direction = { x: 0, y: 0 };
    this.nextDirection = { x: 0, y: 0 };
  }
}
