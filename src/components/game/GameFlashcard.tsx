
import { useCallback, useEffect, useRef, useState } from "react";

import FlashcardDisplay from "@/src/components/game/flashcard/FlashcardDisplay";
import GameControls from "@/src/components/game/GameControls";
import { useGameSession } from "@/src/context/GameSessionContext";
import { flashcardWords } from "@/src/data/flashcard-words";
import { useGameMascot } from "@/src/hooks/UseGameMascot";
import type { FlashcardWord } from "@/src/types/flashcard-word";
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

type PronunciationMode = "normal" | "syllable";

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const API_BASE_URL = "http://localhost:8000";

const shuffleWords = (items: FlashcardWord[]): FlashcardWord[] => {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
};

const normalizeWord = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");

const GameFlashCard = ({ categoryId }: GameFlashCardProps) => {
  const words =
    flashcardWords[categoryId as keyof typeof flashcardWords] || [];

  const { reportStats } = useGameSession();
  const mascot = useGameMascot();

  const [deck, setDeck] = useState<FlashcardWord[]>(() =>
    shuffleWords(words),
  );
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
  const [speechFeedback, setSpeechFeedback] = useState("");

  // Gemini TTS states
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const currentWord = deck[index];

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    setIsGeneratingAudio(false);
  }, []);

  const stopRecognition = useCallback(() => {
    const recognition = recognitionRef.current;

    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
    }

    setIsListening(false);
  }, []);

  useEffect(() => {
    setDeck(shuffleWords(words));
    setIndex(0);
    setIsListening(false);
    setSpeechFeedback("");

    stopAudio();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }

      const recognition = recognitionRef.current;

      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
        recognitionRef.current = null;
      }
    };
  }, [categoryId, words, stopAudio]);

  useEffect(() => {
    reportStats({
      attempts,
      wordsPracticed,
      wordsTotal: words.length,
    });
  }, [reportStats, attempts, wordsPracticed, words.length]);

  // Hear It button: opens the pronunciation settings in GameControls.
  const handleHearIt = () => {
    // Playback is handled by handlePlay when a setting is selected.
  };

  // Generate and play speech using the FastAPI Gemini TTS endpoint.
  const handlePlay = async (
    mode: PronunciationMode,
    speed: number,
  ) => {
    if (!currentWord || isGeneratingAudio) return;

    stopAudio();

    setIsGeneratingAudio(true);
    setSpeechFeedback("Preparing audio...");

    try {
      // Convert the speed from GameControls into the backend speed value.
      let backendSpeed: string;

      if (speed <= 0.7) {
        backendSpeed = "1"; // Slow
      } else if (speed <= 1) {
        backendSpeed = "2"; // Medium
      } else {
        backendSpeed = "3"; // Fast
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/tts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          word: currentWord.word,
          mode,
          speed: backendSpeed,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.detail || `TTS request failed (${response.status})`,
        );
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      audioUrlRef.current = audioUrl;

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        if (audioUrlRef.current === audioUrl) {
          URL.revokeObjectURL(audioUrl);
          audioUrlRef.current = null;
          audioRef.current = null;
        }
        setIsGeneratingAudio(false);
        setSpeechFeedback("");
      };

      audio.onerror = () => {
        if (audioUrlRef.current === audioUrl) {
          URL.revokeObjectURL(audioUrl);
          audioUrlRef.current = null;
          audioRef.current = null;
        }
        setIsGeneratingAudio(false);
        setSpeechFeedback("Unable to play the generated audio. Please try again.");
      };

      await audio.play();
      setSpeechFeedback("");
    } catch (error) {
      console.error("Gemini TTS error:", error);

      setSpeechFeedback(
        error instanceof Error
          ? error.message
          : "Unable to generate speech. Please try again.",
      );

      stopAudio();
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handleSpeak = () => {
    if (isListening) {
      stopRecognition();
      setSpeechFeedback("Listening stopped.");
      return;
    }

    const speechWindow = window as SpeechRecognitionWindow;

    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setSpeechFeedback(
        "Speech recognition is not supported by this browser. Try Chrome or Edge.",
      );
      return;
    }

    if (!currentWord) return;

    stopAudio();

    const recognition = new Recognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognitionRef.current = recognition;

    setAttempts((count) => count + 1);
    setIsListening(true);
    setSpeechFeedback("Listening... Say the word aloud!");

    recognition.onresult = (event) => {
      const result = event.results[event.resultIndex];

      if (!result?.isFinal) return;

      const spokenWord = normalizeWord(result[0].transcript);
      const expectedWord = normalizeWord(currentWord.word);

      if (spokenWord === expectedWord) {
        setSpeechFeedback(
          `Great job! You said "${currentWord.word}" correctly!`,
        );

        mascot.celebrate(() => {
          setWordsPracticed((count) => count + 1);
        });
      } else {
        setSpeechFeedback(
          `You said "${result[0].transcript}". Try saying "${currentWord.word}" again!`,
        );
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed") {
        setSpeechFeedback(
          "Microphone access was denied. Allow microphone access in your browser settings.",
        );
      } else if (event.error === "no-speech") {
        setSpeechFeedback(
          "No speech detected. Please try speaking again.",
        );
      } else if (event.error !== "aborted") {
        setSpeechFeedback(
          "Speech recognition failed. Please try again.",
        );
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setIsListening(false);
      }
    };

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setSpeechFeedback(
        "Could not start the microphone. Please try again.",
      );
    }
  };

  const handleNext = () => {
    if (!currentWord || mascot.isCelebrating) return;

    stopRecognition();
    stopAudio();
    setSpeechFeedback("");

    mascot.celebrate(() => {
      setWordsPracticed((count) => count + 1);

      if (index + 1 >= deck.length) {
        setDeck((currentDeck) => {
          const nextDeck = shuffleWords(currentDeck);

          // Avoid repeating the previous word at the cycle boundary.
          if (
            nextDeck.length > 1 &&
            nextDeck[0].id === currentWord.id
          ) {
            [nextDeck[0], nextDeck[1]] = [
              nextDeck[1],
              nextDeck[0],
            ];
          }

          return nextDeck;
        });

        setIndex(0);
      } else {
        setIndex((currentIndex) => currentIndex + 1);
      }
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

      {speechFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-2xl border border-[#0EB4C9]/20 bg-white px-4 py-3 text-center text-sm font-medium text-slate-700"
        >
          {speechFeedback}
        </div>
      )}

      <GameControls
        disabled={mascot.isCelebrating || isGeneratingAudio}
        isListening={isListening}
        onHearIt={handleHearIt}
        onNext={handleNext}
        onSpeak={handleSpeak}
        onPlay={handlePlay}
        word={currentWord.word}
      />
    </>
  );
};

export default GameFlashCard;
