
import { Navigate, useLocation } from "react-router-dom";

interface ResumeGameState {
  categoryId?: number;
  gameId?: number;
  gameSessionId?: number;
  childId?: number;
}

export default function ResumeGame() {
  const location = useLocation();

  const state = location.state as ResumeGameState | null;

  const gameSessionId = Number(state?.gameSessionId);
  const childId = Number(state?.childId);

  // Validate saved game session ID
  if (
    !Number.isSafeInteger(gameSessionId) ||
    gameSessionId <= 0
  ) {
    return (
      <Navigate
        to="/dashboard"
        replace
        state={{
          error: "Unable to resume this game. Please try again.",
        }}
      />
    );
  }

  // Redirect to GamePage in resume mode
  return (
    <Navigate
      to={`/ingame?mode=resume&game_id=${gameSessionId}`}
      replace
      state={{
        mode: "resume",
        game_id: gameSessionId,
        ...(Number.isSafeInteger(childId) && childId > 0
          ? { child_id: childId }
          : {}),
      }}
    />
  );
}
