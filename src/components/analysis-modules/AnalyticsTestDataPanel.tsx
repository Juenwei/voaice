/*
 * Temporary local-only Analytics data entry panel.
 * Remove this file before deployment. Its project references are:
 * - AnalysisPage.tsx: import and rendered <AnalyticsTestDataPanel />.
 * - AnalysisPage.tsx / Analysis.tsx: onAnalyticsUpdated callback plumbing.
 * - voaice-server/app/main.py: analytics_test_data_router registration.
 * - voaice-server/app/analytics_test_data.py: insert-only test endpoint.
 * - voaice-server/app/database.py and .env.example: opt-in setting.
 */

import { useState, type FormEvent } from "react";

import type { SodaMetrics } from "@/src/types/analytics";

interface AnalyticsTestDataPanelProps {
  onAnalyticsUpdated: () => void;
}

type ErrorCategory = keyof SodaMetrics;

const ERROR_CATEGORIES: ErrorCategory[] = [
  "substitution",
  "omission",
  "distortion",
  "addition",
];

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const AnalyticsTestDataPanel = ({
  onAnalyticsUpdated,
}: AnalyticsTestDataPanelProps) => {
  const [word, setWord] = useState("");
  const [syllables, setSyllables] = useState("");
  const [phonemes, setPhonemes] = useState("");
  const [soda, setSoda] = useState<Record<ErrorCategory, string>>({
    substitution: "",
    omission: "",
    distortion: "",
    addition: "",
  });
  const [gameScore, setGameScore] = useState("");
  const [errors, setErrors] = useState<Record<ErrorCategory, string>>({
    substitution: "",
    omission: "",
    distortion: "",
    addition: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setIsError(false);

    try {
      if (!API_BASE_URL) {
        throw new Error("VITE_API_BASE_URL must be configured.");
      }

      const response = await fetch(`${API_BASE_URL}/analytics-test-data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word,
          syllables: Number(syllables),
          phonemes: phonemes
            .split(",")
            .map((symbol) => symbol.trim())
            .filter(Boolean),
          soda: Object.fromEntries(
            ERROR_CATEGORIES.map((category) => [
              category,
              Number(soda[category]),
            ])
          ),
          game_score: Number(gameScore),
          errors: Object.fromEntries(
            ERROR_CATEGORIES.map((category) => [
              category,
              errors[category]
                .split(",")
                .map((symbol) => symbol.trim())
                .filter(Boolean),
            ])
          ),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result.detail === "string"
            ? result.detail
            : `Test data submission failed (${response.status}).`
        );
      }

      setMessage(
        `Saved game ${result.game_id} and word ${result.word_id}. Refreshing Analytics…`
      );
      onAnalyticsUpdated();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error ? error.message : "Test data submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <details className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/80 p-4 sm:p-5">
      <summary className="cursor-pointer font-semibold text-amber-950">
        Temporary Analytics Test Data
        <span className="ml-2 text-xs font-normal text-amber-800">
          Local testing only
        </span>
      </summary>
      <form className="mt-4 flex flex-col gap-4" onSubmit={handleSubmit}>
        <p className="text-sm leading-relaxed text-slate-700">
          Appends one completed test game for demo child 2. The SODA values
          shown in Analytics are averaged with the child’s other game records;
          PCC is calculated from the entered phonemes and error flags. The
          backend maps IPA symbols to its phoneme inventory and assigns
          sequence positions, but does not calculate scores while saving. No
          existing records are changed.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Word
            <input
              required
              maxLength={100}
              value={word}
              onChange={(event) => setWord(event.target.value)}
              placeholder="cat (example)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Syllable count
            <input
              required
              type="number"
              min={1}
              max={20}
              step={1}
              value={syllables}
              onChange={(event) => setSyllables(event.target.value)}
              placeholder="1 (cat has 1 syllable)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700 sm:col-span-2">
            Phoneme sequence (comma-separated IPA symbols)
            <input
              required
              value={phonemes}
              onChange={(event) => setPhonemes(event.target.value)}
              placeholder="/k/, /æ/, /t/ (cat)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2"
            />
            <span className="text-xs font-normal text-slate-500">
              Symbols must exist in the database phoneme inventory. Error flags
              below must match a consonant symbol here. Enter in word order;
              include vowels in the sequence.
            </span>
          </label>
        </div>

        <fieldset className="rounded-xl border border-amber-200 bg-white p-3">
          <legend className="px-1 text-sm font-semibold text-slate-700">
            SODA values for this game (0–100)
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ERROR_CATEGORIES.map((category) => (
              <label
                key={category}
                className="flex flex-col gap-1 text-xs font-medium capitalize text-slate-600"
              >
                {category}
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={soda[category]}
                  placeholder={
                    category === "substitution"
                      ? "10"
                      : "0"
                  }
                  onChange={(event) =>
                    setSoda((current) => ({
                      ...current,
                      [category]: event.target.value,
                    }))
                  }
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
            ))}
          </div>
          <label className="mt-3 flex max-w-xs flex-col gap-1 text-xs font-medium text-slate-600">
            Game score (0–100)
            <input
              required
              type="number"
              min={0}
              max={100}
              step="any"
              value={gameScore}
              onChange={(event) => setGameScore(event.target.value)}
              placeholder="85"
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
            />
          </label>
          <p className="mt-2 text-xs text-slate-500 sm:col-span-2">
            Example SODA values: substitution 10, omission 0, distortion 0,
            addition 0. These are stored on this test game and included in the
            average shown with the child’s other games.
          </p>
        </fieldset>

        <fieldset className="rounded-xl border border-slate-200 bg-white p-3">
          <legend className="px-1 text-sm font-semibold text-slate-700">
            Error flags (comma-separated consonant symbols)
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ERROR_CATEGORIES.map((category) => (
              <label
                key={category}
                className="flex flex-col gap-1 text-xs font-medium capitalize text-slate-600"
              >
                {category}
                <input
                  value={errors[category]}
                  onChange={(event) =>
                    setErrors((current) => ({
                      ...current,
                      [category]: event.target.value,
                    }))
                  }
                  placeholder={
                    category === "substitution"
                      ? "/k/ (example)"
                      : category === "omission"
                        ? "/t/ (example)"
                        : "Leave blank if none"
                  }
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            A flag for a phoneme symbol applies to each occurrence of that
            symbol in this word, matching the database’s current JSON flag
            format.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Example for <span className="font-medium">cat</span>: enter{" "}
            <span className="font-medium">/k/</span> under Substitution and
            leave the other categories blank. That marks /k/ incorrect and
            should produce 50% PCC (1 of 2 consonants correct).
          </p>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? "Saving…" : "Append test game"}
          </button>
          {message && (
            <span
              role={isError ? "alert" : "status"}
              className={`text-sm ${isError ? "text-rose-700" : "text-emerald-700"}`}
            >
              {message}
            </span>
          )}
        </div>
      </form>
    </details>
  );
};

export default AnalyticsTestDataPanel;
