
import { Search } from "lucide-react";

interface SODAAnalysisProps {
  substitution: number;
  omission: number;
  distortion: number;
  addition: number;
}

const SODAAnalysis = ({
  substitution,
  omission,
  distortion,
  addition,
}: SODAAnalysisProps) => {
  const analyses = [
    {
      label: "Substitution (S)",
      letter: "S",
      value: substitution,
      color: "text-pink-600",
      icon: "bg-pink-500",
      card: "border-pink-100 bg-pink-50",
      progress: "bg-pink-500",
    },
    {
      label: "Omission (O)",
      letter: "O",
      value: omission,
      color: "text-orange-600",
      icon: "bg-orange-500",
      card: "border-orange-100 bg-orange-50",
      progress: "bg-orange-500",
    },
    {
      label: "Distortion (D)",
      letter: "D",
      value: distortion,
      color: "text-purple-600",
      icon: "bg-purple-500",
      card: "border-purple-100 bg-purple-50",
      progress: "bg-purple-500",
    },
    {
      label: "Addition (A)",
      letter: "A",
      value: addition,
      color: "text-blue-600",
      icon: "bg-blue-600",
      card: "border-blue-100 bg-blue-50",
      progress: "bg-blue-600",
    },
  ];

  return (
    <section className="w-full rounded-b-[24px] bg-white px-0 pb-4 pt-3">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-600 text-white">
          <Search className="h-5 w-5" />
        </div>

        {/* Heading and subtitle: 2px gap */}
        <div className="flex flex-col gap-[0px]">
          <h2 className="text-2xl font-semibold leading-tight text-slate-950">
            SODA Analysis
          </h2>

          <p className="text-xs leading-tight text-slate-500">
            Latest Speech Analysis Result
          </p>
        </div>
      </div>

      {/* SODA analysis cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {analyses.map((item) => {
          const progressPercent = Math.min(
            100,
            Math.max(0, item.value)
          );

          return (
            <div
              key={item.letter}
              className={`rounded-[24px] border px-4 py-3 ${item.card}`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white ${item.icon}`}
                >
                  {item.letter}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-slate-800">
                      {item.label}
                    </h3>

                    <span className={`text-sm font-bold ${item.color}`}>
                      {item.value}%
                    </span>
                  </div>

                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-white"
                    role="progressbar"
                    aria-label={`${item.label} percentage`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressPercent}
                  >
                    <div
                      className={`h-full rounded-full ${item.progress}`}
                      style={{
                        width: `${progressPercent}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default SODAAnalysis;
