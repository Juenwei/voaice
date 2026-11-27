/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { DotLottieReact, type DotLottie } from '@lottiefiles/dotlottie-react';
import { playTapSound } from '../../../utils/SoundEffects';
import { SquirrelMascotSvg, VectorIcon } from '../../../data/game_mock/SampleIllustration';
import defaultStar1Src from '../../../assets/games/star1_bf7e09da.json?url';
import defaultStar2Src from '../../../assets/games/star2_b84fca56.json?url';

// ============================================================================
// LevelStars Component & Types (Combined)
// ============================================================================

export interface LevelStarsProps {
  /**
   * Number of acquired stars for the level (0 to 4).
   * Values outside the 0–4 range are automatically clamped.
   */
  acquiredStars: number;
  /**
   * Whether the level was passed. If false, no star animations are played.
   * @default true
   */
  isPass?: boolean;
  /**
   * Source path or URL for stars 1 to 3 (indices 0, 1, 2).
   * @default '/star1.lottie'
   */
  star1Src?: string;
  /**
   * Source path or URL for the 4th star (index 3).
   * @default '/star2.lottie'
   */
  star2Src?: string;
  /**
   * Optional custom CSS class for the parent container.
   */
  className?: string;
}

interface StarArchConfig {
  yOffset: number; // vertical curve displacement in px
  rotate: number; // rotation in degrees
}

// Curvy arch positioning: outer stars lower down, inner stars arched up
const STAR_ARCH_CONFIG: StarArchConfig[] = [
  { yOffset: 28, rotate: -16 },
  { yOffset: -8, rotate: -5 },
  { yOffset: -8, rotate: 5 },
  { yOffset: 28, rotate: 16 },
];

export const LevelStars: React.FC<LevelStarsProps> = ({
  acquiredStars,
  isPass = true,
  star1Src = defaultStar1Src,
  star2Src = defaultStar2Src,
  className = '',
}) => {
  // 1. Data Validation: strictly clamp acquiredStars within range [0, 4]
  // When isPass is false or acquiredStars is 0, clamp to 0 so no star animation plays
  const clampedStars =
    !isPass || Number(acquiredStars) <= 0
      ? 0
      : Math.max(0, Math.min(4, Math.floor(Number(acquiredStars) || 0)));

  // 2. DotLottie instance storage and playback tracking
  const dotLottieInstancesRef = useRef<(DotLottie | null)[]>([null, null, null, null]);
  const playedIndicesRef = useRef<Set<number>>(new Set());

  // 3. Sequential playback with 500ms delay per acquired star
  useEffect(() => {
    playedIndicesRef.current.clear();
    const timeouts: ReturnType<typeof setTimeout>[] = [];

    // Ensure all instances are stopped when clampedStars is 0 or changes
    dotLottieInstancesRef.current.forEach((instance) => {
      if (instance) {
        instance.stop();
      }
    });

    if (clampedStars <= 0) {
      return () => {
        timeouts.forEach((timer) => clearTimeout(timer));
      };
    }

    for (let index = 0; index < clampedStars; index++) {
      const targetIndex = index;
      const delayMs = targetIndex * 500;

      const timer = setTimeout(() => {
        playedIndicesRef.current.add(targetIndex);
        const instance = dotLottieInstancesRef.current[targetIndex];
        if (instance) {
          instance.stop();
          instance.play();
        }
      }, delayMs);

      timeouts.push(timer);
    }

    return () => {
      timeouts.forEach((timer) => clearTimeout(timer));
    };
  }, [clampedStars]);

  // Instance callback and asset load synchronization
  const handleDotLottieRef = (index: number) => (instance: DotLottie | null) => {
    dotLottieInstancesRef.current[index] = instance;

    if (instance) {
      instance.addEventListener('load', () => {
        // If the 500ms sequential timer fired before network load completed, trigger play immediately
        if (playedIndicesRef.current.has(index)) {
          instance.stop();
          instance.play();
        } else {
          instance.stop();
        }
      });
    }
  };

  return (
    <div
      className={`relative w-full max-w-2xl sm:max-w-3xl h-32 sm:h-40 md:h-48 mx-auto flex items-center justify-center select-none overflow-visible ${className}`}
      aria-label={`Reward stars: ${clampedStars} of 4 stars acquired`}
    >
      {/* 4 stars centrally aligned with exactly 5px spacing between each star */}
      <div className="flex items-center justify-center gap-[5px] w-full max-w-full px-1">
        {STAR_ARCH_CONFIG.map((star, index) => {
          const isFourthStar = index === 3;
          const starSrc = isFourthStar ? star2Src : star1Src;
          const isAcquired = index < clampedStars;

          // Check if this star uses star.json / star1.json -> make it 50% larger (1.5x)
          const isStarJson =
            starSrc.toLowerCase().includes('star.json') ||
            starSrc.toLowerCase().includes('star1') ||
            (!isFourthStar && !starSrc.toLowerCase().includes('star2'));

          return (
            <div
              key={index}
              className={`relative flex items-center justify-center shrink-0 transition-opacity duration-300 w-[84px] h-[84px] sm:w-[116px] sm:h-[116px] md:w-[140px] md:h-[140px] ${
                isAcquired ? 'opacity-100' : 'opacity-40'
              }`}
              style={{
                transform: `translateY(${star.yOffset}px) rotate(${star.rotate}deg)`,
                transformOrigin: 'center center',
              }}
            >
              {/* Star content with 50% enlargement for star.json */}
              <div
                className="w-full h-full flex items-center justify-center pointer-events-none"
                style={{
                  transform: isStarJson ? 'scale(1.5)' : 'scale(1)',
                  transformOrigin: 'center center',
                }}
              >
                <DotLottieReact
                  src={starSrc}
                  autoplay={false}
                  loop={false}
                  dotLottieRefCallback={handleDotLottieRef(index)}
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// LevelResultOverlay Component & Types
// ============================================================================

export type StarCount = 0 | 1 | 2 | 3 | 4;

export interface ResultDataProps {
  isPass: boolean; // Result of the level, it decides what content will show.
  starCount: StarCount; // Stars acquired by user in this level (range 0 to 4)
  onButtonCallback: () => void; // Button onclick function
  wordAnswer?: string;
}

export const LevelResultOverlay: React.FC<ResultDataProps> = ({
  isPass,
  starCount,
  onButtonCallback,
  wordAnswer
}) => {
  // Data validation: starCount can only be an integer strictly in range 0 to 4
  const validatedStarCount = Math.max(
    0,
    Math.min(4, Math.round(typeof starCount === 'number' && !Number.isNaN(starCount) ? starCount : 0))
  );

  // When isPass is false or starCount is 0, do not play any star animation (0 acquired stars)
  const effectiveAcquiredStars = !isPass || validatedStarCount === 0 ? 0 : validatedStarCount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-md bg-[#091e26]/45 anim-overlay-backdrop select-none rounded-3xl rounded-[0px] rounded-modal-card overflow-y-auto overflow-x-hidden"
      style={{ borderRadius: '40px' }}
    >
      {/* Modal Dialog Card Container */}
      <div
        className="relative w-full max-w-xl sm:max-w-2xl md:max-w-3xl rounded-3xl rounded-[0px] rounded-modal-card p-5 sm:p-7 flex flex-col items-center text-center select-none my-auto"
        style={{ borderRadius: '40px' }}
      >
        {/* Animated 2D Panel Card Background (scales & pops up right after mascot) */}
        <div
          className="absolute inset-0 bg-white rounded-3xl rounded-[0px] rounded-modal-card shadow-[0_25px_60px_-10px_rgba(133,83,0,0.3)] border-2 border-[#ffeed1] anim-panel-pop-up pointer-events-none"
          style={{ borderRadius: '40px' }}
        />

        {/* Decorative Floating Confetti Elements (fade in after panel pops) */}
        <div
          className="absolute inset-0 pointer-events-none overflow-visible anim-confetti-fade-in rounded-[40px] rounded-modal-card"
          style={{ borderRadius: '40px' }}
        >
          {isPass ? (
            <>
              <div className="absolute -top-3 left-10 text-xl animate-spin" style={{ animationDuration: '9s' }}>✨</div>
              <div className="absolute top-8 right-8 text-2xl animate-pulse">🌟</div>
              <div className="absolute top-1/3 left-4 text-sm text-[#fea619]">🎉</div>
              <div className="absolute top-1/2 right-6 text-sm text-[#13ba82]">✨</div>
              <div className="absolute -top-2 right-16 text-lg">🎊</div>
            </>
          ) : (
            <>
              <div className="absolute -top-3 left-10 text-xl animate-spin" style={{ animationDuration: '9s' }}>✨</div>
              <div className="absolute top-8 right-8 text-2xl animate-pulse">🌟</div>
              <div className="absolute top-1/3 left-4 text-sm text-[#fea619]">✨</div>
              <div className="absolute top-1/2 right-6 text-sm text-[#006875]">✨</div>
              <div className="absolute -top-2 right-16 text-lg">🌟</div>
            </>
          )}
        </div>

        {/* Mascot Avatar with Badge (Pops in first with lively 2D bounce) */}
        <div className="relative z-20 -mt-16 sm:-mt-20 mb-3 flex flex-col items-center anim-mascot-entrance">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-tr from-[#ffe6b3] via-[#ffeed8] to-white p-2 shadow-lg border-4 border-white flex items-center justify-center anim-mascot">
            <SquirrelMascotSvg className="w-24 h-24 sm:w-28 sm:h-28" />
          </div>
          <span className="absolute -bottom-1 bg-[#fea619] text-[#2a1700] text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full shadow border border-white">
            {isPass ? 'Super!' : 'Try Again!'}
          </span>
        </div>

        {/* LevelStars: 4 Lottie Animated Stars in an Upward Arch with Sequential 500ms Playback */}
        <div className="relative z-10 my-2 sm:my-4 w-full anim-stars-container">
          <LevelStars
            acquiredStars={effectiveAcquiredStars}
            isPass={isPass}
            star1Src={defaultStar1Src}
            star2Src={defaultStar2Src}
          />
        </div>

        {/* Headline & Subtitle (Fades + Slides In) */}
        <div className="relative z-10 anim-text-slide-in">
          <h2 className="font-extrabold text-2xl sm:text-4xl text-[#091e26] tracking-tight leading-tight flex items-center justify-center gap-2 mb-2">
            {isPass ? (
              <>
                Super Talking! <span>🎉</span>
              </>
            ) : (
              <>
                Almost There! <span>🌟</span>
              </>
            )}
          </h2>

          {!isPass && (
            <p className="text-base sm:text-lg text-[#3c494b] font-medium mt-1 mb-2">
              {wordAnswer ? (
                <>
                  Let&apos;s practice saying{' '}
                  <span className="font-bold text-[#006875] bg-[#e6f6ff] px-2 py-0.5 rounded-md">
                    &quot;{wordAnswer}&quot;
                  </span>{' '}
                  one more time together!
                </>
              ) : (
                <>Let&apos;s practice one more time together!</>
              )}
            </p>
          )}
        </div>

        {/* Big Tactile CTA Button (Fades + Slides In) */}
        <div className="relative z-10 w-full mt-2 flex justify-center anim-btn-slide-in">
          {isPass ? (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onButtonCallback();
              }}
              className="w-full sm:w-4/5 h-16 sm:h-[68px] rounded-2xl bg-gradient-to-r from-[#10b981] to-[#00875a] text-white font-extrabold text-xl sm:text-2xl shadow-[0_12px_28px_rgba(16,185,129,0.42)] hover:brightness-105 active:scale-95 transition-all flex items-center justify-center gap-3 border-2 border-emerald-300/40 cursor-pointer"
            >
              <span>Next Sound</span>
              <VectorIcon name="arrow_forward" className="w-7 h-7" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onButtonCallback();
              }}
              className="w-full sm:w-4/5 h-16 sm:h-[68px] rounded-2xl bg-[#fea619] hover:bg-[#f59e0b] text-[#2a1700] font-extrabold text-xl sm:text-2xl shadow-[0_12px_28px_rgba(133,83,0,0.3)] active:scale-95 transition-all flex items-center justify-center gap-3 border-2 border-white cursor-pointer"
            >
              <VectorIcon name="replay" className="w-7 h-7" />
              <span>Try Again</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LevelResultOverlay;
