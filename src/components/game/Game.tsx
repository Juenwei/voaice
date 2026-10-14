import GameFlashCard from "@/src/components/game/GameFlashcard";
import GameReading from "@/src/components/game/GameReading";
import { GameSessionProvider } from "@/src/context/GameSessionContext";

interface GameProps {
  categoryId: string;
  gameId: string;
}

const Game = ({ categoryId, gameId }: GameProps) => (
  <GameSessionProvider>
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
