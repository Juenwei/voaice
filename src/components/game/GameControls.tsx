import { ArrowRight, Mic, Volume2 } from "lucide-react";

interface GameControlsProps {
  disabled?: boolean;
  isListening: boolean;
  onHearIt: () => void;
  onNext: () => void;
  onSpeak: () => void;
  word: string;
}

const GameControls = ({
  disabled,
  isListening,
  onHearIt,
  onNext,
  onSpeak,
  word,
}: GameControlsProps) => (
  <div className="mt-3 flex items-center justify-between gap-4 rounded-[2rem] border border-[#0EB4C9]/15 bg-[#e9fbfd] px-5 py-3 shadow-[0_16px_45px_rgba(14,180,201,0.10)] sm:mt-4 sm:px-6 sm:py-4">
    <div className="flex flex-col items-center gap-1">
      <button
        aria-label="Hear it"
        className="text-primary hover:bg-primary/10 grid size-12 place-items-center rounded-full bg-white shadow-[0_8px_20px_rgba(14,180,201,0.18)] transition hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 sm:size-14"
        disabled={disabled}
        onClick={onHearIt}
        type="button"
      >
        <Volume2 className="size-5" />
      </button>
      <span className="text-xs font-semibold text-slate-500">Hear it</span>
    </div>

    <div className="flex flex-col items-center gap-1">
      <button
        aria-label={`Say "${word}"`}
        aria-pressed={isListening}
        className={`grid size-16 place-items-center rounded-full border-4 border-white text-white shadow-[0_10px_28px_rgba(14,180,201,0.35)] transition hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 sm:size-20 ${
          isListening ? "bg-secondary" : "bg-primary"
        }`}
        disabled={disabled}
        onClick={onSpeak}
        type="button"
      >
        <Mic className="size-7 sm:size-8" />
      </button>
      <span className="text-xs font-semibold text-slate-500">
        Say &quot;{word}&quot;!
      </span>
    </div>

    <div className="flex flex-col items-center gap-1">
      <button
        aria-label="Next"
        className="grid size-12 place-items-center rounded-full bg-emerald-500 text-white shadow-[0_8px_20px_rgba(16,185,129,0.35)] transition hover:-translate-y-0.5 hover:bg-emerald-500/90 disabled:pointer-events-none disabled:opacity-50 sm:size-14"
        disabled={disabled}
        onClick={onNext}
        type="button"
      >
        <ArrowRight className="size-5" />
      </button>
      <span className="text-xs font-semibold text-slate-500">Next</span>
    </div>
  </div>
);

export default GameControls;
