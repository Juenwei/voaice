import {
  Activity,
  AlertCircle,
  ArrowRight,
  AudioLines,
  CheckCircle2,
  ChevronLeft,
  Volume2,
  X,
} from "lucide-react";
import { useRef, useState } from "react";

import type {
  AnalyticsWord,
  PhonemeMetric,
  SyllabusGroup,
} from "@/src/types/analytics";
import { Button } from "@/components/ui/button";
import AnalyticsPanel from "./analysis-page/AnalyticsPanel";
import AnalyticsSectionHeader from "./analysis-page/AnalyticsSectionHeader";

export interface LessonProgressPageProps {
  groups: SyllabusGroup[];
  phonemes: PhonemeMetric[];
  overallPcc: number | null;
  onNavigate?: (destination: string) => void;
}

const getIpa = (word: AnalyticsWord) =>
  word.phonemes.length
    ? `/${word.phonemes
        .map((phoneme) => phoneme.value.replaceAll("/", ""))
        .join("")}/`
    : "No phoneme mapping";

const formatPhoneme = (value: string) => value.replaceAll("/", "");

const getWordErrors = (word: AnalyticsWord) =>
  [...new Set(word.phonemes.flatMap((phoneme) => phoneme.error_types))];

const formatSyllableCount = (value: string) => {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 0) {
    return value;
  }
  return `${count} ${count === 1 ? "syllable" : "syllables"}`;
};

const LessonProgressPage = ({
  groups,
  phonemes,
  overallPcc,
  onNavigate,
}: LessonProgressPageProps) => {
  const [grouping, setGrouping] = useState<"syllables" | "phonemes">(
    "syllables"
  );
  const [activeFilter, setActiveFilter] = useState<"all" | "errors">("all");
  const [selectedGroup, setSelectedGroup] = useState<SyllabusGroup | null>(null);
  const [playingWord, setPlayingWord] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const allWords = groups.flatMap((group) => group.words);
  const wordsWithErrors = allWords.filter((word) => getWordErrors(word).length);
  const filteredGroups = groups
    .map((group) => ({
      ...group,
      words:
        activeFilter === "errors"
          ? group.words.filter((word) => getWordErrors(word).length > 0)
          : group.words,
    }))
    .filter((group) => group.words.length > 0);
  const targetPhonemeCount = new Set(
    allWords.flatMap((word) =>
      word.phonemes
        .filter((phoneme) => phoneme.value)
        .map((phoneme) => phoneme.value)
    )
  ).size;
  const phonemeGroups = phonemes
    .map((phoneme) => {
      const occurrences = allWords.flatMap((word) =>
        word.phonemes
          .filter((occurrence) => occurrence.value === phoneme.value)
          .map((occurrence) => ({ word, occurrence }))
      );
      return { ...phoneme, occurrences };
    })
    .filter((phoneme) => phoneme.occurrences.length > 0)
    .sort((left, right) => (left.accuracy ?? 101) - (right.accuracy ?? 101));
  const visiblePhonemeGroups = phonemeGroups.filter(
    (phoneme) =>
      activeFilter === "all" ||
      phoneme.occurrences.some(
        ({ occurrence }) => occurrence.error_types.length > 0
      )
  );
  const phonemesWithErrors = phonemeGroups.filter((phoneme) =>
    phoneme.occurrences.some(
      ({ occurrence }) => occurrence.error_types.length > 0
    )
  ).length;

  const playWordAudio = async (word: AnalyticsWord) => {
    const audio = audioRef.current;
    if (!audio || !word.audio_url) {
      return;
    }

    setAudioError(null);
    setPlayingWord(word.id);
    audio.src = word.audio_url;
    try {
      await audio.play();
    } catch {
      setPlayingWord(null);
      setAudioError(`Unable to play audio for "${word.word}".`);
    }
  };

  return (
    <div className="analysis-page flex min-h-screen w-full flex-col items-center justify-start bg-teal-50 px-4 py-4 font-sans text-slate-800 sm:px-6 sm:py-6 lg:px-8">
      <div className="flex w-full max-w-7xl flex-col gap-4">
        <AnalyticsPanel className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AnalyticsSectionHeader
              title="Vocabulary Articulation Breakdown"
              icon={<AudioLines className="h-5 w-5" />}
              iconClassName="bg-gradient-to-br from-sky-500 to-blue-600 text-white"
              isUnlocked
              tooltip={{
                title: "Vocabulary Articulation Breakdown",
                badge: "Game Data",
                description:
                  "Review completed-game PCC and phoneme errors grouped either by the word's syllable count or by target phoneme.",
                bullets: [
                  "PCC weights each attempted consonant occurrence equally.",
                  "SODA flags show the error categories recorded for each target phoneme.",
                  "Play the stored whole-word pronunciation audio where available.",
                ],
              }}
            />
            <Button
              variant="outline"
              onClick={() => onNavigate?.("analysis")}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-blue-200 bg-white/90 font-semibold text-blue-700 shadow-sm hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back to Analysis</span>
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800">
              {targetPhonemeCount} unique phoneme types
            </span>
            <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              Overall PCC{" "}
              {overallPcc === null ? "unavailable" : `${overallPcc.toFixed(1)}%`}
            </span>
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel>
        <div className="flex w-full flex-col gap-3">
          <div className="text-base font-black text-blue-900">
            Choose how to group results
          </div>
          <div
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            role="group"
            aria-label="Choose analytics grouping"
          >
            <button
              type="button"
              onClick={() => {
                setGrouping("syllables");
                setActiveFilter("all");
              }}
              aria-pressed={grouping === "syllables"}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                grouping === "syllables"
                  ? "border-emerald-200 bg-emerald-50 text-blue-900 shadow-sm"
                  : "border-sky-100 bg-sky-50/60 text-slate-700 hover:border-sky-200 hover:bg-sky-50"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  grouping === "syllables"
                    ? "bg-emerald-500 text-white"
                    : "bg-white text-sky-600"
                }`}
              >
                <Activity className="h-5 w-5" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-bold">By syllable count</span>
                <span className="text-xs font-normal text-slate-500">
                  Compare words by number of syllables
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setGrouping("phonemes");
                setActiveFilter("all");
              }}
              aria-pressed={grouping === "phonemes"}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                grouping === "phonemes"
                  ? "border-sky-200 bg-sky-50 text-blue-900 shadow-sm"
                  : "border-sky-100 bg-sky-50/60 text-slate-700 hover:border-sky-200 hover:bg-sky-50"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  grouping === "phonemes"
                    ? "bg-sky-500 text-white"
                    : "bg-white text-sky-600"
                }`}
              >
                <Volume2 className="h-5 w-5" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-bold">By phoneme</span>
                <span className="text-xs font-normal text-slate-500">
                  Find specific sounds that need practice
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {grouping === "syllables" ? (
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`cursor-pointer rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                activeFilter === "all"
                  ? "border border-blue-200 bg-blue-700 text-white shadow-sm"
                  : "border border-blue-100 bg-white text-blue-700 hover:bg-blue-50"
              }`}
            >
              All Syllable Counts ({groups.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`cursor-pointer rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                activeFilter === "all"
                  ? "border border-blue-200 bg-blue-700 text-white shadow-sm"
                  : "border border-blue-100 bg-white text-blue-700 hover:bg-blue-50"
              }`}
            >
              All Consonant Phonemes ({phonemeGroups.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveFilter("errors")}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
              activeFilter === "errors"
                ? "border border-rose-200 bg-rose-600 text-white shadow-sm"
                : "border border-rose-100 bg-white text-rose-700 hover:bg-rose-50"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            {grouping === "syllables"
              ? `Words with flagged errors (${wordsWithErrors.length})`
              : `Phonemes with flagged errors (${phonemesWithErrors})`}
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          {grouping === "syllables" &&
            filteredGroups.map((group) => (
            <div
              key={group.syllabus}
              className="flex flex-col gap-3.5 rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/60 to-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 sm:items-center">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-emerald-100 bg-emerald-100 text-emerald-700">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xl font-black text-blue-900">
                      {formatSyllableCount(group.syllabus)}
                    </div>
                    <p className="text-xs text-slate-500">
                      {group.words.length} words · {group.correct_consonants}/
                      {group.attempted_consonants} consonants correct
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-lg font-black tabular-nums text-emerald-800 sm:text-xl">
                  {group.score === null ? "—" : `${group.score.toFixed(1)}%`}
                </span>
              </div>

              <div
                className="h-2 overflow-hidden rounded-full bg-white"
                role="progressbar"
                aria-label={`${formatSyllableCount(group.syllabus)} PCC`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(100, Math.max(0, group.score ?? 0))}
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-700 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(0, group.score ?? 0))}%`,
                  }}
                />
              </div>

              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Words and target phonemes</span>
                  <span>Word audio</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.words.map((word) => {
                    const hasErrors = getWordErrors(word).length > 0;
                    return (
                      <div
                        key={word.id}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                          hasErrors
                            ? "border-rose-200/80 bg-rose-50 text-rose-800"
                            : "border-sky-100 bg-white text-slate-700"
                        }`}
                      >
                        <span className="font-semibold">{word.word}</span>
                        <span className="font-mono text-[11px] opacity-80">
                          {getIpa(word)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Play audio for ${word.word}`}
                          disabled={!word.audio_url}
                          onClick={() => void playWordAudio(word)}
                          className="ml-1 rounded-full p-1 text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:text-slate-300"
                          title={word.audio_url ? `Play ${word.word}` : "Audio unavailable"}
                        >
                          <Volume2
                            className={`h-3.5 w-3.5 ${
                              playingWord === word.id ? "animate-pulse" : ""
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
                {audioError && (
                  <p className="mt-2 text-xs text-rose-700" role="alert">
                    {audioError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-500">
                  {group.attempted_consonants > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-slate-400" />
                  )}
                  {group.attempted_consonants} consonant occurrences analyzed
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-orange-300 px-4 py-2 text-xs font-extrabold text-orange-950 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span>Check Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {grouping === "phonemes" &&
            visiblePhonemeGroups.map((phoneme) => (
              <div
                key={phoneme.value}
                className="flex flex-col gap-3.5 rounded-3xl border border-sky-100 bg-gradient-to-br from-white via-sky-50/60 to-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 sm:items-center">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sky-100 bg-sky-100 font-mono font-bold text-sky-700">
                      /{formatPhoneme(phoneme.value)}/
                    </div>
                    <div>
                      <div className="text-xl font-black text-blue-900">
                        /{formatPhoneme(phoneme.value)}/ sound
                      </div>
                      <p className="text-xs text-slate-500">
                        {phoneme.occurrences.length} attempts ·{" "}
                        {phoneme.correct_occurrences}/
                        {phoneme.attempted_occurrences} correct
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-lg font-black tabular-nums text-blue-800 sm:text-xl">
                    {phoneme.accuracy === null
                      ? "—"
                      : `${phoneme.accuracy.toFixed(1)}%`}
                  </span>
                </div>

                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-white"
                  role="progressbar"
                  aria-label={`/${formatPhoneme(phoneme.value)}/ accuracy`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(
                    100,
                    Math.max(0, phoneme.accuracy ?? 0)
                  )}
                >
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all duration-700 ease-out"
                    style={{
                      width: `${Math.min(100, Math.max(0, phoneme.accuracy ?? 0))}%`,
                    }}
                  />
                </div>

                <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
                  <div className="mb-2 text-xs font-semibold text-slate-500">
                    Words containing this sound
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {phoneme.occurrences.map(({ word, occurrence }, index) => {
                      const hasError = occurrence.error_types.length > 0;
                      return (
                        <span
                          key={`${word.id}-${occurrence.sequence_order}-${index}`}
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs ${
                            hasError
                              ? "border-rose-200 bg-rose-50 text-rose-800"
                              : "border-sky-100 bg-white text-slate-700"
                          }`}
                        >
                          <span className="font-semibold">{word.word}</span>
                          {hasError && (
                            <span className="text-[11px]">
                              · {occurrence.error_types.join(", ")}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          {((grouping === "syllables" && filteredGroups.length === 0) ||
            (grouping === "phonemes" &&
              visiblePhonemeGroups.length === 0)) && (
            <div className="rounded-3xl border border-sky-100 bg-gradient-to-br from-white to-sky-50 p-8 text-center text-sm font-medium text-slate-600 shadow-sm">
              {allWords.length === 0
                ? "No completed-game word data is available yet."
                : activeFilter === "errors"
                  ? grouping === "syllables"
                    ? "No words with flagged errors match this filter."
                    : "No phoneme errors match this filter."
                  : grouping === "syllables"
                    ? "No syllable-grouped word data is available yet."
                    : "No phoneme occurrence data is available yet."}
            </div>
          )}
        </div>
        </AnalyticsPanel>

        <audio
          ref={audioRef}
          className="hidden"
          onEnded={() => setPlayingWord(null)}
          onError={() => {
            setPlayingWord(null);
            setAudioError("Unable to load the stored word audio.");
          }}
          onPause={() => setPlayingWord(null)}
        />

        {selectedGroup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-sky-100 bg-gradient-to-r from-sky-50 to-blue-50 p-4 sm:p-5">
                <div>
                  <div className="text-lg font-black text-blue-900">
                    {formatSyllableCount(selectedGroup.syllabus)}
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedGroup.score === null
                      ? "PCC unavailable"
                      : `${selectedGroup.score.toFixed(1)}% PCC · ${selectedGroup.correct_consonants}/${selectedGroup.attempted_consonants} consonants correct`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGroup(null)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-blue-100 bg-white text-blue-500 shadow-sm transition hover:bg-blue-50 hover:text-blue-800"
                  aria-label="Close syllabus details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-col gap-3 overflow-y-auto p-4 sm:p-5">
                {selectedGroup.words.map((word) => (
                  <div
                    key={word.id}
                    className="rounded-2xl border border-sky-100 bg-gradient-to-br from-white to-sky-50/60 p-3 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {word.word}
                          </span>
                          <span className="rounded-lg bg-sky-100 px-2 py-1 font-mono text-xs text-sky-800">
                            {getIpa(word)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {word.correct_consonants}/
                          {word.attempted_consonants} consonants correct
                        </p>
                      </div>
                      <span className="text-sm font-bold text-slate-800 tabular-nums">
                        {word.pcc_score === null
                          ? "PCC unavailable"
                          : `${word.pcc_score.toFixed(1)}% PCC`}
                      </span>
                      <button
                        type="button"
                        aria-label={`Play audio for ${word.word}`}
                        disabled={!word.audio_url}
                        onClick={() => void playWordAudio(word)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-100 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-300"
                        title={word.audio_url ? `Play ${word.word}` : "Audio unavailable"}
                      >
                        <Volume2
                          className={`h-3.5 w-3.5 ${
                            playingWord === word.id ? "animate-pulse" : ""
                          }`}
                        />
                        Play word
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {word.phonemes.map((phoneme, index) => (
                        <span
                          key={`${word.id}-${phoneme.sequence_order}-${index}`}
                          className={`rounded-md border px-2 py-1 text-[11px] ${
                            phoneme.error_types.length
                              ? "border-rose-200 bg-rose-50 text-rose-800"
                              : "border-sky-100 bg-sky-50 text-sky-800"
                          }`}
                        >
                          /{formatPhoneme(phoneme.value)}/
                          {phoneme.error_types.length
                            ? ` · ${phoneme.error_types.join(", ")}`
                            : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-end border-t border-sky-100 bg-sky-50/70 p-4">
                <Button
                  variant="outline"
                  onClick={() => setSelectedGroup(null)}
                  className="cursor-pointer rounded-xl border-blue-200 bg-white font-semibold text-blue-700 hover:bg-blue-50"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LessonProgressPage;
