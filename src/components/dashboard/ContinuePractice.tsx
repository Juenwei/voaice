import { Button } from "@/components/ui/button";
import React from "react";

interface Activity {
  currentCard: number;
  totalCards: number;
  type: string;
  title: string;
  img: string;
}

interface ContinuePracticeProps {
  activity: Activity;
  onContinuePractice: () => void;
}

const ContinuePractice: React.FC<ContinuePracticeProps> = ({
  activity,
  onContinuePractice,
}) => {
  const { currentCard, totalCards, type, title, img } = activity;

  const progressPercent =
    totalCards > 0 ? Math.round((currentCard / totalCards) * 100) : 0;

  return (
    <section className="flex w-full flex-col gap-4">
      <div className="text-xl leading-tight font-bold">
        Continue Practice
      </div>

      <div className="flex w-full items-center justify-between gap-6 rounded-2xl border border-[#DCEDEF] bg-[#EFFBFC] p-5 max-[768px]:flex-col max-[768px]:items-stretch max-[480px]:p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center">
            <span className="rounded-full bg-[#172033] px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-white uppercase">
              {type}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DCEDEF] bg-white p-1 shadow-[0_1px_3px_rgba(0,0,0,0.04)] max-[480px]:h-12 max-[480px]:w-12">
              <img
                src={img}
                alt={title}
                className="h-full w-full rounded-lg object-cover"
              />
            </div>

            <div className="flex min-w-0 flex-col">
              <h3 className="m-0 truncate text-[17px] font-bold whitespace-nowrap text-[#172033] max-[480px]:text-base">
                {title}
              </h3>

              <span className="mt-0.5 text-xs font-medium text-[#5A6E78] max-[480px]:hidden">
                Interactive phoneme articulation practice
              </span>
            </div>
          </div>

          <div className="flex w-full max-w-[576px] flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-[#5A6E78]">Progress</span>

              <span className="font-bold text-[#172033]">
                {currentCard} / {totalCards} cards ({progressPercent}%)
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#DCEDEF] bg-white">
              <div
                className="h-full rounded-full bg-[#0EB4C9] transition-[width] duration-500 ease-in-out"
                style={{
                  width: `${progressPercent}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center max-[768px]:w-full">
            <Button variant="secondary" onClick={onContinuePractice}>
                Continue Practice →
            </Button>
          {/* <button
            type="button"
            onClick={onContinuePractice}
            className="inline-flex items-center justify-center rounded-full border-0 bg-[#0EB4C9] px-7 py-3 text-sm font-bold text-white shadow-[0_4px_14px_rgba(14,180,201,0.25)] transition duration-200 hover:brightness-105 active:scale-[0.98] max-[768px]:w-full"
          >
            Continue Practice →
          </button> */}
        </div>
      </div>
    </section>
  );
};

export default ContinuePractice;
