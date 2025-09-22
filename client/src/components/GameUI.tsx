import { GameState } from "../lib/game/types";

interface GameUIProps {
  score: number;
  lives: number;
  level: number;
  highScore: number;
  gameState: GameState;
  onRestart: () => void;
}

export default function GameUI({ score, lives, level, highScore, gameState, onRestart }: GameUIProps) {
  return (
    <div className="absolute top-0 left-0 w-full p-4 text-white font-mono z-10">
      {/* Top HUD */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-8">
          <div>SCORE: {score.toLocaleString()}</div>
          <div>HIGH SCORE: {highScore.toLocaleString()}</div>
        </div>
        <div className="flex gap-8">
          <div>LEVEL: {level}</div>
          <div className="flex items-center gap-2">
            LIVES: 
            {Array.from({ length: lives }, (_, i) => (
              <span key={i} className="text-yellow-400">●</span>
            ))}
          </div>
        </div>
      </div>

      {/* Game State Messages */}
      {gameState === 'ready' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
          <div className="text-center" style={{ marginTop: '80px' }}>
            <div className="text-4xl mb-4 text-yellow-400">PAC-MAN</div>
            <div className="text-xl mb-2">Press WASD to move</div>
            <div className="text-sm">Eat all pellets to advance to the next level!</div>
          </div>
        </div>
      )}

      {gameState === 'paused' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
          <div className="text-center">
            <div className="text-4xl mb-4 text-yellow-400">PAUSED</div>
            <div className="text-xl">Press SPACE to continue</div>
          </div>
        </div>
      )}

      {gameState === 'gameOver' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
          <div className="text-center">
            <div className="text-4xl mb-4 text-red-400">GAME OVER</div>
            <div className="text-xl mb-4">Final Score: {score.toLocaleString()}</div>
            <button
              onClick={onRestart}
              className="px-6 py-2 bg-yellow-600 text-black rounded hover:bg-yellow-500"
            >
              Play Again
            </button>
          </div>
        </div>
      )}

      {gameState === 'levelComplete' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
          <div className="text-center">
            <div className="text-4xl mb-4 text-green-400">LEVEL COMPLETE!</div>
            <div className="text-xl">Preparing next level...</div>
          </div>
        </div>
      )}

      {/* Controls Help */}
      <div className="absolute bottom-4 left-4 text-sm opacity-75">
        <div>WASD: Move</div>
        <div>SPACE: Pause/Resume</div>
      </div>
    </div>
  );
}
