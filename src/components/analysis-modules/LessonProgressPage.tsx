import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Volume2,
  X,
} from "lucide-react";
import { useState } from "react";

import InfoTooltip from "./sub-components/InfoTooltip";
import type {
  AnalyticsWord,
  PhonemeMetric,
  SyllabusGroup,
} from "@/src/types/analytics";
import { Button } from "@/components/ui/button";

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

  const playWordAudio = (wordId: number) => {
    setPlayingWord(wordId);
    setTimeout(() => {
      setPlayingWord((current) => (current === wordId ? null : current));
    }, 1500);
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-start bg-[#f0f7fb] p-4 text-slate-800 sm:p-6 lg:p-8">
      <div className="flex w-full flex-col gap-4">
        <div className="my-1">
          <div className="flex w-full flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="font-heading text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Vocabulary Articulation Breakdown
              </div>
              <InfoTooltip
                title="Vocabulary Articulation Breakdown"
                badge="Game Data"
                description="Review completed-game PCC and phoneme errors grouped either by the word's syllable count or by target phoneme."
                bullets={[
                  "PCC weights each attempted consonant occurrence equally.",
                  "SODA flags show the error categories recorded for each target phoneme.",
                  "Audio recordings and clinical notes are not available in the provided tables.",
                ]}
                align="left"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => onNavigate?.("analysis")}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 bg-transparent py-1 hover:bg-primary"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back to Analysis</span>
            </Button>
          </div>
          <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
            {targetPhonemeCount} unique phoneme types · Overall PCC{" "}
            {overallPcc === null ? "unavailable" : `${overallPcc.toFixed(1)}%`}
          </p>
        </div>

        <div className="flex w-full max-w-2xl flex-col gap-2">
          <div className="text-sm font-semibold text-slate-700">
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
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-all focus-visible:ring-2 focus-visible:ring-[#006875] focus-visible:ring-offset-2 ${
                grouping === "syllables"
                  ? "border-[#006875] bg-white text-slate-900 shadow-md ring-1 ring-[#006875]/15"
                  : "border-slate-200 bg-slate-100/80 text-slate-700 hover:border-slate-300 hover:bg-white"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  grouping === "syllables"
                    ? "bg-[#006875] text-white"
                    : "bg-white text-slate-500"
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
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-all focus-visible:ring-2 focus-visible:ring-[#006875] focus-visible:ring-offset-2 ${
                grouping === "phonemes"
                  ? "border-[#006875] bg-white text-slate-900 shadow-md ring-1 ring-[#006875]/15"
                  : "border-slate-200 bg-slate-100/80 text-slate-700 hover:border-slate-300 hover:bg-white"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  grouping === "phonemes"
                    ? "bg-[#006875] text-white"
                    : "bg-white text-slate-500"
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

        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          {grouping === "syllables" ? (
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`cursor-pointer rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                activeFilter === "all"
                  ? "bg-[#006875] text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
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
                  ? "bg-[#006875] text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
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
                ? "bg-rose-700 text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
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
              className="flex flex-col gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs transition-all hover:border-slate-200 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 sm:items-center">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50 text-cyan-600">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-heading text-xl font-bold text-slate-900">
                      {formatSyllableCount(group.syllabus)}
                    </div>
                    <p className="text-xs text-slate-500">
                      {group.words.length} words · {group.correct_consonants}/
                      {group.attempted_consonants} consonants correct
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-heading text-xl font-bold tabular-nums text-slate-800 sm:text-2xl">
                  {group.score === null ? "—" : `${group.score.toFixed(1)}%`}
                </span>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Words and target phonemes</span>
                  <span>Audio preview is a placeholder</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.words.map((word) => {
                    const hasErrors = getWordErrors(word).length > 0;
                    return (
                      <button
                        type="button"
                        key={word.id}
                        onClick={() => playWordAudio(word.id)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                          playingWord === word.id
                            ? "border-[#006875] bg-[#006875] text-white"
                            : hasErrors
                              ? "border-rose-200/80 bg-rose-50 text-rose-800 hover:bg-rose-100"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                        title={`Audio preview placeholder for ${word.word}`}
                      >
                        <span className="font-semibold">{word.word}</span>
                        <span className="font-mono text-[11px] opacity-80">
                          {getIpa(word)}
                        </span>
                        {playingWord === word.id ? (
                          <Volume2 className="h-3 w-3 animate-pulse text-white" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-500">
                  {group.attempted_consonants > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-cyan-700" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-slate-400" />
                  )}
                  {group.attempted_consonants} consonant occurrences analyzed
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#007a8c] px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#006875]"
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
                className="flex flex-col gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 sm:items-center">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50 font-mono font-bold text-cyan-700">
                      /{formatPhoneme(phoneme.value)}/
                    </div>
                    <div>
                      <div className="font-heading text-xl font-bold text-slate-900">
                        /{formatPhoneme(phoneme.value)}/ sound
                      </div>
                      <p className="text-xs text-slate-500">
                        {phoneme.occurrences.length} attempts ·{" "}
                        {phoneme.correct_occurrences}/
                        {phoneme.attempted_occurrences} correct
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-heading text-xl font-bold tabular-nums text-slate-800 sm:text-2xl">
                    {phoneme.accuracy === null
                      ? "—"
                      : `${phoneme.accuracy.toFixed(1)}%`}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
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
                              : "border-slate-200 bg-white text-slate-700"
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
            <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500">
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

        {selectedGroup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 p-4 sm:p-5">
                <div>
                  <div className="font-heading text-lg font-bold text-slate-900">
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
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition-colors hover:text-slate-600"
                  aria-label="Close syllabus details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-col gap-3 overflow-y-auto p-4 sm:p-5">
                {selectedGroup.words.map((word) => (
                  <div
                    key={word.id}
                    className="rounded-xl border border-slate-100 bg-white p-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {word.word}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-500">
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
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {word.phonemes.map((phoneme, index) => (
                        <span
                          key={`${word.id}-${phoneme.sequence_order}-${index}`}
                          className={`rounded-md border px-2 py-1 text-[11px] ${
                            phoneme.error_types.length
                              ? "border-rose-200 bg-rose-50 text-rose-800"
                              : "border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                        >
                          /{formatPhoneme(phoneme.value)}/
                          {phoneme.error_types.length
                            ? ` · ${phoneme.error_types.join(", ")}`
                            : ""}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 italic">
                      Audio and clinical-note placeholders; neither is stored
                      in the provided tables.
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex justify-end border-t border-slate-100 bg-slate-50 p-4">
                <Button
                  variant="outline"
                  onClick={() => setSelectedGroup(null)}
                  className="cursor-pointer"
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
