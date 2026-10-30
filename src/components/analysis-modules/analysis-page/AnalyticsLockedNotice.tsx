import { Info, Play } from "lucide-react";

interface AnalyticsLockedNoticeProps {
  userName: string;
  minUnlockCount: number;
  completedGameCount: number;
  onContinueLesson: (destination: string) => void;
}

const AnalyticsLockedNotice = ({
  userName,
  minUnlockCount,
  completedGameCount,
  onContinueLesson,
}: AnalyticsLockedNoticeProps) => (
  <section className="flex flex-col gap-3 rounded-3xl border border-sky-100 bg-sky-50/80 p-4 shadow-sm sm:p-6">
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
        <Info className="h-5 w-5" />
      </div>
      <div>
        <h2 className="text-base font-black tracking-tight text-blue-900 sm:text-lg">
          Why is this report locked?
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
          Complete at least {minUnlockCount} games to unlock detailed
          analytics. Currently completed: {completedGameCount} games.
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={() => onContinueLesson("game-score")}
      className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-orange-300 px-6 py-3.5 text-xs font-extrabold text-orange-950 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:text-sm"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-white">
        <Play className="h-3 w-3 translate-x-0.5 fill-current" />
      </span>
      <span>Continue {userName.split(" ")[0]}&apos;s Next Lesson (/s/)</span>
    </button>
  </section>
);

export default AnalyticsLockedNotice;
