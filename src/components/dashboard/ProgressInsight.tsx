
import { useState, useEffect } from "react";
import type { Child } from "../../types/child";
import { Lightbulb, ArrowRight, Play } from "lucide-react";

interface ProgressInsightProps {
  child: Child;
  onContinuePractice: () => void;
}

interface AnalyticsResponse {
  child_id: number;
  insight: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ""
).replace(/\/$/, "");

const DEFAULT_INSIGHT =
  "Complete a practice session to discover your child's personalised speech progress and recommendations.";

const ProgressInsight = ({
  child,
  onContinuePractice,
}: ProgressInsightProps) => {
  const [insight, setInsight] = useState(DEFAULT_INSIGHT);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const childId = Number(child.id);

    if (!child.id || !Number.isInteger(childId) || childId <= 0) {
      setInsight(DEFAULT_INSIGHT);
      return;
    }

    const controller = new AbortController();

    const fetchChildInsight = async () => {
      try {
        setLoading(true);

        const response = await fetch(
          `${API_BASE_URL}/api/v1/analytics/${childId}`,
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
            `Failed to load child insight (${response.status})`
          );
        }

        const data: AnalyticsResponse = await response.json();

        setInsight(
          typeof data.insight === "string" && data.insight.trim()
            ? data.insight
            : DEFAULT_INSIGHT
        );
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        console.error("Unable to fetch child insight:", error);
        setInsight(DEFAULT_INSIGHT);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchChildInsight();

    return () => controller.abort();
  }, [child.id]);

  return (
    <section className="relative flex min-h-[180px] w-full flex-col justify-between gap-3 sm:min-h-[190px] lg:min-h-[195px]">
      {/* Heading and Insight */}
      <div className="relative z-10 w-full lg:w-[62%]">
        <div className="flex items-center gap-3">
          <Lightbulb className="h-8 w-8 shrink-0 text-amber-500" />

          <h2 className="text-lg font-black leading-tight tracking-tight text-[#174A8B] sm:text-xl">
            {child.name}'s Progress Insight
          </h2>
        </div>

        <div className="mt-3">
          <p className="text-sm font-medium leading-[1.55] text-blue-700 sm:text-base">
            {loading
              ? `Preparing ${child.name}'s progress insight...`
              : insight}
          </p>
        </div>
      </div>

      {/* Let's Play Button */}
      <div className="relative z-10 flex justify-end lg:absolute lg:bottom-0 lg:right-0">
        <button
          type="button"
          onClick={onContinuePractice}
          className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 to-orange-300 px-4 py-2.5 font-extrabold text-orange-950 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg sm:gap-3 sm:px-5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>

          <span className="whitespace-nowrap">
            Let's Play
          </span>

          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
};

export default ProgressInsight;
