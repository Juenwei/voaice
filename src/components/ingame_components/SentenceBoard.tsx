/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { GameContent, parseWordSyllabus } from '../../types/GameModels';
import type { GameState } from '../../utils/GameStateMachine';
import { playTapSound, speakTherapyWord } from '../../utils/SoundEffects';
import { getWordCombinedPhonemeCaption } from '../../utils/PhonemeGrouper';
import {
  BoardVisual,
  SingleSyllablesVisual,
  ORANGE_CLICK_THEME,
  WHITE_HINT_THEME
} from './SyllablesBoard';
import { VectorIcon } from '../../data/game_mock/SampleIllustration';

export interface SentenceBoardProps {
  levelData: GameContent;
  isKaraokeHighlighted: boolean;
  activeWordIndex?: number | null;
  viewState: GameState;
  attemptsCount?: number;
}

interface SentenceWordItem {
  text: string;
  phoneme: string;
  phonemeText: string;
}

export const SentenceBoard: React.FC<SentenceBoardProps> = ({
  levelData,
  isKaraokeHighlighted,
  activeWordIndex = null,
  viewState,
  attemptsCount = 0
}) => {
  const isHinting = viewState === 'Hinting' || (viewState as string) === 'flashcard_hinting';
  const [clickedWordIndex, setClickedWordIndex] = useState<number | null>(null);
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  // Keep words sorted by database primary key id ascending so word order always matches sentence order
  const sortedWords = useMemo(() => {
    if (!levelData.words || levelData.words.length === 0) return [];
    return [...levelData.words].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  }, [levelData.words]);

  // Split sentence answer into words and derive combined phonemes from FastAPI words / syllables
  const words: SentenceWordItem[] = useMemo(() => {
    if (sortedWords.length > 0) {
      return sortedWords.map((wordObj) => {
        const parsedSyllables = parseWordSyllabus(wordObj.syllabus);
        const joinedSyllabus =
          parsedSyllables.length > 0
            ? `/${parsedSyllables.map((s) => s.toLowerCase()).join('·')}/`
            : `/${wordObj.word.toLowerCase()}/`;

        return {
          text: wordObj.word.toUpperCase(),
          phoneme: joinedSyllabus,
          phonemeText: getWordCombinedPhonemeCaption(wordObj)
        };
      });
    }

    const rawWords = levelData.sentence.trim().split(/\s+/).filter(Boolean);
    const syllables = levelData.syllables || [];

    // If syllables count matches words count, map directly
    if (syllables.length === rawWords.length && syllables.length > 0) {
      return rawWords.map((word, idx) => {
        const fallbackSyl = syllables[idx].phoneme || `/${word.toLowerCase()}/`;
        return {
          text: word.toUpperCase(),
          phoneme: fallbackSyl,
          phonemeText: syllables[idx].phonemeText || fallbackSyl
        };
      });
    }

    // Otherwise, generate combined phonemes using syllable combinations
    return rawWords.map((word) => {
      const lower = word.toLowerCase().replace(/[^a-z]/g, '');

      // Try matching syllables that start with or form part of this word
      const matchingSyllables = syllables.filter((s) =>
        lower.includes(s.text.toLowerCase())
      );
      if (matchingSyllables.length > 0) {
        const combined = matchingSyllables.map((s) => s.phoneme.replace(/\//g, '')).join('·');
        const combinedPhoneme = matchingSyllables
          .map((s) => (s.phonemeText || s.phoneme).replace(/\//g, ''))
          .join('·');
        return {
          text: word.toUpperCase(),
          phoneme: `/${combined}/`,
          phonemeText: `/${combinedPhoneme}/`
        };
      }

      return {
        text: word.toUpperCase(),
        phoneme: `/${lower}/`,
        phonemeText: `/${lower}/`
      };
    });
  }, [levelData.sentence, levelData.syllables, sortedWords]);

  const handleWordClick = (wordText: string, index: number) => {
    // Only interactable in Idle state and starting from second play attempt (attemptsCount >= 1)
    if (viewState !== 'Idle') return;
    if (attemptsCount < 1) return;
    playTapSound();

    // Set clicked active state for visual feedback
    setClickedWordIndex(index);
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }
    clickTimeoutRef.current = setTimeout(() => {
      setClickedWordIndex(null);
    }, 700);

    const wordObj = sortedWords[index];
    const wordAudioUrl = wordObj?.audio_url ?? null;

    speakTherapyWord(wordText.toLowerCase(), wordAudioUrl, () => {
      setClickedWordIndex(null);
    });
  };

  return (
    <BoardVisual isHinting={isHinting} isKaraokeHighlighted={isKaraokeHighlighted}>
      <div className="flex items-start justify-between gap-3 sm:gap-4 w-full">
        {/* Left: Graphic EQ Icon + Sentence Words Container */}
        <div className="flex items-center gap-2.5 sm:gap-4 flex-1 min-w-0 justify-start">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#855300]/15 flex items-center justify-center text-[#4d2800] shadow-inner shrink-0">
            <VectorIcon name="format_quote" className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>

          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-[11px] sm:text-xs uppercase tracking-widest font-extrabold text-[#4d2800]/80 block mb-1">
              Say the sentence
            </span>

            {/* Fixed multi-line layout with equal word spacing (separated by sentence spaces) */}
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2.5 select-none">
              {words.map((wordItem, index) => {
                const isClicked = clickedWordIndex === index;
                // If activeWordIndex is null during karaoke, highlight all words
                const currentActiveIndex =
                  activeWordIndex === null
                    ? (isKaraokeHighlighted ? index : null)
                    : activeWordIndex;
                const isKaraokeTarget =
                  isKaraokeHighlighted &&
                  (activeWordIndex === null || activeWordIndex === index);
                const isSelected = isKaraokeTarget || isClicked;

                return (
                  <SingleSyllablesVisual
                    key={index}
                    id={index}
                    syllable={{
                      text: wordItem.text,
                      phoneme: wordItem.phoneme,
                      phonemeText: wordItem.phonemeText
                    }}
                    viewState={viewState}
                    activeHighlightIndex={currentActiveIndex}
                    isSelected={isSelected}
                    onClick={() => handleWordClick(wordItem.text, index)}
                    clickTheme={ORANGE_CLICK_THEME}
                    hintTheme={WHITE_HINT_THEME}
                    compact={words.length > 2}
                    attemptsCount={attemptsCount}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Badge with Dynamic Word Count "{words.length} Words" (in flex flow to prevent overlap) */}
        <div className="flex flex-col items-end gap-0.5 select-none pointer-events-none shrink-0">
          <div className="inline-flex items-center gap-1 sm:gap-1.5 text-[#5c3000] font-extrabold text-[11px] sm:text-xs md:text-sm bg-transparent">
            <VectorIcon name="short_text" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#855300]" />
            <span>{words.length} Words</span>
          </div>
          <span className="text-[9px] sm:text-[11px] font-bold text-[#684000]/75 tracking-wide text-right">
            {attemptsCount < 1 || viewState !== 'Idle' ? 'Listen and prepare to speak' : 'Tap word to listen'}
          </span>
        </div>
      </div>
    </BoardVisual>
  );
};
