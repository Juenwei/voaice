/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ChildUser, CourseData } from '../../types/GameModels';
import { playTapSound } from '../../utils/SoundEffects';
import { VectorIcon } from '../../data/game_mock/SampleIllustration';

interface HeaderBarProps {
  childUser: ChildUser;
  courseData: CourseData;
  onPauseClick: () => void;
  starBounce: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  childUser,
  courseData,
  onPauseClick,
  starBounce
}) => {
  const allLevels = courseData.levels;
  const totalLevels = allLevels.length;
  const currentLevel = courseData.getCurrentLevel();

  // Blobbing animation state for ChildProfileSnippet and floating +1 indicators for StarCount
  const [isBlobbing, setIsBlobbing] = useState<boolean>(false);
  const [floatingPlusOnes, setFloatingPlusOnes] = useState<Array<{ id: number }>>([]);

  useEffect(() => {
    const handleStarArrived = () => {
      // 1. Trigger blobbing squish/bounce animation on ChildProfileSnippet
      setIsBlobbing(false);
      requestAnimationFrame(() => {
        setIsBlobbing(true);
      });

      // 2. Generate floating +1 text in StarCount component
      const badgeId = Date.now() + Math.random();
      setFloatingPlusOnes((prev) => [...prev, { id: badgeId }]);

      // Remove after animation finishes
      setTimeout(() => {
        setFloatingPlusOnes((prev) => prev.filter((item) => item.id !== badgeId));
      }, 900);
    };

    window.addEventListener('star-arrived', handleStarArrived);
    return () => {
      window.removeEventListener('star-arrived', handleStarArrived);
    };
  }, []);

  // Reset blobbing after duration
  useEffect(() => {
    if (!isBlobbing) return;
    const timer = setTimeout(() => setIsBlobbing(false), 550);
    return () => clearTimeout(timer);
  }, [isBlobbing]);

  // Max 8 dots
  const maxDots = 8;
  const visibleLevels = allLevels.slice(0, maxDots);
  const overflow = totalLevels > maxDots ? totalLevels - maxDots : 0;

  return (
    <header className="relative z-20 w-[92%] max-w-[1180px] mx-auto flex items-center justify-between gap-2 bg-white/95 backdrop-blur-md px-3 sm:px-6 py-1 sm:py-1.5 rounded-full shadow-[0_8px_25px_-6px_rgba(0,104,117,0.08)] border border-white/80 shrink-0">
      {/* Top-Left: Profile Pill (ChildProfileSnippet) */}
      <div
        className={`flex items-center gap-1.5 sm:gap-2.5 bg-[#e6f6ff]/90 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full border border-[#d6ebf7]/40 shadow-sm transition-transform duration-200 hover:scale-[1.03] select-none shrink-0 ${
          isBlobbing ? 'anim-profile-blob ring-2 ring-amber-300/80 shadow-md' : ''
        }`}
        id="child-profile-pill"
      >
        <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#006875] text-white flex items-center justify-center font-bold text-xs sm:text-sm shadow-sm ring-2 ring-white shrink-0">
          {childUser.name.charAt(0)}
        </div>
        <span className="font-extrabold text-xs sm:text-sm md:text-base text-[#091e26] tracking-tight truncate max-w-[90px] sm:max-w-[160px]">
          {childUser.name}
        </span>
        <div
          id="header-star-count"
          className={`relative flex items-center gap-1 bg-[#ffeed9] text-[#704200] px-2 sm:px-2.5 py-0.5 rounded-full border border-[#fed7aa]/50 shadow-sm transition-transform duration-300 ${
            starBounce || isBlobbing ? 'scale-115 bg-amber-200 ring-2 ring-amber-300' : ''
          }`}
        >
          <span className="text-xs sm:text-sm leading-none inline-block anim-star select-none">
            ⭐
          </span>
          <span className="font-extrabold text-xs sm:text-sm tracking-tight text-[#4d2800] tabular-nums">
            {childUser.progress_star_count}
          </span>

          {/* Floating +1 badges generated for each arriving star */}
          {floatingPlusOnes.map((item) => (
            <span
              key={item.id}
              className="absolute -top-3.5 -right-2 text-[10px] font-black bg-amber-500 text-white px-1.5 py-0.5 rounded-full shadow-md anim-star-float-up pointer-events-none select-none z-30"
            >
              +1
            </span>
          ))}

          {starBounce && floatingPlusOnes.length === 0 && (
            <span className="absolute -top-3.5 -right-1.5 text-[10px] font-black bg-amber-500 text-white px-1 py-0.2 rounded-full animate-bounce shadow">
              +1
            </span>
          )}
        </div>
      </div>

      {/* Top-Center: Level Dots (8 max + overflow counter pill) */}
      <div className="flex items-center gap-1 sm:gap-1.5 bg-[#e6f6ff]/80 px-2 sm:px-3.5 py-0.5 sm:py-1 rounded-full border border-[#d6ebf7]/40 shadow-sm overflow-x-auto max-w-full">
        <div className="flex items-center gap-1 sm:gap-1.5">
          {visibleLevels.map((level, index) => {
            const isCurrent = currentLevel.id !== 0 && level.id === currentLevel.id;
            const isCompleted = !isCurrent && level.status === 'completed';
            const isSkipped = !isCurrent && level.status === 'skipped';

            // 1. Completed Level Visual (Green Check)
            if (isCompleted) {
              return (
                <div
                  key={level.id || index}
                  className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full bg-[#10b981] text-white flex items-center justify-center shadow-sm shrink-0"
                  title={`Level ${index + 1}: "${level.sentence}" (Completed)`}
                >
                  <VectorIcon name="check" className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
              );
            }

            // 2. Current Playing Level Visual (Pulsing Amber Play Arrow — status is incomplete)
            if (isCurrent) {
              return (
                <div
                  key={level.id || index}
                  className="relative w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full bg-[#fea619] text-[#331c00] flex items-center justify-center shadow-md anim-amber-pulse shrink-0"
                  title={`Current Mission: Level ${index + 1} "${level.sentence}" (Incomplete)`}
                >
                  <VectorIcon name="play_arrow" className="w-3 h-3 sm:w-3.5 sm:h-3.5 translate-x-[0.5px]" />
                </div>
              );
            }

            // 3. Skipped Level Visual (Amber-Tinted Skip Arrow Badge)
            if (isSkipped) {
              return (
                <div
                  key={level.id || index}
                  className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full bg-[#fef3c7] text-[#b45309] border border-[#f59e0b]/70 flex items-center justify-center shadow-xs shrink-0"
                  title={`Level ${index + 1}: "${level.sentence}" (Skipped)`}
                >
                  <VectorIcon name="arrow_forward" className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
              );
            }

            // 4. Upcoming Incomplete Level Visual (Numbered Grey-Sky Circle)
            return (
              <div
                key={level.id || index}
                className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full bg-[#d0e6f1] flex items-center justify-center border border-[#d6ebf7] text-[10px] sm:text-[11px] font-bold text-[#3c494b] shrink-0"
                title={`Level ${index + 1}: "${level.sentence}" (Incomplete)`}
              >
                {index + 1}
              </div>
            );
          })}
        </div>
        {overflow > 0 && (
          <div className="ml-0.5 px-1.5 sm:px-2 py-0.5 rounded-full bg-[#d6ebf7] text-[#3c494b] font-extrabold text-[10px] sm:text-[11px] shrink-0">
            +{overflow}
          </div>
        )}
      </div>

      {/* Top-Right: Pause Button */}
      <button
        aria-label="Pause session"
        onClick={() => {
          playTapSound();
          onPauseClick();
        }}
        className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full bg-[#dcf1fd] hover:bg-[#d6ebf7] active:scale-95 transition-all flex items-center justify-center text-[#006875] shadow-sm border border-[#d6ebf7]/60 cursor-pointer group shrink-0"
      >
        <VectorIcon name="pause" className="w-4 h-4 sm:w-4.5 sm:h-4.5 group-hover:scale-110 transition-transform" />
      </button>
    </header>
  );
};
