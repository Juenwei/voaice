import { useLocation } from "react-router-dom";

import Activity from "@/src/pages/Activity";
import Game from "@/src/components/game/Game";

interface ContinueActivityState {
  categoryId?: number;
  gameId?: number;
  gameSessionId?: number;
}

export default function ContinueActivity() {
  const location = useLocation();

  const state = location.state as ContinueActivityState | null;
  const categoryId = state?.categoryId;
  const gameId = state?.gameId;

  if (
    typeof categoryId === "number" &&
    Number.isSafeInteger(categoryId) &&
    categoryId > 0 &&
    typeof gameId === "number" &&
    Number.isSafeInteger(gameId) &&
    gameId > 0
  ) {
    return (
      <Game
        categoryId={categoryId}
        gameId={gameId}
        generatedContent={null} //TODO: TEMP, Please fix it
      />
    );
  }

  return <Activity />;
}