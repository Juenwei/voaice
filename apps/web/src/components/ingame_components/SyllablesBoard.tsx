/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { GameContent } from '../../types/GameModels';
import type { GameState } from '../../utils/GameStateMachine';
import { playTapSound, speakTherapyWord } from '../../utils/SoundEffects';
import { VectorIcon } from '../../data/game_mock/SampleIllustration';
import { parseWordsAndSyllables } from '../../utils/WordSeperator';

// ============================================================================
// Script-Scope Theme Templates (Color & Border definitions)
// ============================================================================

export interface SyllableColorTheme {
  bgColor: string; // Background color class
  borderColor: string; // Border color class
}

// Template 1: Rich orange background with dark orange border (Row 2 Syllables)
export const ORANGE_CLICK_THEME: SyllableColorTheme = {
  bgColor: 'bg-[#ffedd5]',
  borderColor: 'border-[#ea580c]'
};

// Template 2: White background with light grey border
export const WHITE_HINT_THEME: SyllableColorTheme = {
  bgColor: 'bg-white',
  borderColor: 'border-[#e2e8f0]'
};

// Template 3: Light golden-amber background with golden border (Row 1 Words)
export const GOLDEN_WORD_THEME: SyllableColorTheme = {
  bgColor: 'bg-[#fffbeb]',
  borderColor: 'border-[#f59e0b]'
};

// ============================================================================
// Helper: MusicalNoteBadge (invoked on button click / speech)
// ============================================================================

export const MusicalNoteBadge: React.FC = () => (
  <div className="absolute -top-3 -right-3 bg-[#13ba82] text-white rounded-full w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center shadow-md animate-bounce ring-2 ring-white z-10 pointer-events-none">
    <VectorIcon name="music_note" className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
  </div>
);

// ============================================================================
// 1. SingleSyllablesVisual (Individual Syllable Button for Row 2 & SentenceBoard)
// ============================================================================

export interface SingleSyllablesVisualProps {
  id: number; // Own id: int starting with 0
  syllable: { text: string; phoneme: string; phonemeText?: string };
  viewState: GameState;
  activeHighlightIndex?: number | null;
  isSelected?: boolean;
  onClick: () => void;
  clickTheme?: SyllableColorTheme;
  hintTheme?: SyllableColorTheme;
  compact?: boolean; // For sentences with multiple words to fit cleanly on the board
  attemptsCount?: number;
}

export const SingleSyllablesVisual: React.FC<SingleSyllablesVisualProps> = ({
  id,
  syllable,
  viewState,
  activeHighlightIndex = null,
  isSelected = false,
  onClick,
  clickTheme = ORANGE_CLICK_THEME,
  hintTheme = WHITE_HINT_THEME,
  compact = false,
  attemptsCount = 0
}) => {
  // Button disabled is false when viewState == 'Idle' and attemptsCount >= 1
  const isInteractive = viewState === 'Idle' && (attemptsCount ?? 0) > 0;
  const isBoardDisabled = !isInteractive;

  const isHighlighted = Boolean(isSelected && (activeHighlightIndex === null || activeHighlightIndex === id));

  let stateClasses: string;
  if (isHighlighted) {
    stateClasses = `${hintTheme.bgColor} ${hintTheme.borderColor} border-3 text-[#855300] shadow-[0_0_24px_rgba(255,255,255,0.95)] scale-105 cursor-default`;
  } else if (isSelected && isInteractive) {
    stateClasses = `${clickTheme.bgColor} ${clickTheme.borderColor} border-3 text-[#855300] shadow-[0_0_24px_rgba(234,88,12,0.35)] scale-105 cursor-pointer`;
  } else if (isSelected && !isInteractive) {
    stateClasses = 'bg-white/95 border-2 border-[#855300]/30 text-[#855300] scale-105 cursor-default pointer-events-none shadow-sm';
  } else if (isBoardDisabled) {
    stateClasses = 'bg-transparent border-2 border-[#855300]/20 text-[#4d2800]/80 pointer-events-none cursor-default shadow-none';
  } else {
    stateClasses = `${clickTheme.bgColor} ${clickTheme.borderColor} border-2 hover:bg-[#fed7aa] active:scale-95 text-[#855300] cursor-pointer shadow-sm`;
  }

  const isButtonDisabled = isBoardDisabled && !isHighlighted;

  return (
    <button
      type="button"
      disabled={isButtonDisabled}
      onClick={onClick}
      className={`relative ${
        compact
          ? 'px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-xl sm:rounded-2xl'
          : 'px-3 sm:px-5 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl md:rounded-3xl'
      } flex flex-col items-center justify-center transition-all duration-300 ease-in-out ${stateClasses}`}
      title={isButtonDisabled ? undefined : `Tap to listen to "${syllable.text}"`}
    >
      <span
        className={`font-black ${
          compact
            ? 'text-lg sm:text-xl md:text-2xl'
            : 'text-xl sm:text-3xl md:text-4xl'
        } tracking-wide leading-none`}
      >
        {syllable.text}
      </span>

      {/* Small caption for syllable text: Soft cream/white badge theme */}
      <span
        className={`px-2 py-0.5 rounded-full font-bold tracking-wider uppercase shadow-xs mt-1 select-none pointer-events-none transition-all duration-300 ${
          compact ? 'text-[9px] sm:text-[10px]' : 'text-[10px] sm:text-xs'
        } ${
          isButtonDisabled
            ? 'bg-transparent border border-[#855300]/20 text-[#4d2800]/60'
            : 'bg-white/95 border border-[#ea580c]/30 text-[#855300]'
        }`}
      >
        {syllable.phoneme}
      </span>

      {/* Phoneme IPA caption from PhonemeGrouper.ts */}
      {syllable.phonemeText && (
        <span
          className={`px-2 py-0.5 rounded-full font-bold tracking-wider shadow-xs mt-1 select-none pointer-events-none transition-all duration-300 ${
            compact ? 'text-[9px] sm:text-[10px]' : 'text-[10px] sm:text-xs'
          } ${
            isButtonDisabled
              ? 'bg-transparent border border-[#855300]/20 text-[#4d2800]/60'
              : 'bg-[#fff7ed] border border-[#ea580c]/40 text-[#9a3412]'
          }`}
        >
          {syllable.phonemeText}
        </span>
      )}

      {/* Syllable sequence index badge at bottom-right corner */}
      <span
        className={`absolute ${
          compact
            ? 'bottom-1 right-1.5 w-3.5 h-3.5 sm:w-4 sm:h-4 text-[9px] sm:text-[10px]'
            : 'bottom-1.5 right-2 sm:bottom-2 sm:right-2.5 w-4 h-4 sm:w-5 sm:h-5 text-[10px] sm:text-xs'
        } rounded-full text-white font-black flex items-center justify-center leading-none pointer-events-none select-none ${
          isButtonDisabled ? 'bg-black/20' : 'bg-black/35'
        }`}
      >
        {id + 1}
      </span>

      {(attemptsCount ?? 0) > 0 && <MusicalNoteBadge />}
    </button>
  );
};

// ============================================================================
// 2. SyllablesGroup (Preserved for backwards-compatibility)
// ============================================================================

interface SyllablesGroupProps {
  syllables: Array<{ text: string; phoneme: string }>;
  viewState: GameState;
  isKaraokeHighlighted: boolean;
  activeSyllableIndex: number | null;
  clickedSyllableIndex: number | null;
  onSyllableClick: (syllableText: string, index: number) => void;
  clickTheme?: SyllableColorTheme;
  hintTheme?: SyllableColorTheme;
  attemptsCount?: number;
}

export const SyllablesGroup: React.FC<SyllablesGroupProps> = ({
  syllables,
  viewState,
  isKaraokeHighlighted,
  activeSyllableIndex,
  clickedSyllableIndex,
  onSyllableClick,
  clickTheme = ORANGE_CLICK_THEME,
  hintTheme = WHITE_HINT_THEME,
  attemptsCount
}) => {
  return (
    <div className="flex items-center flex-wrap gap-3 sm:gap-4 select-none">
      {syllables.map((syllable, index) => {
        const isClicked = clickedSyllableIndex === index;
        const currentActiveIndex =
          activeSyllableIndex === null
            ? (isKaraokeHighlighted ? index : null)
            : activeSyllableIndex;
        const isKaraokeTarget =
          isKaraokeHighlighted &&
          (activeSyllableIndex === null || activeSyllableIndex === index);
        const isSelected = isKaraokeTarget || isClicked;

        return (
          <React.Fragment key={index}>
            {index > 0 && (
              <span className="text-[#855300]/60 text-3xl sm:text-4xl leading-none select-none font-black">
                •
              </span>
            )}
            <SingleSyllablesVisual
              id={index}
              syllable={syllable}
              viewState={viewState}
              activeHighlightIndex={currentActiveIndex}
              isSelected={isSelected}
              onClick={() => onSyllableClick(syllable.text, index)}
              clickTheme={clickTheme}
              hintTheme={hintTheme}
              attemptsCount={attemptsCount}
            />
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ============================================================================
// 3. BoardVisual (Outer Stage Card & Background Styling)
// ============================================================================

interface BoardVisualProps {
  isHinting: boolean;
  isKaraokeHighlighted: boolean;
  children: React.ReactNode;
}

export const BoardVisual: React.FC<BoardVisualProps> = ({
  isHinting,
  isKaraokeHighlighted,
  children
}) => {
  return (
    <div
      className={`relative w-full rounded-2xl sm:rounded-3xl transition-all duration-500 ease-in-out shadow-[0_8px_24px_-4px_rgba(254,166,25,0.35)] flex flex-col justify-center border-2 px-3.5 sm:px-6 md:px-7 py-2.5 sm:py-3.5 gap-2 transform shrink-0 min-h-0 h-auto translate-y-0 ${
        isHinting ? 'sm:py-4' : ''
      } ${
        isKaraokeHighlighted
          ? 'bg-[#ffe885] border-[#f59e0b] ring-4 sm:ring-6 ring-[#fef08a] shadow-[0_0_30px_rgba(254,166,25,0.55)]'
          : 'bg-[#fea619] border-[#ffb95f]'
      }`}
      style={{ willChange: 'flex-grow, height, transform' }}
    >
      {children}
    </div>
  );
};

// ============================================================================
// Main SyllablesBoard Component (Row 1 Words & Row 2 Syllables)
// ============================================================================

export interface SyllablesBoardProps {
  levelData: GameContent;
  isKaraokeHighlighted: boolean;
  activeSyllableIndex?: number | null;
  viewState: GameState;
  attemptsCount?: number;
}

export const SyllablesBoard: React.FC<SyllablesBoardProps> = ({
  levelData,
  isKaraokeHighlighted,
  activeSyllableIndex = null,
  viewState,
  attemptsCount = 0
}) => {
  const isHinting = viewState === 'Hinting' || (viewState as string) === 'flashcard_hinting';

  // Parse linked words (Row 1) and syllables with phoneme captions (Row 2)
  const mappedData = useMemo(() => parseWordsAndSyllables(levelData), [levelData]);

  // Active highlighted word index (-1 = all words highlighted during full sentence speech, null = none)
  const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);

  // Active highlighted syllable global indices in Row 2
  const [highlightedSyllableIndices, setHighlightedSyllableIndices] = useState<number[]>([]);

  // Whole sentence playback state
  const [isFullSentenceActive, setIsFullSentenceActive] = useState<boolean>(false);

  const activeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Interaction rule: interactable when in Idle and attemptsCount >= 1
  const isBoardDisabled = viewState !== 'Idle' || attemptsCount < 1;

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (activeTimeoutRef.current) {
        clearTimeout(activeTimeoutRef.current);
      }
    };
  }, []);

  // Synchronize highlights with karaoke props from GamePage.tsx
  useEffect(() => {
    if (isKaraokeHighlighted) {
      if (activeSyllableIndex === null || activeSyllableIndex === undefined) {
        setActiveWordIndex(-1);
        setHighlightedSyllableIndices(mappedData.syllables.map((s) => s.globalIndex));
      } else {
        const targetSyl = mappedData.syllables.find((s) => s.globalIndex === activeSyllableIndex);
        if (targetSyl) {
          setActiveWordIndex(targetSyl.wordIndex);
          setHighlightedSyllableIndices([targetSyl.globalIndex]);
        }
      }
    } else if (!isFullSentenceActive && activeWordIndex === null) {
      setHighlightedSyllableIndices([]);
    }
  }, [isKaraokeHighlighted, activeSyllableIndex, mappedData, isFullSentenceActive, activeWordIndex]);

  // =========================================================================
  // Handlers for TTS Playback & Highlighting
  // =========================================================================

  /**
   * TTS Playback for Whole Sentence (Left-hand side button in Row 1)
   */
  const handlePlayFullSentence = () => {
    if (isBoardDisabled) return;
    playTapSound();

    setIsFullSentenceActive(true);
    setActiveWordIndex(-1); // Highlights all words
    setHighlightedSyllableIndices(mappedData.syllables.map((s) => s.globalIndex)); // Highlights all syllables

    if (activeTimeoutRef.current) {
      clearTimeout(activeTimeoutRef.current);
    }
    // Safety fallback timer
    activeTimeoutRef.current = setTimeout(() => {
      setIsFullSentenceActive(false);
      setActiveWordIndex(null);
      setHighlightedSyllableIndices([]);
    }, 4000);

    const sentenceAudioUrl =
      levelData.sentence_audio_url ??
      (levelData.words?.length === 1 ? (levelData.words[0]?.audio_url ?? null) : null);

    speakTherapyWord(mappedData.fullSentence.toLowerCase(), sentenceAudioUrl, () => {
      if (activeTimeoutRef.current) clearTimeout(activeTimeoutRef.current);
      setIsFullSentenceActive(false);
      setActiveWordIndex(null);
      setHighlightedSyllableIndices([]);
    });
  };

  /**
   * TTS Playback for an Individual Word in Row 1.
   * Highlights the word and all of its corresponding syllables in Row 2.
   */
  const handleWordClick = (wordText: string, wordIdx: number, sylIndices: number[]) => {
    if (isBoardDisabled) return;
    playTapSound();

    setActiveWordIndex(wordIdx);
    setHighlightedSyllableIndices(sylIndices);

    if (activeTimeoutRef.current) {
      clearTimeout(activeTimeoutRef.current);
    }
    activeTimeoutRef.current = setTimeout(() => {
      setActiveWordIndex(null);
      setHighlightedSyllableIndices([]);
    }, 2500);

    const wordObj = levelData.words?.[wordIdx];
    const wordAudioUrl = wordObj?.audio_url ?? null;

    speakTherapyWord(wordText.toLowerCase(), wordAudioUrl, () => {
      if (activeTimeoutRef.current) clearTimeout(activeTimeoutRef.current);
      setActiveWordIndex(null);
      setHighlightedSyllableIndices([]);
    });
  };

  /**
   * TTS Playback for an Individual Syllable in Row 2.
   * Highlights the specific syllable and its parent word.
   */
  const handleSyllableClick = (
    syllableText: string,
    globalIndex: number,
    parentWordIdx: number,
    indexInWord: number
  ) => {
    if (isBoardDisabled) return;
    playTapSound();

    setActiveWordIndex(parentWordIdx);
    setHighlightedSyllableIndices([globalIndex]);

    if (activeTimeoutRef.current) {
      clearTimeout(activeTimeoutRef.current);
    }
    activeTimeoutRef.current = setTimeout(() => {
      setActiveWordIndex(null);
      setHighlightedSyllableIndices([]);
    }, 2000);

    const wordObj = levelData.words?.[parentWordIdx];
    const syllableAudioUrl = wordObj?.syllable_audio_url?.[indexInWord] ?? null;

    speakTherapyWord(syllableText.toLowerCase(), syllableAudioUrl, () => {
      if (activeTimeoutRef.current) clearTimeout(activeTimeoutRef.current);
      setActiveWordIndex(null);
      setHighlightedSyllableIndices([]);
    });
  };

  return (
    <BoardVisual isHinting={isHinting} isKaraokeHighlighted={isKaraokeHighlighted}>
      <div className="flex flex-col w-full gap-1.5 sm:gap-2.5">
        {/* =============================================================== */}
        {/* ROW 1: Whole Sentence / Word Header + Play Button + Words       */}
        {/* =============================================================== */}
        <div className="flex items-start justify-between gap-2 sm:gap-4 w-full">
          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap min-w-0 flex-1">
            {/* Left-hand side button: Text-to-Speech Whole Sentence */}
            <button
              type="button"
              disabled={isBoardDisabled}
              onClick={handlePlayFullSentence}
              className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-all duration-300 shadow-sm ${
                isFullSentenceActive && !isBoardDisabled
                  ? 'bg-white text-[#d97706] border-2 border-[#d97706] shadow-[0_0_16px_rgba(255,255,255,0.9)] scale-105 animate-pulse cursor-pointer'
                  : isBoardDisabled
                  ? 'bg-transparent text-[#4d2800]/40 border-2 border-[#855300]/20 cursor-default pointer-events-none shadow-none'
                  : 'bg-[#855300]/20 hover:bg-[#855300]/30 text-[#4d2800] border-2 border-[#855300]/30 active:scale-95 cursor-pointer'
              }`}
              title={isBoardDisabled ? undefined : 'Tap to listen to the full sentence'}
              aria-label="Listen to full sentence"
            >
              <VectorIcon name="volume_up" className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5" />
            </button>

            {/* Row 1 Word Buttons: Light golden-amber theme */}
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
              {mappedData.words.map((word) => {
                const isWordHighlighted =
                  activeWordIndex === word.wordIndex || activeWordIndex === -1;
                const isSelected =
                  isWordHighlighted ||
                  (isKaraokeHighlighted &&
                    (activeSyllableIndex === null ||
                      word.syllableIndices.includes(activeSyllableIndex)));

                return (
                  <button
                    key={word.wordIndex}
                    type="button"
                    disabled={isBoardDisabled}
                    onClick={() => handleWordClick(word.text, word.wordIndex, word.syllableIndices)}
                    className={`relative px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl transition-all duration-300 font-extrabold text-sm sm:text-lg md:text-xl tracking-wide flex items-center justify-center ${
                      isSelected && !isBoardDisabled
                        ? 'bg-[#fef3c7] border-2 border-[#d97706] text-[#78350f] scale-105 shadow-[0_0_16px_rgba(245,158,11,0.5)] ring-2 ring-white cursor-pointer'
                        : isSelected && isBoardDisabled
                        ? 'bg-white/90 border-2 border-[#d97706]/40 text-[#78350f] scale-105 shadow-sm cursor-default pointer-events-none'
                        : isBoardDisabled
                        ? 'bg-transparent border-2 border-[#855300]/20 text-[#4d2800]/70 cursor-default pointer-events-none shadow-none'
                        : 'bg-[#fffbeb] hover:bg-white text-[#78350f] border-2 border-[#f59e0b] shadow-xs active:scale-95 cursor-pointer'
                    }`}
                    title={isBoardDisabled ? undefined : `Tap to listen to "${word.text}"`}
                  >
                    <span>{word.text}</span>
                    {attemptsCount > 0 && <MusicalNoteBadge />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Top Right: Badges with Dynamic Word and Syllable Counts (in flex flow to prevent overlap) */}
          <div className="flex flex-col items-end gap-0.5 select-none pointer-events-none shrink-0">
            <div className="inline-flex items-center gap-1 sm:gap-1.5 text-[#5c3000] font-extrabold text-[11px] sm:text-xs md:text-sm bg-transparent">
              <VectorIcon name="segment" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#855300]" />
              <span>
                {mappedData.words.length > 1
                  ? `${mappedData.words.length} Words • ${mappedData.syllables.length} Syllables`
                  : `${mappedData.syllables.length} Syllables`}
              </span>
            </div>
            <span className="text-[9px] sm:text-[11px] font-bold text-[#684000]/75 tracking-wide text-right">
              {isBoardDisabled ? 'Listen and prepare to speak' : 'Tap word or syllable to listen'}
            </span>
          </div>
        </div>

        {/* Divider Line between Row 1 and Row 2 */}
        <div className="w-full h-px bg-[#855300]/15 my-0.5" />

        {/* =============================================================== */}
        {/* ROW 2: Separated Syllable Pieces with Phoneme Captions          */}
        {/* =============================================================== */}
        <div className="flex items-center flex-wrap gap-1.5 sm:gap-2.5 select-none">
          {mappedData.syllables.map((syl, index) => {
            const isSyllableHighlighted =
              highlightedSyllableIndices.includes(syl.globalIndex) ||
              (isKaraokeHighlighted &&
                (activeSyllableIndex === null || activeSyllableIndex === syl.globalIndex));
            const isSelected = isSyllableHighlighted;

            return (
              <React.Fragment key={syl.globalIndex}>
                {index > 0 && syl.indexInWord === 0 ? (
                  // Spacing / pipe divider between syllables of different words
                  <span className="text-[#855300]/35 text-lg sm:text-2xl font-light mx-0.5">
                    |
                  </span>
                ) : index > 0 ? (
                  // Syllable separator dot within the same word
                  <span className="text-[#855300]/60 text-xl sm:text-2xl leading-none select-none font-black">
                    •
                  </span>
                ) : null}

                {/* Syllable Button: Rich orange theme + Soft cream/white phoneme caption */}
                <button
                  type="button"
                  disabled={isBoardDisabled}
                  onClick={() =>
                    handleSyllableClick(syl.text, syl.globalIndex, syl.wordIndex, syl.indexInWord)
                  }
                  className={`relative px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl md:rounded-3xl flex flex-col items-center justify-center transition-all duration-300 ease-in-out ${
                    isSelected && !isBoardDisabled
                      ? 'bg-white border-3 border-[#ea580c] text-[#855300] shadow-[0_0_24px_rgba(255,255,255,0.95)] scale-105 cursor-pointer'
                      : isSelected && isBoardDisabled
                      ? 'bg-white/95 border-3 border-[#ea580c]/50 text-[#855300] shadow-[0_0_16px_rgba(255,255,255,0.8)] scale-105 cursor-default pointer-events-none'
                      : isBoardDisabled
                      ? 'bg-transparent border-2 border-[#855300]/20 text-[#4d2800]/80 pointer-events-none cursor-default shadow-none'
                      : 'bg-[#ffedd5] hover:bg-[#fed7aa] border-2 border-[#ea580c] text-[#855300] active:scale-95 shadow-sm cursor-pointer'
                  }`}
                  title={isBoardDisabled ? undefined : `Tap to listen to syllable "${syl.text}"`}
                >
                  {/* Syllable Text */}
                  <span className="font-black text-xl sm:text-2xl md:text-3xl lg:text-4xl tracking-wide leading-none">
                    {syl.text}
                  </span>

                  {/* Phoneme IPA Caption: Grouped IPA from PhonemeGrouper.ts for this syllable */}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] sm:text-xs font-bold tracking-wider shadow-xs mt-1 pointer-events-none select-none transition-all duration-300 ${
                      isBoardDisabled
                        ? 'bg-transparent border border-[#855300]/20 text-[#4d2800]/60'
                        : 'bg-[#fff7ed] border border-[#ea580c]/40 text-[#9a3412]'
                    }`}
                  >
                    {syl.phonemeText}
                  </span>

                  {/* Syllable sequence index badge at bottom right */}
                  <span
                    className={`absolute bottom-1 right-1.5 sm:bottom-1.5 sm:right-2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-[8px] sm:text-[10px] rounded-full text-white font-black flex items-center justify-center leading-none pointer-events-none select-none ${
                      isBoardDisabled ? 'bg-black/20' : 'bg-black/35'
                    }`}
                  >
                    {syl.globalIndex + 1}
                  </span>

                  {/* Musical Note Badge */}
                  {attemptsCount > 0 && <MusicalNoteBadge />}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </BoardVisual>
  );
};
