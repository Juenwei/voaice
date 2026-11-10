import { ArrowRight, Mic, Volume2, Play, X } from "lucide-react";
import { useState } from "react";

interface GameControlsProps {
  disabled?: boolean;
  isListening: boolean;
  onHearIt: () => void;
  onNext: () => void;
  onSpeak: () => void;
  word: string;
  onPlay?: (mode: "normal" | "syllable", speed: number) => void;
}

const GameControls = ({
  disabled,
  isListening,
  onHearIt,
  onNext,
  onSpeak,
  word,
  onPlay,
}: GameControlsProps) => {
  const [showSettings, setShowSettings] = useState(false);
  const [mode, setMode] = useState<"normal" | "syllable">("normal");
  const [speed, setSpeed] = useState(1);

  const handlePlay = () => {
    if (onPlay) {
      onPlay(mode, speed);
    } else {
      onHearIt();
    }
  };

  return (
    <>
      {showSettings && (
        <div className="mb-3 rounded-2xl border border-[#0EB4C9]/20 bg-white p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-700">
              Pronunciation Settings
            </h3>
            <button
              type="button"
              aria-label="Close settings"
              onClick={() => setShowSettings(false)}
              className="rounded-full p-2 hover:bg-slate-100"
            >
              <X className="size-5" />
            </button>
          </div>

          <p className="mb-2 text-sm font-semibold text-slate-600">
            Pronunciation mode
          </p>
          <div className="mb-4 flex gap-2">
            <button
              type="button"
              onClick={() => setMode("normal")}
              className={`flex-1 rounded-xl px-3 py-2 font-semibold ${
                mode === "normal"
                  ? "bg-primary text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => setMode("syllable")}
              className={`flex-1 rounded-xl px-3 py-2 font-semibold ${
                mode === "syllable"
                  ? "bg-primary text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              Syllable
            </button>
          </div>

          <p className="mb-2 text-sm font-semibold text-slate-600">
            Speech speed
          </p>
          <div className="mb-5 flex gap-2">
            {[
              { label: "Slow", value: 0.65 },
              { label: "Medium", value: 1 },
              { label: "Fast", value: 1.3 },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => setSpeed(option.value)}
                className={`flex-1 rounded-xl px-3 py-2 font-semibold ${
                  speed === option.value
                    ? "bg-primary text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handlePlay}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            <Play className="size-5" />
            Play "{word}"
          </button>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-4 rounded-[2rem] border border-[#0EB4C9]/15 bg-[#e9fbfd] px-5 py-3 shadow-[0_16px_45px_rgba(14,180,201,0.10)] sm:mt-4 sm:px-6 sm:py-4">
        <div className="flex flex-col items-center gap-1">
          <button
            aria-label="Hear it"
            className="text-primary hover:bg-primary/10 grid size-12 place-items-center rounded-full bg-white shadow-[0_8px_20px_rgba(14,180,201,0.18)] transition hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 sm:size-14"
            disabled={disabled}
            onClick={() => {
              onHearIt();
              setShowSettings((current) => !current);
            }}
            type="button"
          >
            <Volume2 className="size-5" />
          </button>
          <span className="text-xs font-semibold text-slate-500">
            Hear it
          </span>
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
            Say "{word}"!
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
          <span className="text-xs font-semibold text-slate-500">
            Next
          </span>
        </div>
      </div>
    </>
  );
};

export default GameControls;
