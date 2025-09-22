import { useEffect, useRef } from "react";
import { GameEngine } from "../lib/game/GameEngine";

interface GameCanvasProps {
  gameEngine: GameEngine | null;
}

export default function GameCanvas({ gameEngine }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !gameEngine) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = 800;
    canvas.height = 600;

    // Set the canvas for the game engine
    gameEngine.setCanvas(canvas, ctx);

    return () => {
      gameEngine.setCanvas(null, null);
    };
  }, [gameEngine]);

  return (
    <div className="flex justify-center items-center w-full h-full">
      <canvas
        ref={canvasRef}
        className="border border-blue-500"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
