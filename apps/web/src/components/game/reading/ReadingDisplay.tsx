import GameMascot from "@/src/components/game/GameMascot";
import type { MascotState } from "@/src/components/game/GameMascot";
import type { ReadingSentence } from "@/src/types/reading-sentence";

type HighlightMode = "playback" | "recording";

interface ReadingDisplayProps {
  activeWordIndex: number | null;
  highlightMode: HighlightMode;
  mascot: MascotState;
  sentence: ReadingSentence;
}

const ReadingDisplay = ({
  activeWordIndex,
  highlightMode,
  mascot,
  sentence,
}: ReadingDisplayProps) => (
  <div className="overflow-hidden rounded-[2rem] border border-[#0EB4C9]/15 bg-white shadow-[0_16px_45px_rgba(14,180,201,0.10)]">
    <div className="relative w-full overflow-hidden">
      <img
        alt={sentence.words[sentence.targetWordIndex]}
        className="h-40 w-full object-contain bg-[#e2f8fb] sm:h-52"
        src={sentence.image}
      />
      <GameMascot
        message={mascot.message}
        pose={mascot.pose}
        variant={mascot.variant}
      />
    </div>

    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 bg-[#e9fbfd] px-5 py-4 text-xl font-bold sm:py-5 sm:text-2xl">
      {sentence.words.map((word, index) => {
        const isTarget = index === sentence.targetWordIndex;
        const isActive = index === activeWordIndex;

        if (isTarget) {
          return (
            <span
              className={`bg-secondary text-secondary-foreground inline-block rounded-2xl px-3 py-1 transition ${
                isActive ? "ring-secondary/40 scale-105 ring-4" : ""
              }`}
              key={`${sentence.id}-${index}`}
            >
              {word}
            </span>
          );
        }

        const activeClassName =
          highlightMode === "recording"
            ? "scale-105 bg-secondary/20 text-[#a96200]"
            : "scale-105 bg-primary/15 text-primary";

        return (
          <span
            className={`inline-block rounded-lg px-1.5 py-0.5 transition ${
              isActive ? activeClassName : "text-slate-300"
            }`}
            key={`${sentence.id}-${index}`}
          >
            {word}
          </span>
        );
      })}
    </div>
  </div>
);

export default ReadingDisplay;
