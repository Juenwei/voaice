import { Activity, CheckCircle2 } from "lucide-react";

interface AnalyticsOverviewProps {
  enrolledPrograms: number;
  totalPrograms: number;
  completedGames: number;
  totalGames: number;
  completionRate: number;
}

const AnalyticsOverview = ({
  enrolledPrograms,
  totalPrograms,
  completedGames,
  totalGames,
  completionRate,
}: AnalyticsOverviewProps) => (
  <section className="flex flex-col gap-3 rounded-3xl border border-sky-100 bg-white px-4 py-4 shadow-sm sm:px-5">
    <div className="flex items-center gap-2">
      <Activity className="h-6 w-6 text-blue-500" />
      <h2 className="text-xl font-black tracking-tight text-blue-800 sm:text-2xl">
        Learning Overview
      </h2>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <article className="relative isolate flex min-h-24 items-center gap-3 overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-7 -right-3 -z-10 h-16 w-24 rounded-full bg-emerald-200/60"
        />
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 sm:h-14 sm:w-14">
          <Activity
            aria-hidden="true"
            className="h-7 w-7 text-emerald-600 sm:h-8 sm:w-8"
            strokeWidth={2.5}
          />
        </div>
        <div className="min-w-0">
          <p className="text-xl font-black leading-tight tracking-tight text-blue-800 sm:text-2xl">
            {enrolledPrograms} of {totalPrograms}
          </p>
          <p className="mt-0.5 text-xs font-semibold leading-tight text-slate-500">
            Categories played
          </p>
        </div>
      </article>

      <article className="relative isolate flex min-h-24 items-center gap-3 overflow-hidden rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-7 -right-3 -z-10 h-16 w-24 rounded-full bg-sky-200/60"
        />
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-100 sm:h-14 sm:w-14">
          <CheckCircle2
            aria-hidden="true"
            className="h-7 w-7 text-blue-600 sm:h-8 sm:w-8"
            strokeWidth={2.5}
          />
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <p className="text-xl font-black leading-tight tracking-tight text-blue-800 sm:text-2xl">
              {completionRate.toFixed(1)}%
            </p>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {completedGames}/{totalGames} games
            </span>
          </div>
          <p className="mt-0.5 text-xs font-semibold leading-tight text-slate-500">
            Game completion
          </p>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white"
            role="progressbar"
            aria-label="Game completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, completionRate))}
          >
            <div
              className="h-full rounded-full bg-blue-500 transition-all duration-700 ease-out"
              style={{
                width: `${Math.min(100, Math.max(0, completionRate))}%`,
              }}
            />
          </div>
        </div>
      </article>
    </div>
  </section>
);

export default AnalyticsOverview;
