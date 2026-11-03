import { useEffect, useState } from "react";

import GameFlashCard from "@/src/components/game/GameFlashcard";
import GameReading from "@/src/components/game/GameReading";
import { GameSessionProvider } from "@/src/context/GameSessionContext";
import {
  getRefGames,
  type GeneratedGameContent,
  type RefGame,
} from "@/src/services/activityApi";

interface GameProps {
  categoryId: number;
  gameId: number;
  generatedContent: GeneratedGameContent[] | null;
}

const Game = ({ categoryId, gameId, generatedContent }: GameProps) => {
  const [gameResult, setGameResult] = useState<{
    gameId: number;
    game: RefGame | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    let active = true;

    getRefGames()
      .then((games) => {
        const selectedGame = games.find((game) => game.id === gameId);
        if (!selectedGame) {
          throw new Error(`Game ${gameId} was not found`);
        }

        if (active) {
          setGameResult({ gameId, game: selectedGame, error: null });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setGameResult({
            gameId,
            game: null,
            error:
              err instanceof Error ? err.message : "Failed to load the game",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [gameId]);

  const currentResult = gameResult?.gameId === gameId ? gameResult : null;
  const gameName = currentResult?.game?.name.trim().toLowerCase();

  return (
    <GameSessionProvider>
      <div>
        This is just for display purpose, in order to check what has been generated.
        May comment below line later on.
      </div>
      <pre className="mb-6 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
        {generatedContent
          ? JSON.stringify(generatedContent, null, 2)
          : "No generated game content available."}
      </pre>

      {currentResult === null ? (
        <div className="rounded-[2rem] border border-[#0EB4C9]/15 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading game...
        </div>
      ) : currentResult.error ? (
        <div
          className="rounded-[2rem] border border-red-200 bg-white p-8 text-center text-red-600 shadow-sm"
          role="alert"
        >
          Unable to load game: {currentResult.error}
        </div>
      ) : gameName === "flashcard" ? (
        <GameFlashCard categoryId={categoryId} />
      ) : gameName === "reading" ? (
        <GameReading categoryId={categoryId} />
      ) : (
        <div role="alert">
          No game screen is configured for "{currentResult.game?.name}".
        </div>
      )}
    </GameSessionProvider>
  );
};

export default Game;
