import { create } from "zustand";
import { GameState } from "../game/types";

interface PacManGameState {
  score: number;
  lives: number;
  level: number;
  highScore: number;
  gameState: GameState;
  
  // Actions
  setScore: (score: number) => void;
  setLives: (lives: number) => void;
  setLevel: (level: number) => void;
  setHighScore: (highScore: number) => void;
  setGameState: (state: GameState) => void;
  resetGame: () => void;
}

export const usePacManGame = create<PacManGameState>((set) => ({
  score: 0,
  lives: 3,
  level: 1,
  highScore: 0,
  gameState: 'ready',
  
  setScore: (score) => set({ score }),
  setLives: (lives) => set({ lives }),
  setLevel: (level) => set({ level }),
  setHighScore: (highScore) => set({ highScore }),
  setGameState: (gameState) => set({ gameState }),
  
  resetGame: () => set({
    score: 0,
    lives: 3,
    level: 1,
    gameState: 'ready'
  })
}));
