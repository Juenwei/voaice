import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

interface GameSessionStats {
  wordsTotal: number;
  wordsPracticed: number;
  attempts: number;
}

interface GameSessionContextValue {
  showResults: boolean;
  stats: GameSessionStats;
  elapsedSeconds: number;
  resetKey: number;
  openResults: () => void;
  reportStats: (stats: Partial<GameSessionStats>) => void;
  tryAgain: () => void;
}

const INITIAL_STATS: GameSessionStats = {
  attempts: 0,
  wordsPracticed: 0,
  wordsTotal: 0,
};

const GameSessionContext = createContext<GameSessionContextValue | null>(null);

export const GameSessionProvider = ({ children }: { children: ReactNode }) => {
  const [showResults, setShowResults] = useState(false);
  const [stats, setStats] = useState<GameSessionStats>(INITIAL_STATS);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const openResults = useCallback(() => {
    setFinishedAt(Date.now());
    setShowResults(true);
  }, []);

  const reportStats = useCallback((partial: Partial<GameSessionStats>) => {
    setStats((current) => ({ ...current, ...partial }));
  }, []);

  const tryAgain = useCallback(() => {
    setStats(INITIAL_STATS);
    setStartedAt(Date.now());
    setFinishedAt(null);
    setShowResults(false);
    setResetKey((current) => current + 1);
  }, []);

  const elapsedSeconds = finishedAt
    ? Math.max(0, Math.round((finishedAt - startedAt) / 1000))
    : 0;

  const value = useMemo(
    () => ({
      elapsedSeconds,
      openResults,
      reportStats,
      resetKey,
      showResults,
      stats,
      tryAgain,
    }),
    [
      showResults,
      stats,
      elapsedSeconds,
      resetKey,
      openResults,
      reportStats,
      tryAgain,
    ]
  );

  return (
    <GameSessionContext.Provider value={value}>
      {children}
    </GameSessionContext.Provider>
  );
};

export const useGameSession = () => {
  const context = useContext(GameSessionContext);

  if (!context) {
    throw new Error("useGameSession must be used within a GameSessionProvider");
  }

  return context;
};
