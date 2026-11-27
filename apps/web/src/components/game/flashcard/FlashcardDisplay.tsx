import GameMascot from "@/src/components/game/GameMascot";
import type { MascotState } from "@/src/components/game/GameMascot";
import type { FlashcardWord } from "@/src/types/flashcard-word";

interface FlashcardDisplayProps {
  mascot: MascotState;
  word: FlashcardWord;
}

const FlashcardDisplay = ({ mascot, word }: FlashcardDisplayProps) => (
  <div className="overflow-hidden rounded-[2rem] border border-[#0EB4C9]/15 bg-white shadow-[0_16px_45px_rgba(14,180,201,0.10)]">
    {/* Flashcard Image */}
    <div className="relative flex w-full justify-center overflow-hidden bg-white py-3 sm:py-4">
      <img
        alt={word.word}
        className="block h-auto w-[50%] object-contain"
        src={word.image}
      />

      <GameMascot
        message={mascot.message}
        pose={mascot.pose}
        variant={mascot.variant}
      />
    </div>

    {/* Word and Pronunciation Information */}
    <div className="flex flex-col items-center gap-1.5 bg-[#e9fbfd] px-5 py-4 sm:py-5">
      <span className="bg-secondary text-secondary-foreground inline-flex items-center gap-2 rounded-2xl px-5 py-1.5 text-2xl font-black tracking-wide sm:text-3xl">
        {word.syllables.map((syllable, index) => (
          <span
            className="inline-flex items-center gap-2"
            key={`${word.id}-${index}`}
          >
            {index > 0 && (
              <span className="text-amber-500">{"\u2022"}</span>
            )}
            {syllable}
          </span>
        ))}
      </span>

      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 sm:text-sm">
        <span className="rounded-full bg-white px-3 py-1 shadow-sm">
          {word.syllables.length} Syllable
          {word.syllables.length > 1 ? "s" : ""}
        </span>

        <span className="rounded-full bg-white px-3 py-1 shadow-sm">
          {word.phonicsHint}
        </span>
      </div>
    </div>
  </div>
);

export default FlashcardDisplay;