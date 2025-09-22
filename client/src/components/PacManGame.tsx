import { useEffect, useRef } from "react";
import { usePacManGame } from "../lib/stores/usePacManGame";
import GameCanvas from "./GameCanvas";
import GameUI from "./GameUI";
import { GameEngine } from "../lib/game/GameEngine";

export default function PacManGame() {
  const gameEngineRef = useRef<GameEngine | null>(null);
  const {
    score,
    lives,
    level,
    highScore,
    gameState,
    setScore,
    setLives,
    setLevel,
    setHighScore,
    setGameState,
    resetGame
  } = usePacManGame();

  useEffect(() => {
    // Initialize game engine
    gameEngineRef.current = new GameEngine({
      onScoreUpdate: setScore,
      onLivesUpdate: setLives,
      onLevelUpdate: setLevel,
      onHighScoreUpdate: setHighScore,
      onGameStateUpdate: setGameState,
    });

    // Handle keyboard input
    const handleKeyDown = (event: KeyboardEvent) => {
      if (gameEngineRef.current) {
        gameEngineRef.current.handleKeyDown(event.key.toLowerCase());
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (gameEngineRef.current) {
        gameEngineRef.current.handleKeyUp(event.key.toLowerCase());
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Start game
    gameEngineRef.current.start();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (gameEngineRef.current) {
        gameEngineRef.current.stop();
      }
    };
  }, [setScore, setLives, setLevel, setHighScore, setGameState]);

  const handleRestart = () => {
    resetGame();
    if (gameEngineRef.current) {
      gameEngineRef.current.restart();
    }
  };

  return (
    <div className="relative w-full h-full bg-black">
      <GameCanvas gameEngine={gameEngineRef.current} />
      <GameUI
        score={score}
        lives={lives}
        level={level}
        highScore={highScore}
        gameState={gameState}
        onRestart={handleRestart}
      />
    </div>
  );
}
