import { ArrowRight, RotateCcw, Star } from "lucide-react";
import { useNavigate } from "react-router";

import { useGameSession } from "@/src/context/GameSessionContext";

const TOTAL_STARS = 3;

const formatElapsed = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
};

const getStarsEarned = (wordsPracticed: number, wordsTotal: number) => {
  const completionRatio = wordsPracticed / Math.max(wordsTotal, 1);

  if (completionRatio >= 1) {
    return 3;
  }
  if (completionRatio >= 0.5) {
    return 2;
  }
  if (wordsPracticed > 0) {
    return 1;
  }
  return 0;
};

const GameResults = () => {
  const navigate = useNavigate();
  const { elapsedSeconds, showResults, stats, tryAgain } = useGameSession();

  if (!showResults) {
    return null;
  }

  const starsEarned = getStarsEarned(stats.wordsPracticed, stats.wordsTotal);

  const handleContinue = () => {
    navigate("/activity");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-[2rem] border border-[#0EB4C9]/15 bg-white p-6 text-center shadow-[0_24px_60px_rgba(15,23,42,0.25)] sm:p-8">
        <p className="text-primary text-xs font-bold tracking-wide uppercase">
          Great job!
        </p>
        <h2 className="mt-1 text-2xl font-black text-slate-800 sm:text-3xl">
          Session Complete
        </h2>

        <div className="mt-4 flex items-center justify-center gap-2">
          {Array.from({ length: TOTAL_STARS }, (_, starIndex) => (
            <Star
              className={
                starIndex < starsEarned
                  ? "size-9 fill-[#F59E0B] text-[#F59E0B] sm:size-10"
                  : "size-9 fill-slate-200 text-slate-200 sm:size-10"
              }
              key={`star-${starIndex}`}
            />
          ))}
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-[#e9fbfd] p-3">
          <div>
            <p className="text-lg font-black text-slate-800 sm:text-xl">
              {stats.wordsPracticed}
            </p>
            <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
              Words
            </p>
          </div>
          <div>
            <p className="text-lg font-black text-slate-800 sm:text-xl">
              {stats.attempts}
            </p>
            <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
              Attempts
            </p>
          </div>
          <div>
            <p className="text-lg font-black text-slate-800 sm:text-xl">
              {formatElapsed(elapsedSeconds)}
            </p>
            <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
              Time
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            className="border-primary/20 text-primary hover:bg-primary/10 flex flex-1 items-center justify-center gap-1.5 rounded-full border bg-white px-4 py-2.5 text-sm font-bold transition"
            onClick={tryAgain}
            type="button"
          >
            <RotateCcw className="size-4" />
            Try Again
          </button>
          <button
            className="bg-primary hover:bg-primary/90 flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold text-[#FFF7E6] shadow-md transition"
            onClick={handleContinue}
            type="button"
          >
            Continue
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameResults;
