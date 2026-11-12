import type { Child } from "../../data/mock-data";
import {
  Lightbulb,
  ArrowRight,
  Play,
} from "lucide-react";

interface ProgressInsightProps {
  child: Child;
  onContinuePractice: () => void;
}

const ProgressInsight = ({
  child,
  onContinuePractice,
}: ProgressInsightProps) => {
  const isFemale = child.gender.toLowerCase() === "female";
  const isMale = child.gender.toLowerCase() === "male";
  const pronounSubject = isMale ? "He" : isFemale ? "She" : "They";
  const pronounObject = isMale ? "him" : isFemale ? "her" : "them";

  const hasCustomInsight =
    Boolean(child.therapistNote) &&
    child.therapistNote !== "No insight available yet.";

  return (
    <section className="relative flex min-h-[180px] w-full flex-col justify-between gap-3 sm:min-h-[190px] lg:min-h-[195px]">
      {/* Heading and insight text */}
      <div className="relative z-10 w-full lg:w-[62%]">
        <div className="flex items-center gap-3">
          {/* Lightbulb icon beside the title */}
          <Lightbulb className="h-8 w-8 shrink-0 text-amber-500" />

          <h2 className="text-lg font-black leading-tight tracking-tight text-[#174A8B] sm:text-xl">
            {child.name}'s Progress Insight
          </h2>
        </div>

        {/* Insight text */}
        <div className="mt-3">
          {hasCustomInsight ? (
            <p className="text-sm font-medium leading-[1.55] text-blue-700 sm:text-base">
              {child.therapistNote}
            </p>
          ) : (
            <p className="text-sm font-medium leading-[1.55] text-blue-700 sm:text-base">
              {child.name} is showing{" "}
              <span className="font-bold text-emerald-600">
                strong progress
              </span>{" "}
              with sounds at the{" "}
              <span className="font-bold text-emerald-600">
                beginning of words.
              </span>{" "}
              {pronounSubject} is still practising sounds in the{" "}
              <span className="font-bold text-orange-500">
                middle
              </span>{" "}
              and at the{" "}
              <span className="font-bold text-orange-500">
                end of words.
              </span>{" "}
              Short, regular practice can help {pronounObject} build confidence.
            </p>
          )}
        </div>
      </div>

      {/* Let's Play button */}
      <div className="relative z-10 flex justify-end lg:absolute lg:bottom-0 lg:right-0">
        <button
          type="button"
          onClick={onContinuePractice}
          className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 to-orange-300 px-4 py-2.5 font-extrabold text-orange-950 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg sm:gap-3 sm:px-5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>

          <span className="whitespace-nowrap">Let's Play</span>

          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
};

export default ProgressInsight;
