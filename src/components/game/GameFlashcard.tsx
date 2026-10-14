import { useEffect, useState } from "react";

import FlashcardDisplay from "@/src/components/game/flashcard/FlashcardDisplay";
import GameControls from "@/src/components/game/GameControls";
import { useGameSession } from "@/src/context/GameSessionContext";
import { flashcardWords } from "@/src/data/flashcard-words";
import { useGameMascot } from "@/src/hooks/UseGameMascot";

interface GameFlashCardProps {
  categoryId: string;
}

const GameFlashCard = ({ categoryId }: GameFlashCardProps) => {
  const words =
    flashcardWords[categoryId as keyof typeof flashcardWords] || [];
  const { reportStats } = useGameSession();
  const mascot = useGameMascot();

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
