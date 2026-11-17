
import { useEffect, useRef, useState } from "react";

import GameControls from "@/src/components/game/GameControls";
import ReadingDisplay from "@/src/components/game/reading/ReadingDisplay";
import { useGameSession } from "@/src/context/GameSessionContext";
import { flashcardWords } from "@/src/data/flashcard-words";
import { readingSentences } from "@/src/data/reading-sentences";
import { useGameMascot } from "@/src/hooks/UseGameMascot";
import { getRefCategories } from "@/src/services/activityApi";

const WORD_HIGHLIGHT_MS = 450;

type HighlightMode = "playback" | "recording";
type PlayMode = "normal" | "syllable";
type ReadingCategory = keyof typeof readingSentences;

const isReadingCategory = (name: string): name is ReadingCategory =>
  Object.hasOwn(readingSentences, name);

const getReadingCategory = (name: string): ReadingCategory | null => {
  const normalizedName = name.trim().toLowerCase();
  const categoryName =
    normalizedName === "transportation" ? "transportations" : normalizedName;

  return isReadingCategory(categoryName) ? categoryName : null;
};

interface GameReadingProps {
  categoryId: number;
}

const GameReading = ({ categoryId }: GameReadingProps) => {
  const sentences =
    readingSentences[categoryId as keyof typeof readingSentences] || [];
  const flashcards =
    flashcardWords[categoryId as keyof typeof flashcardWords] || [];

  const [categoryResult, setCategoryResult] = useState<{
    categoryId: number;
    category: ReadingCategory | null;
    error: string | null;
  } | null>(null);
  const { reportStats } = useGameSession();
  const mascot = useGameMascot();

  useEffect(() => {
    let active = true;

    getRefCategories()
      .then((categories) => {
        const selectedCategory = categories.find(
          (item) => item.id === categoryId,
        );

        if (!selectedCategory) {
          throw new Error(`Category ${categoryId} was not found`);
        }

        const readingCategory = getReadingCategory(selectedCategory.name);
        if (!readingCategory) {
          throw new Error(
            `No reading sentences are configured for "${selectedCategory.name}"`,
          );
        }

        if (active) {
          setCategoryResult({
            categoryId,
            category: readingCategory,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setCategoryResult({
            categoryId,
            category: null,
            error:
              err instanceof Error
                ? err.message
                : "Failed to load the selected category",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [categoryId]);

  const currentCategoryResult =
    categoryResult?.categoryId === categoryId ? categoryResult : null;
  const category = currentCategoryResult?.category ?? null;
  const categoryError = currentCategoryResult?.error ?? null;
  const categoryLoading = currentCategoryResult === null;
  const sentences = category ? readingSentences[category] : [];
  const [index, setIndex] = useState(0);
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);
  const [highlightMode, setHighlightMode] =
    useState<HighlightMode>("playback");
  const [isListening, setIsListening] = useState(false);
  const [wordsPracticed, setWordsPracticed] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentSentence = sentences[index];

  const targetWord = currentSentence?.words[
    currentSentence.targetWordIndex
  ].replace(/[.,!?]+$/u, "");

  useEffect(() => {
    reportStats({ attempts, wordsPracticed, wordsTotal: sentences.length });
  }, [reportStats, attempts, wordsPracticed, sentences.length]);

  const clearScheduledHighlight = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    },
    []
  );

  const runHighlightSequence = (
    wordCount: number,
    mode: HighlightMode,
    speed = 1
  ) => {
    clearScheduledHighlight();
    setHighlightMode(mode);

    const stepThroughWord = (wordIndex: number) => {
      if (wordIndex >= wordCount) {
        setActiveWordIndex(null);

        if (mode === "recording") {
          setIsListening(false);
        }

        return;
      }

      setActiveWordIndex(wordIndex);
      timeoutRef.current = setTimeout(
        () => stepThroughWord(wordIndex + 1),
        WORD_HIGHLIGHT_MS / speed
      );
    };

    stepThroughWord(0);
  };

  const handleHearIt = () => {
    if (!currentSentence) return;

    const utterance = new SpeechSynthesisUtterance(
      currentSentence.words.join(" ")
    );

    window.speechSynthesis.speak(utterance);
    runHighlightSequence(currentSentence.words.length, "playback");
  };

  const handlePlay = (mode: PlayMode, speed: number) => {
    if (!currentSentence || !targetWord) return;

    const wordData = flashcards.find(
      (item) => item.id === currentSentence.id
    );

    const textToSpeak =
      mode === "syllable" && wordData
        ? wordData.syllables.join(" ... ")
        : currentSentence.words.join(" ");

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = speed;
    window.speechSynthesis.speak(utterance);

    runHighlightSequence(
      currentSentence.words.length,
      "playback",
      speed
    );
  };

  const handleSpeak = () => {
    if (!currentSentence) return;

    if (isListening) {
      clearScheduledHighlight();
      setActiveWordIndex(null);
      setIsListening(false);
      return;
    }

    setAttempts((current) => current + 1);
    setIsListening(true);
    runHighlightSequence(currentSentence.words.length, "recording");
  };

  const handleNext = () => {
    clearScheduledHighlight();
    setActiveWordIndex(null);
    setIsListening(false);

    mascot.celebrate(() => {
      setWordsPracticed((current) => current + 1);
      setIndex((current) => (current + 1) % sentences.length);
    });
  };

  if (categoryLoading) {
    return (
      <div className="rounded-[2rem] border border-[#0EB4C9]/15 bg-white p-8 text-center text-slate-500 shadow-sm">
        Loading reading activities...
      </div>
    );
  }

  if (categoryError) {
    return (
      <div
        className="rounded-[2rem] border border-red-200 bg-white p-8 text-center text-red-600 shadow-sm"
        role="alert"
      >
        Unable to load reading activities: {categoryError}
      </div>
    );
  }

  if (!currentSentence) {
    return (
      <div className="rounded-[2rem] border border-[#0EB4C9]/15 bg-white p-8 text-center text-slate-500 shadow-sm">
        No reading sentences found for this category yet.
      </div>
    );
  }

  return (
    <>
      <ReadingDisplay
        activeWordIndex={activeWordIndex}
        highlightMode={highlightMode}
        mascot={{
          message: mascot.message,
          pose: mascot.pose,
          variant: mascot.variant,
        }}
        sentence={currentSentence}
      />

      <GameControls
        disabled={mascot.isCelebrating}
        isListening={isListening}
        onHearIt={handleHearIt}
        onNext={handleNext}
        onSpeak={handleSpeak}
        onPlay={handlePlay}
        word={targetWord ?? ""}
      />
    </>
  );
};

export default GameReading;
