import GameFlashCard from "@/src/components/game/GameFlashcard";
import GameReading from "@/src/components/game/GameReading";
import { GameSessionProvider } from "@/src/context/GameSessionContext";
import type { GeneratedGameContent } from "@/src/services/activityApi";

interface GameProps {
  categoryId: string;
  gameId: string;
  generatedContent: GeneratedGameContent[] | null;
}

const Game = ({ categoryId, gameId, generatedContent }: GameProps) => (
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

    {gameId === "flashcard" ? (
      <GameFlashCard categoryId={categoryId} />
    ) : gameId === "reading" ? (
      <GameReading categoryId={categoryId} />
    ) : (
      <div>
        Category: {categoryId}
        <br />
        Game: {gameId}
      </div>
    )}
  </GameSessionProvider>
);

export default Game;
