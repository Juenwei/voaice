import { useEffect, useState } from "react";

import FlashcardDisplay from "@/src/components/game/flashcard/FlashcardDisplay";
import GameControls from "@/src/components/game/GameControls";
import { useGameSession } from "@/src/context/GameSessionContext";
import { flashcardWords } from "@/src/data/flashcard-words";
import { useGameMascot } from "@/src/hooks/UseGameMascot";
import { getRefCategories } from "@/src/services/activityApi";

type FlashcardCategory = keyof typeof flashcardWords;

const isFlashcardCategory = (name: string): name is FlashcardCategory =>
  Object.hasOwn(flashcardWords, name);

const getFlashcardCategory = (name: string): FlashcardCategory | null => {
  const normalizedName = name.trim().toLowerCase();
  const categoryName =
    normalizedName === "transportation" ? "transportations" : normalizedName;

  return isFlashcardCategory(categoryName) ? categoryName : null;
};

interface GameFlashCardProps {
  categoryId: number;
}

const GameFlashCard = ({ categoryId }: GameFlashCardProps) => {
  const [categoryResult, setCategoryResult] = useState<{
    categoryId: number;
    category: FlashcardCategory | null;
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

        const flashcardCategory = getFlashcardCategory(selectedCategory.name);
        if (!flashcardCategory) {
          throw new Error(
            `No flashcards are configured for "${selectedCategory.name}"`,
          );
        }

        if (active) {
          setCategoryResult({
            categoryId,
            category: flashcardCategory,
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
  const words = category ? flashcardWords[category] : [];

  const [index, setIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [wordsPracticed, setWordsPracticed] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const currentWord = words[index];

  useEffect(() => {
    reportStats({ attempts, wordsPracticed, wordsTotal: words.length });
  }, [reportStats, attempts, wordsPracticed, words.length]);

  const handleHearIt = () => {
    if (!currentWord) {
      return;
    }

    const utterance = new SpeechSynthesisUtterance(currentWord.word);
    window.speechSynthesis.speak(utterance);
  };

  const handleSpeak = () => {
    if (!isListening) {
      setAttempts((current) => current + 1);
    }
    setIsListening((listening) => !listening);
  };

  const handleNext = () => {
    setIsListening(false);
    mascot.celebrate(() => {
      setWordsPracticed((current) => current + 1);
      setIndex((current) => (current + 1) % words.length);
    });
  };

  if (categoryLoading) {
    return (
      <div className="rounded-[2rem] border border-[#0EB4C9]/15 bg-white p-8 text-center text-slate-500 shadow-sm">
        Loading flashcards...
      </div>
    );
  }

  if (categoryError) {
    return (
      <div
        className="rounded-[2rem] border border-red-200 bg-white p-8 text-center text-red-600 shadow-sm"
        role="alert"
      >
        Unable to load flashcards: {categoryError}
      </div>
    );
  }

  if (!currentWord) {
    return (
      <div className="rounded-[2rem] border border-[#0EB4C9]/15 bg-white p-8 text-center text-slate-500 shadow-sm">
        No flashcards found for this category yet.
      </div>
    );
  }

  return (
    <>
      <FlashcardDisplay
        mascot={{
          message: mascot.message,
          pose: mascot.pose,
          variant: mascot.variant,
        }}
        word={currentWord}
      />
      <GameControls
        disabled={mascot.isCelebrating}
        isListening={isListening}
        onHearIt={handleHearIt}
        onNext={handleNext}
        onSpeak={handleSpeak}
        word={currentWord.word}
      />
    </>
  );
};

export default GameFlashCard;
