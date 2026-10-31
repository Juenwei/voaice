/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { GameContent } from '../../types/GameModels';
import type { GameState } from '../../data/state/GameStateMachine';
import { playTapSound, speakTherapyWord } from '../../utils/SoundEffects';
import { VectorIcon } from '../../data/game_mock/SampleIllustration';

// ============================================================================
// Script-Scope Theme Templates (Color & Border definitions)
// ============================================================================

export interface SyllableColorTheme {
  bgColor: string; // Background color class
  borderColor: string; // Border color class
}

// Template 1: Light orange background with dark orange border
export const ORANGE_CLICK_THEME: SyllableColorTheme = {
  bgColor: 'bg-[#ffedd5]',
  borderColor: 'border-[#ea580c]'
};

// Template 2: White background with light grey border
export const WHITE_HINT_THEME: SyllableColorTheme = {
  bgColor: 'bg-white',
  borderColor: 'border-[#e2e8f0]'
};

// ============================================================================
// Helper: MusicalNoteBadge (invoked on syllable button click)
// ============================================================================

export const MusicalNoteBadge: React.FC = () => (
  <div className="absolute -top-3 -right-3 bg-[#13ba82] text-white rounded-full w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center shadow-md animate-bounce ring-2 ring-white">
    <VectorIcon name="music_note" className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
  </div>
);

// ============================================================================
// 1. SingleSyllablesVisual (Individual Syllable Button)
// ============================================================================

export interface SingleSyllablesVisualProps {
  id: number; // Own id: int starting with 0
  syllable: { text: string; phoneme: string };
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
  attemptsCount
}) => {
  // Own boolean isHighlighted state
  const [isHighlighted, setIsHighlighted] = useState<boolean>(false);
  const [isDisabled, setIsDisabled] = useState<boolean>(true);

  // 1. Listen to viewState changes with switch statement
  // Button disabled is false when viewState == 'Idle' and attemptsCount >= 1, other is true
  useEffect(() => {
    switch (viewState) {
      case 'Idle':
        // When play attempts is 0/1st time, it is not interactable; from 2nd time (attemptsCount >= 1) it is interactable
        setIsDisabled(attemptsCount !== undefined ? attemptsCount < 1 : false);
        break;
      case 'Preparing':
      case 'Hinting':
      case 'Recording':
      case 'Evaluating':
      default:
        setIsDisabled(true);
        break;
    }
  }, [viewState, attemptsCount]);

  // 2. Local ID & activeHighlightIndex animation trigger
  // Do highlight animation when pass in index is same as local id and isHighlighted == false
  // Do unhighlight animation when pass in index is different and isHighlighted == true
  useEffect(() => {
    const isTarget = Boolean(isSelected && activeHighlightIndex === id);
    if (isTarget && !isHighlighted) {
      setIsHighlighted(true);
    } else if (!isTarget && isHighlighted) {
      setIsHighlighted(false);
    }
  }, [isSelected, activeHighlightIndex, id, isHighlighted]);

  // Determine state-specific classes using the passed-in color templates
  let stateClasses = '';
  if (isHighlighted) {
    // Smooth scale up with glowing border and white fill
    stateClasses = `${hintTheme.bgColor} ${hintTheme.borderColor} border-3 text-[#855300] shadow-[0_0_24px_rgba(255,255,255,0.95)] scale-105 cursor-default`;
  } else if (isSelected) {
    // Button click animation with light orange background & dark orange border
    stateClasses = `${clickTheme.bgColor} ${clickTheme.borderColor} border-3 text-[#855300] shadow-[0_0_24px_rgba(234,88,12,0.35)] scale-105 cursor-pointer`;
  } else if (isDisabled) {
    // Disabled (locked, recording, or hinting when unhighlighted)
    stateClasses = 'bg-transparent border-transparent text-[#351900] pointer-events-none cursor-default shadow-none';
  } else {
    // Unlocked normal interactive state
    stateClasses = 'bg-[#855300]/15 border-transparent hover:bg-white/20 active:scale-95 text-[#351900] cursor-pointer';
  }

  const isButtonDisabled = isDisabled && !isHighlighted;

  return (
    <button
      type="button"
      disabled={isButtonDisabled}
      onClick={onClick}
      className={`relative ${
        compact
          ? 'px-3 sm:px-4 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl'
          : 'px-4 sm:px-6 py-2 sm:py-3 rounded-2xl sm:rounded-3xl'
      } flex flex-col items-center justify-center transition-all duration-300 ease-in-out ${stateClasses}`}
      title={isButtonDisabled ? undefined : `Tap to listen to "${syllable.text}"`}
    >
      <span
        className={`font-extrabold ${
          compact
            ? 'text-xl sm:text-2xl md:text-3xl'
            : 'text-3xl sm:text-5xl lg:text-6xl'
        } tracking-wide leading-none`}
      >
        {syllable.text}
      </span>
      <span
        className={`${
          compact
            ? 'text-[9px] sm:text-[11px] mt-0.5'
            : 'text-xs sm:text-sm mt-1'
        } font-bold text-[#684000] tracking-wider uppercase`}
      >
        {syllable.phoneme}
      </span>

      {/* Syllable sequence index badge: half-transparent background at bottom-right corner */}
      <span
        className={`absolute ${
          compact
            ? 'bottom-1 right-1.5 w-3.5 h-3.5 sm:w-4 sm:h-4 text-[9px] sm:text-[10px]'
            : 'bottom-1.5 right-2 sm:bottom-2 sm:right-2.5 w-4 h-4 sm:w-5 sm:h-5 text-[10px] sm:text-xs'
        } rounded-full bg-black/35 text-white font-black flex items-center justify-center leading-none pointer-events-none select-none`}
      >
        {id + 1}
      </span>

      {/* Musical note badge invoked when button is clicked */}
      {isSelected && !isHighlighted && <MusicalNoteBadge />}
    </button>
  );
};

// ============================================================================
// 2. SyllablesGroup (Container & Separators for Syllables List)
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
        // When activeSyllableIndex is null during karaoke, highlight all syllables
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
      className={`relative w-full rounded-2xl sm:rounded-3xl transition-all duration-500 ease-in-out shadow-[0_8px_24px_-4px_rgba(254,166,25,0.35)] flex flex-row items-center justify-between border-2 px-5 sm:px-8 py-3.5 sm:py-4 gap-4 transform ${
        isHinting
          // If Hinting, fill the remaining space after close the action bar.
          ? 'flex-1 min-h-[100px] sm:min-h-[110px] h-full translate-y-1 sm:translate-y-2'
          : 'shrink-0 h-auto translate-y-0'
      } ${
        isKaraokeHighlighted
          ? 'bg-[#ffe885] border-[#f59e0b] ring-6 ring-[#fef08a] shadow-[0_0_30px_rgba(254,166,25,0.55)]'
          : 'bg-[#fea619] border-[#ffb95f]'
      }`}
      style={{ willChange: 'flex-grow, height, transform' }}
    >
      {children}
    </div>
  );
};

// ============================================================================
// Main SyllablesBoard Component
// ============================================================================

interface SyllablesBoardProps {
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
  const syllables = levelData.syllables;

  const [clickedSyllableIndex, setClickedSyllableIndex] = useState<number | null>(null);
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  const handleSyllableClick = (syllableText: string, index: number) => {
    // Only interactable in Idle state and starting from second play attempt (attemptsCount >= 1)
    if (viewState !== 'Idle') return;
    if (attemptsCount < 1) return;
    playTapSound();

    // Set clicked active state for visual feedback
    setClickedSyllableIndex(index);
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }
    clickTimeoutRef.current = setTimeout(() => {
      setClickedSyllableIndex(null);
    }, 700);

    speakTherapyWord(syllableText.toLowerCase(), () => {
      setClickedSyllableIndex(null);
    });
  };

  return (
    <BoardVisual isHinting={isHinting} isKaraokeHighlighted={isKaraokeHighlighted}>
      {/* Left: Graphic EQ Icon + Dynamic Syllable Targets */}
      <div className="flex items-center gap-3 sm:gap-5 w-auto justify-start">
        <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-[#855300]/15 flex items-center justify-center text-[#4d2800] shadow-inner shrink-0">
          <VectorIcon name="graphic_eq" className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>

        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest font-extrabold text-[#4d2800]/80 block mb-1">
            Say the sounds
          </span>

          {/* Dynamic Syllables Container */}
          <SyllablesGroup
            syllables={syllables}
            viewState={viewState}
            isKaraokeHighlighted={isKaraokeHighlighted}
            activeSyllableIndex={activeSyllableIndex}
            clickedSyllableIndex={clickedSyllableIndex}
            onSyllableClick={handleSyllableClick}
            clickTheme={ORANGE_CLICK_THEME}
            hintTheme={WHITE_HINT_THEME}
            attemptsCount={attemptsCount}
          />
        </div>
      </div>

      {/* Right: Badge with Dynamic Count "{LevelData.syllables.length} Syllables" placed at top right corner without button background */}
      <div className="absolute top-2.5 right-4 sm:top-3 sm:right-6 flex flex-col items-end gap-0.5 select-none pointer-events-none">
      <div className="inline-flex items-center gap-1.5 text-[#5c3000] font-extrabold text-xs sm:text-sm bg-transparent">
          <VectorIcon name="segment" className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#855300]" />
          <span>{syllables.length} Syllables</span>
        </div>
        <span className="text-[10px] sm:text-[11px] font-bold text-[#684000]/75 tracking-wide text-right">
          Tap syllable to listen
        </span>
      </div>
    </BoardVisual>
  );
};

