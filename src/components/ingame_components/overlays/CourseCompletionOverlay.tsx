/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { playCelebrationFanfare, playTapSound } from '../../../utils/SoundEffects';
import { GoldenTrophySvg, LevelProgressRingSvg, VectorIcon } from '../../../data/game_mock/SampleIllustration';
import type { GameCompletionResponse } from '../../../types/GameModels';

interface CourseCompletionOverlayProps {
  childName: string;
  totalLevels: number;
  totalStars: number;
  onBackToDashboard: () => void;
  completionData?: GameCompletionResponse | null;
}

export const CourseCompletionOverlay: React.FC<CourseCompletionOverlayProps> = ({
  childName,
  totalLevels,
  totalStars,
  onBackToDashboard,
  completionData
}) => {
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    playCelebrationFanfare();
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleClose = () => {
    if (isClosing) return;
    playTapSound();
    setIsClosing(true);

    // Animation completes within 0.8 second (scale out + fade out)
    closeTimerRef.current = setTimeout(() => {
      onBackToDashboard();
    }, 600);
  };

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-[#091e26]/55 backdrop-blur-md select-none overflow-hidden cursor-pointer ${
        isClosing ? 'anim-course-backdrop-out pointer-events-none' : 'anim-course-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Course Completion Modal"
    >
      <style>{`
        @keyframes courseBackdropIn {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes courseBackdropOut {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes coursePanelIn {
          0% { opacity: 0; transform: scale(0.95); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes coursePanelOut {
          0% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.95); }
        }
        .anim-course-backdrop-in {
          animation: courseBackdropIn 0.35s ease-out forwards;
        }
        .anim-course-backdrop-out {
          animation: courseBackdropOut 0.35s ease-in forwards;
        }
        .anim-course-panel-in {
          animation: coursePanelIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .anim-course-panel-out {
          animation: coursePanelOut 0.35s ease-in forwards;
        }
      `}</style>

      {/* Falling Confetti Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="absolute top-0 left-[6%] w-3.5 h-7 bg-amber-400 rounded-full anim-confetti-1 shadow-sm" />
        <div className="absolute top-0 left-[18%] w-3 h-3 bg-rose-400 rounded-sm rotate-45 anim-confetti-3 shadow-sm" />
        <div className="absolute top-0 left-[32%] w-4 h-2 bg-cyan-400 rounded-full anim-confetti-2 shadow-sm" />
        <div className="absolute top-0 left-[48%] w-3.5 h-3.5 bg-emerald-400 rounded-full anim-confetti-4 shadow-sm" />
        <div className="absolute top-0 left-[64%] w-4 h-6 bg-purple-400 rounded-md anim-confetti-1 shadow-sm" />
        <div className="absolute top-0 left-[76%] w-3 h-6 bg-amber-500 rounded-full anim-confetti-3 shadow-sm" />
        <div className="absolute top-0 left-[88%] w-4 h-2 bg-rose-500 rounded-full anim-confetti-4 shadow-sm" />
      </div>

      {/* Main Celebration Card: stretches with parent element using top & bottom margins, 2-column layout, NO scrollbar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full max-w-4xl max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3.5rem)] my-2 sm:my-4 bg-white/95 backdrop-blur-xl rounded-3xl sm:rounded-[36px] border-2 border-sky-100 shadow-2xl p-5 sm:p-7 md:p-8 flex flex-col md:flex-row items-center justify-between gap-5 md:gap-8 overflow-hidden cursor-default ${
          isClosing ? 'anim-course-panel-out' : 'anim-course-panel-in'
        }`}
      >
        {/* Left Column: Trophy & Celebratory Headlines */}
        <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">
          {/* Milestone Badge */}
          <div className="flex items-center gap-2 px-3.5 py-1 bg-[#e6f6ff] rounded-full border border-sky-100 text-[#006875] mb-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
              Speech Quest · Milestone Reached
            </span>
          </div>

          {/* Laurel Crown & Golden Trophy Cup with Mascot */}
          <div className="relative flex items-center justify-center my-1 sm:my-2 shrink-0">
            {/* Floating Left Star */}
            <div className="absolute -left-10 sm:-left-16 top-2 anim-star" style={{ animationDelay: '0.2s' }}>
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center shadow-md shadow-amber-200 text-white transform -rotate-12">
                <VectorIcon name="star" className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
            </div>

            {/* Floating Right Star */}
            <div className="absolute -right-10 sm:-right-16 top-2 anim-star" style={{ animationDelay: '0.7s' }}>
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center shadow-md shadow-amber-200 text-white transform rotate-12">
                <VectorIcon name="star" className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
            </div>

            {/* Golden Trophy Vector Art */}
            <div className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 anim-trophy">
              <GoldenTrophySvg />
            </div>
          </div>

          {/* Champion Badge */}
          <div className="-mt-2 mb-2 z-20 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-white shadow-sm text-xs sm:text-sm font-extrabold tracking-wide">
              <VectorIcon name="workspace_premium" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Full Quest Champion
            </span>
          </div>

          {/* Congratulatory Headline */}
          <h1 className="font-extrabold text-2xl sm:text-3xl md:text-4xl text-[#091e26] tracking-tight leading-tight shrink-0">
            Course Completed! <span>🎉</span>
          </h1>
          <p className="text-sm sm:text-base md:text-lg font-bold text-[#006875] mt-1 shrink-0">
            You did an amazing job,{' '}
            <span className="text-amber-600 underline decoration-amber-300 decoration-wavy decoration-2">
              {childName}!
            </span>
          </p>
        </div>

        {/* Vertical Divider for Desktop */}
        <div className="hidden md:block w-px self-stretch bg-gradient-to-b from-transparent via-sky-200 to-transparent shrink-0" />

        {/* Right Column: 3 Stat Cards & Primary Action Button */}
        <div className="flex-1 w-full flex flex-col justify-between items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-full flex flex-col gap-2.5 sm:gap-3">
            {/* Stat 1: Level Progress */}
            <div className="bg-white/90 rounded-2xl p-3 sm:p-3.5 border-2 border-emerald-100 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                  <LevelProgressRingSvg />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                      <VectorIcon name="check" className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
                <div className="text-left">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#006875] block">
                    LEVEL PROGRESS
                  </span>
                  <p className="font-extrabold text-sm sm:text-base text-[#091e26]">
                    {totalLevels} / {totalLevels} Levels Completed
                  </p>
                </div>
              </div>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                100%
              </span>
            </div>

            {/* Stat 2: Star Vault */}
            <div className="bg-white/90 rounded-2xl p-3 sm:p-3.5 border-2 border-amber-100 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-white flex items-center justify-center shadow-sm shrink-0">
                  <VectorIcon name="star" className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 block">
                    STAR VAULT
                  </span>
                  <p className="font-extrabold text-sm sm:text-base text-[#091e26]">
                    {totalStars} Stars Earned
                  </p>
                </div>
              </div>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                ⭐ Collected
              </span>
            </div>

            {/* Stat 3: Special Honor / Final Score */}
            <div className="bg-white/90 rounded-2xl p-3 sm:p-3.5 border-2 border-sky-100 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#006875] via-[#0eb4c9] to-cyan-300 text-white flex items-center justify-center shadow-sm shrink-0">
                  <VectorIcon name="military_tech" className="w-6 h-6" />
                </div>
                <div className="text-left min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#006875] block">
                    {completionData ? 'THERAPY ACCURACY' : 'SPECIAL HONOR'}
                  </span>
                  <p className="font-extrabold text-sm sm:text-base text-[#091e26] truncate">
                    {completionData
                      ? `${completionData.ovr_score.toFixed(1)}% Overall Score`
                      : 'Speech Superstar 🎖️'}
                  </p>
                  {completionData && (
                    <span className="text-[10px] font-semibold text-slate-500 block truncate">
                      S: {completionData.ovr_substitution.toFixed(0)}% · O: {completionData.ovr_omission.toFixed(0)}% · D: {completionData.ovr_distortion.toFixed(0)}% · A: {completionData.ovr_addition.toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 shrink-0">
                {completionData ? `${completionData.ovr_score.toFixed(0)}%` : 'Unlocked'}
              </span>
            </div>
          </div>

          {/* Primary Action Button */}
          <div className="w-full pt-1 shrink-0">
            <button
              type="button"
              disabled={isClosing}
              onClick={handleClose}
              className="w-full h-12 sm:h-13 px-6 py-2.5 bg-gradient-to-r from-[#006875] to-[#0eb4c9] hover:from-[#004f59] hover:to-[#0aa1b4] text-white font-extrabold text-base sm:text-lg rounded-full shadow-lg shadow-cyan-600/25 active:scale-95 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:pointer-events-none"
            >
              <VectorIcon name="home" className="w-5 h-5" />
              <span>Back to Dashboard 🏠</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
