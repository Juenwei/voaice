
import {
  Gamepad2,
  Play,
  Mic,
  BookOpen,
  Star,
  Clock,
  Loader2,
} from "lucide-react";

import type { ContinuePracticeItem } from "../../types/continue-practice";

interface ContinuePracticeProps {
  activities: ContinuePracticeItem[];
  loading: boolean;
  error: string | null;
  onContinuePractice: (activity: ContinuePracticeItem) => void;
}

const cardStyles: Record<
  string,
  {
    card: string;
    badge: string;
    progress: string;
    button: string;
  }
> = {
  fruits: {
    card: "border-orange-200 bg-orange-50",
    badge: "bg-orange-100 text-orange-700",
    progress: "bg-orange-500",
    button: "bg-orange-500 hover:bg-orange-600",
  },
  transportation: {
    card: "border-sky-200 bg-sky-50",
    badge: "bg-sky-100 text-sky-700",
    progress: "bg-blue-500",
    button: "bg-blue-600 hover:bg-blue-700",
  },
  animals: {
    card: "border-pink-200 bg-pink-50",
    badge: "bg-pink-100 text-pink-600",
    progress: "bg-pink-500",
    button: "bg-pink-500 hover:bg-pink-600",
  },
  activities: {
    card: "border-purple-200 bg-purple-50",
    badge: "bg-purple-100 text-purple-700",
    progress: "bg-purple-500",
    button: "bg-purple-600 hover:bg-purple-700",
  },
};

const ContinuePractice = ({
  activities,
  loading,
  error,
  onContinuePractice,
}: ContinuePracticeProps) => {

  // Remove duplicate game sessions.
  // Each gameId should only appear once.
  const uniqueActivities = Array.from(
    new Map(
      activities.map((activity) => [
        activity.gameId,
        activity,
      ])
    ).values()
  );

  // Sort latest games first and display maximum 4 games.
  const latestActivities = uniqueActivities
    .sort((a, b) => {
      const dateA = new Date(a.lastPlayedAt).getTime();
      const dateB = new Date(b.lastPlayedAt).getTime();

      return dateB - dateA;
    })
    .slice(0, 4);

  return (
    <section className="relative isolate w-full overflow-hidden rounded-[24px] border border-amber-100 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 p-3 sm:p-4">

      {/* Decorative stars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <Star className="absolute left-[25%] top-2 h-4 w-4 fill-amber-300 text-amber-300/70" />
        <Star className="absolute left-[36%] top-4 h-3.5 w-3.5 fill-amber-300 text-amber-300/70" />
        <Star className="absolute left-[49%] top-2 h-4 w-4 fill-amber-300 text-amber-300/70" />
        <Star className="absolute left-[63%] top-4 h-3.5 w-3.5 fill-amber-300 text-amber-300/70" />
        <Star className="absolute right-[24%] top-2 h-4 w-4 fill-amber-300 text-amber-300/70" />
        <Star className="absolute right-[10%] top-4 h-3.5 w-3.5 fill-amber-300 text-amber-300/70" />
      </div>

      {/* Header */}
      <div className="relative z-10 mb-3 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-800">
          <Gamepad2 className="h-5 w-5" />
        </div>

        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-lg font-black leading-tight tracking-tight text-orange-950 sm:text-xl">
            Continue Practice
          </h2>

          <p className="text-[11px] font-medium leading-tight text-blue-700 sm:text-xs">
            Pick up where you left off and keep learning!
          </p>
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="relative z-10 flex items-center justify-center gap-2 rounded-xl bg-white/70 p-5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-orange-500" />
          Loading your practice sessions...
        </div>
      ) : error ? (
        /* Error */
        <div className="relative z-10 rounded-xl bg-white/70 p-4 text-sm font-medium text-red-600">
          Unable to load practice sessions. Please try again later.
        </div>
      ) : latestActivities.length > 0 ? (
        /* Display actual game sessions */
        <div className="relative z-10 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">

          {latestActivities.map((item) => {
            const categoryKey = item.categoryName.toLowerCase();

            const style =
              cardStyles[categoryKey] ?? cardStyles.activities;

            const progressPercent =
              item.totalCards > 0
                ? Math.min(
                    100,
                    Math.round(
                      (item.currentCard / item.totalCards) * 100
                    )
                  )
                : 0;

            const isReadAloud =
              item.type === "Read-Out-Loud";

            return (
              <article
                key={item.gameId}
                className={`flex min-w-0 items-center gap-2 rounded-2xl border p-2 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${style.card}`}
              >
                {/* Category image */}
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white bg-white sm:h-[68px] sm:w-[68px]">
                  <img
                    src={item.image}
                    alt={item.categoryName}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Category details */}
                <div className="flex min-w-0 flex-1 flex-col gap-1">

                  {/* Game type */}
                  <span
                    className={`inline-flex w-fit max-w-full items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold leading-none ${style.badge}`}
                  >
                    {isReadAloud ? (
                      <BookOpen className="h-3 w-3 shrink-0" />
                    ) : (
                      <Mic className="h-3 w-3 shrink-0" />
                    )}

                    <span className="truncate">
                      {item.type}
                    </span>
                  </span>

                  {/* Category name */}
                  <h3 className="truncate text-sm font-black leading-tight text-blue-800">
                    {item.categoryName}
                  </h3>

                  {/* Progress bar */}
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-white"
                    role="progressbar"
                    aria-label={`${item.categoryName} practice progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressPercent}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${style.progress}`}
                      style={{
                        width: `${progressPercent}%`,
                      }}
                    />
                  </div>

                  {/* Completed words */}
                  <p className="truncate text-[9px] font-medium leading-tight text-slate-500">
                    {item.currentCard} of {item.totalCards} words completed
                  </p>

                  {/* Last played date */}
                  <p className="flex items-center gap-1 text-[9px] font-medium leading-tight text-slate-500">
                    <Clock className="h-3 w-3 shrink-0" />

                    {new Date(item.lastPlayedAt).toLocaleDateString(
                      "en-GB",
                      {
                        day: "2-digit",
                        month: "short",
                      }
                    )}
                  </p>
                </div>

                {/* Continue game button */}
                <button
                  type="button"
                  onClick={() => onContinuePractice(item)}
                  aria-label={`Continue ${item.categoryName} ${item.type} practice`}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${style.button}`}
                >
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        /* Empty state */
        <p className="relative z-10 rounded-xl bg-white/70 p-4 text-sm font-medium text-slate-600">
          No recent practice yet. Choose an activity to start learning!
        </p>
      )}
    </section>
  );
};

export default ContinuePractice;
