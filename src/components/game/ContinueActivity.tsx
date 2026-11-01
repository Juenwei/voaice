import { useLocation } from "react-router-dom";

import Activity from "@/src/pages/Activity";
import Game from "@/src/components/game/Game";

interface ContinueActivityState {
  categoryId?: string;
  gameId?: string;
}

export default function ContinueActivity() {
  const location = useLocation();

  const state = location.state as ContinueActivityState | null;

  if (state?.categoryId && state?.gameId) {
    return (
      <Game
        categoryId={state.categoryId}
        gameId={state.gameId}
        generatedContent={null} //TODO: TEMP, Please fix it
      />
    );
  }

  return <Activity />;
}