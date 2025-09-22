import { GameState, GameCallbacks, Position } from './types';
import { GameMap } from './Map';
import { PacMan } from './PacMan';
import { Ghost } from './Ghost';
import { distance } from './utils';

export class GameEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private gameState: GameState = 'ready';
  private score: number = 0;
  private lives: number = 3;
  private level: number = 1;
  private highScore: number = 0;
  
  private map: GameMap;
  private pacman: PacMan;
  private ghosts: Ghost[];
  
  private keys: Set<string> = new Set();
  private gameLoop: number | null = null;
  private callbacks: GameCallbacks;
  
  private ghostMultiplier: number = 1;
  private ghostModeTimer: number = 0;
  private currentGhostMode: 'scatter' | 'chase' = 'scatter';

  // Audio elements
  private backgroundMusic: HTMLAudioElement | null = null;
  private hitSound: HTMLAudioElement | null = null;
  private successSound: HTMLAudioElement | null = null;

  constructor(callbacks: GameCallbacks) {
    this.callbacks = callbacks;
    this.map = new GameMap();
    this.pacman = new PacMan();
    this.ghosts = [
      new Ghost('blinky', 19, 14),
      new Ghost('pinky', 20, 14),
      new Ghost('inky', 21, 14),
      new Ghost('clyde', 22, 14)
    ];

    this.loadHighScore();
    this.initAudio();
  }

  private loadHighScore(): void {
    const saved = localStorage.getItem('pacman-highscore');
    if (saved) {
      this.highScore = parseInt(saved, 10);
    }
  }

  private saveHighScore(): void {
    localStorage.setItem('pacman-highscore', this.highScore.toString());
  }

  private initAudio(): void {
    try {
      this.backgroundMusic = new Audio('/sounds/background.mp3');
      this.backgroundMusic.loop = true;
      this.backgroundMusic.volume = 0.3;

      this.hitSound = new Audio('/sounds/hit.mp3');
      this.hitSound.volume = 0.5;

      this.successSound = new Audio('/sounds/success.mp3');
      this.successSound.volume = 0.7;
    } catch (error) {
      console.log('Audio initialization failed:', error);
    }
  }

  private playSound(sound: HTMLAudioElement | null): void {
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(error => {
        console.log('Sound play prevented:', error);
      });
    }
  }

  public setCanvas(canvas: HTMLCanvasElement | null, ctx: CanvasRenderingContext2D | null): void {
    this.canvas = canvas;
    this.ctx = ctx;
  }

  public handleKeyDown(key: string): void {
    this.keys.add(key);
    
    // Handle SPACE key for start/pause/resume
    if (key === ' ') {
      if (this.gameState === 'ready') {
        this.gameState = 'playing';
        this.callbacks.onGameStateUpdate(this.gameState);
        if (this.backgroundMusic) {
          this.backgroundMusic.play().catch(console.log);
        }
      } else if (this.gameState === 'playing') {
        this.gameState = 'paused';
        this.callbacks.onGameStateUpdate(this.gameState);
      } else if (this.gameState === 'paused') {
        this.gameState = 'playing';
        this.callbacks.onGameStateUpdate(this.gameState);
      }
      return; // Exit early to prevent other key handling
    }
    
    // Start game if ready with movement keys
    if (this.gameState === 'ready' && (key === 'w' || key === 'a' || key === 's' || key === 'd')) {
      this.gameState = 'playing';
      this.callbacks.onGameStateUpdate(this.gameState);
      if (this.backgroundMusic) {
        this.backgroundMusic.play().catch(console.log);
      }
    }
  }

  public handleKeyUp(key: string): void {
    this.keys.delete(key);
  }

  private updateInput(): void {
    if (this.gameState !== 'playing') return;

    // Handle movement
    if (this.keys.has('w')) {
      this.pacman.setDirection({ x: 0, y: -1 });
    } else if (this.keys.has('s')) {
      this.pacman.setDirection({ x: 0, y: 1 });
    } else if (this.keys.has('a')) {
      this.pacman.setDirection({ x: -1, y: 0 });
    } else if (this.keys.has('d')) {
      this.pacman.setDirection({ x: 1, y: 0 });
    }
  }

  private updateGame(): void {
    if (this.gameState !== 'playing') return;

    // Update Pac-Man
    this.pacman.update(this.map);

    // Check pellet eating
    const pacTile = this.pacman.getTilePosition();
    const points = this.map.eatPellet(pacTile.x, pacTile.y);
    if (points > 0) {
      this.score += points;
      this.callbacks.onScoreUpdate(this.score);
      
      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.callbacks.onHighScoreUpdate(this.highScore);
        this.saveHighScore();
      }

      // Power pellet effect
      if (points === 50) {
        this.ghostMultiplier = 1;
        this.ghosts.forEach(ghost => {
          if (!ghost.isGhostEaten()) {
            ghost.setMode('frightened', 300); // 5 seconds at 60fps
          }
        });
      }

      this.playSound(this.successSound);
    }

    // Update ghost modes
    this.updateGhostModes();

    // Update ghosts
    const blinky = this.ghosts.find(g => g.getTilePosition().x === 19);
    this.ghosts.forEach(ghost => {
      ghost.update(this.map, this.pacman, blinky);
    });

    // Check collisions
    this.checkCollisions();

    // Check win condition
    if (this.map.getAllPelletsEaten()) {
      this.levelComplete();
    }
  }

  private updateGhostModes(): void {
    this.ghostModeTimer++;
    
    // Switch between scatter and chase modes
    const modeSwitch = Math.floor(this.ghostModeTimer / 600); // Switch every 10 seconds
    const newMode = modeSwitch % 2 === 0 ? 'scatter' : 'chase';
    
    if (newMode !== this.currentGhostMode) {
      this.currentGhostMode = newMode;
      this.ghosts.forEach(ghost => {
        if (ghost.getMode() !== 'frightened') {
          ghost.setMode(newMode);
        }
      });
    }
  }

  private checkCollisions(): void {
    const pacPos = this.pacman.getPosition();
    
    this.ghosts.forEach(ghost => {
      const ghostPos = ghost.getPosition();
      const dist = distance(pacPos, ghostPos);
      
      if (dist < 16) { // Collision threshold
        if (ghost.getMode() === 'frightened' && !ghost.isGhostEaten()) {
          // Eat ghost
          const points = [200, 400, 800, 1600][this.ghostMultiplier - 1] || 1600;
          this.score += points;
          this.callbacks.onScoreUpdate(this.score);
          this.ghostMultiplier++;
          ghost.setEaten(true);
          this.playSound(this.hitSound);
        } else if (!ghost.isGhostEaten()) {
          // Pac-Man dies
          this.lives--;
          this.callbacks.onLivesUpdate(this.lives);
          
          if (this.lives <= 0) {
            this.gameOver();
          } else {
            this.resetPositions();
          }
          this.playSound(this.hitSound);
        }
      }
    });
  }

  private resetPositions(): void {
    this.pacman.reset();
    this.ghosts.forEach(ghost => ghost.reset());
    this.ghostModeTimer = 0;
    this.currentGhostMode = 'scatter';
  }

  private levelComplete(): void {
    this.gameState = 'levelComplete';
    this.callbacks.onGameStateUpdate(this.gameState);
    
    // Game won - no more levels
    setTimeout(() => {
      this.gameState = 'gameOver'; // Treat as victory
      this.callbacks.onGameStateUpdate(this.gameState);
    }, 2000);
  }

  private gameOver(): void {
    this.gameState = 'gameOver';
    this.callbacks.onGameStateUpdate(this.gameState);
    
    if (this.backgroundMusic) {
      this.backgroundMusic.pause();
    }
  }

  private render(): void {
    if (!this.canvas || !this.ctx) return;

    // Clear canvas
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Render game objects
    this.map.render(this.ctx);
    this.pacman.render(this.ctx);
    if (this.ctx) {
      this.ghosts.forEach(ghost => ghost.render(this.ctx!));
    }
  }

  private gameUpdate = (): void => {
    this.updateInput();
    this.updateGame();
    this.render();
    
    if (this.gameLoop !== null) {
      this.gameLoop = requestAnimationFrame(this.gameUpdate);
    }
  };

  public start(): void {
    if (this.gameLoop === null) {
      this.gameLoop = requestAnimationFrame(this.gameUpdate);
    }
  }

  public stop(): void {
    if (this.gameLoop !== null) {
      cancelAnimationFrame(this.gameLoop);
      this.gameLoop = null;
    }
    
    if (this.backgroundMusic) {
      this.backgroundMusic.pause();
    }
  }

  public restart(): void {
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.gameState = 'ready';
    this.ghostMultiplier = 1;
    this.ghostModeTimer = 0;
    this.currentGhostMode = 'scatter';
    
    this.callbacks.onScoreUpdate(this.score);
    this.callbacks.onLivesUpdate(this.lives);
    this.callbacks.onLevelUpdate(this.level);
    this.callbacks.onGameStateUpdate(this.gameState);
    
    this.map = new GameMap();
    this.resetPositions();
    
    if (this.backgroundMusic) {
      this.backgroundMusic.pause();
    }
  }
}
