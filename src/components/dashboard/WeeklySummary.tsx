
import { useEffect, useState } from "react";
import {
  AudioLines,
  BookOpen,
  Clock,
  Flame,
  Target,
} from "lucide-react";

import { useChild } from "../../context/ChildContext";

interface AnalyticsWord {
  id: number;
  word: string;
}

interface AnalyticsResponse {
  child_id: number;
  total_games: number;
  completed_games: number;
  overall_pcc: number | null;
  total_practice_seconds?: number | null;
  groups: {
    syllabus: string;
    words: AnalyticsWord[];
  }[];
}

interface WeeklyStats {
  wordsPractised: number;
  sessions: number;
  accuracy: number;
  minutes: number | null;
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const formatPracticeTime = (minutes: number | null): string => {
  if (minutes === null) return "Not tracked";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }

  return `${minutes} min`;
};

const WeeklySummary = () => {
  const { selectedChild, loading: childLoading } = useChild();

  const [stats, setStats] = useState<WeeklyStats>({
    wordsPractised: 0,
    sessions: 0,
    accuracy: 0,
    minutes: null,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (childLoading) return;

    const childId = Number(selectedChild?.id);

    if (
      !selectedChild?.id ||
      !Number.isInteger(childId) ||
      childId <= 0
    ) {
      setStats({
        wordsPractised: 0,
        sessions: 0,
        accuracy: 0,
        minutes: null,
      });

      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchWeeklySummary = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `${API_BASE_URL}/analytics/${childId}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to load practice summary (${response.status})`
          );
        }

        const data: AnalyticsResponse = await response.json();

        console.log("Practice analytics response:", data);

        // Count unique words
        const uniqueWordIds = new Set<number>();

        data.groups?.forEach((group) => {
          group.words?.forEach((word) => {
            uniqueWordIds.add(word.id);
          });
        });

        // Calculate practice time only when backend provides duration
        const totalMinutes =
          typeof data.total_practice_seconds === "number"
            ? Math.floor(data.total_practice_seconds / 60)
            : null;

        setStats({
          wordsPractised: uniqueWordIds.size,
          sessions: Number(data.completed_games ?? 0),
          accuracy: Number(data.overall_pcc ?? 0),
          minutes: totalMinutes,
        });
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
          return;
        }

        console.error("Practice summary error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load practice summary."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchWeeklySummary();

    return () => controller.abort();
  }, [selectedChild?.id, childLoading]);

  const cards = [
    {
      title: "Words practised",
      value: String(stats.wordsPractised),
      icon: BookOpen,
      cardColor: "bg-emerald-50",
      borderColor: "border-emerald-100",
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600",
      decoration: "bg-emerald-200/60",
    },
    {
      title: "Practice accuracy",
      value: `${stats.accuracy.toFixed(1)}%`,
      icon: Target,
      cardColor: "bg-orange-50",
      borderColor: "border-orange-100",
      iconBg: "bg-orange-100",
      iconColor: "text-orange-500",
      decoration: "bg-orange-200/60",
    },
    {
      title: "Completed sessions",
      value: String(stats.sessions),
      icon: Flame,
      cardColor: "bg-purple-50",
      borderColor: "border-purple-100",
      iconBg: "bg-purple-100",
      iconColor: "text-purple-600",
      decoration: "bg-purple-200/60",
    },
    {
      title: "Total practice time",
      value: formatPracticeTime(stats.minutes),
      icon: Clock,
      cardColor: "bg-sky-50",
      borderColor: "border-sky-100",
      iconBg: "bg-sky-100",
      iconColor: "text-blue-600",
      decoration: "bg-sky-200/60",
    },
  ];

  return (
    <section className="flex w-full flex-col gap-3">

      {/* Header */}
      <div className="flex items-center gap-2">
        <AudioLines className="h-6 w-6 text-blue-500" />

        <div>
          <h2 className="text-xl font-black tracking-tight text-blue-800 sm:text-2xl">
            Practice Overview
          </h2>

          <p className="text-xs text-slate-500">
            All-time practice performance
          </p>
        </div>
      </div>

      {/* Loading */}
      {(childLoading || loading) && (
        <div className="py-6 text-center text-sm text-slate-500">
          Loading practice statistics...
        </div>
      )}

      {/* Error */}
      {!childLoading && !loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* No child selected */}
      {!childLoading && !loading && !error && !selectedChild && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          Please select a child profile to view practice statistics.
        </div>
      )}

      {/* Statistic Cards */}
      {!childLoading && !loading && !error && selectedChild && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <article
                key={card.title}
                className={`relative isolate flex min-h-[88px] items-center gap-3 overflow-hidden rounded-2xl border ${card.borderColor} ${card.cardColor} px-3 py-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:min-h-[96px] sm:px-4`}
              >
                {/* Decorative background */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-7 -right-3 -z-10 h-16 w-24 rounded-full ${card.decoration} opacity-60`}
                />

                {/* Icon */}
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.iconBg} sm:h-14 sm:w-14`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-7 w-7 ${card.iconColor} sm:h-8 sm:w-8`}
                    strokeWidth={2.5}
                  />
                </div>

                {/* Statistic */}
                <div className="relative min-w-0 flex-1">
                  <p className="text-xl font-black leading-tight tracking-tight text-blue-800 sm:text-2xl">
                    {card.value}
                  </p>

                  <p className="mt-0.5 text-xs font-semibold leading-tight text-slate-500">
                    {card.title}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default WeeklySummary;
