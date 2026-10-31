/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { playCelebrationFanfare, playTapSound } from '../../../utils/SoundEffects';
import { GoldenTrophySvg, LevelProgressRingSvg, VectorIcon } from '../../../data/game_mock/SampleIllustration';

interface CourseCompletionOverlayProps {
  childName: string;
  totalLevels: number;
  totalStars: number;
  onBackToDashboard: () => void;
}

export const CourseCompletionOverlay: React.FC<CourseCompletionOverlayProps> = ({
  childName,
  totalLevels,
  totalStars,
  onBackToDashboard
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
    }, 800);
  };

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-lg select-none rounded-3xl rounded-[40px] rounded-modal-card overflow-y-auto cursor-pointer ${
        isClosing ? 'anim-course-backdrop-out pointer-events-none' : 'anim-course-backdrop-in'
      }`}
      style={{ borderRadius: '40px' }}
      role="dialog"
      aria-modal="true"
      aria-label="Course Completion Modal"
    >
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

      {/* Main Celebration Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full max-w-4xl bg-white/95 backdrop-blur-xl rounded-3xl rounded-[40px] rounded-modal-card border-2 border-sky-100 shadow-2xl p-6 sm:p-10 flex flex-col items-center text-center my-4 cursor-default ${
          isClosing ? 'anim-course-panel-out' : 'anim-course-panel-in'
        }`}
        style={{ borderRadius: '40px' }}
      >
        {/* Milestone Badge */}
        <div className="flex items-center gap-2.5 px-4 py-1.5 bg-[#e6f6ff] rounded-full border border-sky-100 text-[#006875] mb-4">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <span className="font-extrabold text-xs uppercase tracking-wider">
            Speech Quest · Milestone Reached
          </span>
        </div>

        {/* Laurel Crown & Golden Trophy Cup with Mascot */}
        <div className="relative flex items-center justify-center mb-2">
          {/* Floating Left Star */}
          <div className="absolute -left-16 sm:-left-24 top-6 anim-star" style={{ animationDelay: '0.2s' }}>
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center shadow-lg shadow-amber-200 text-white transform -rotate-12">
              <VectorIcon name="star" className="w-8 h-8 sm:w-9 sm:h-9" />
            </div>
          </div>

          {/* Floating Right Star */}
          <div className="absolute -right-16 sm:-right-24 top-6 anim-star" style={{ animationDelay: '0.7s' }}>
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center shadow-lg shadow-amber-200 text-white transform rotate-12">
              <VectorIcon name="star" className="w-8 h-8 sm:w-9 sm:h-9" />
            </div>
          </div>

          {/* Golden Trophy Vector Art */}
          <div className="relative z-10 w-44 h-44 sm:w-56 sm:h-56 anim-trophy">
            <GoldenTrophySvg />
          </div>
        </div>

        {/* Champion Badge */}
        <div className="-mt-3 mb-4 z-20">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-white shadow-md text-xs sm:text-sm font-extrabold tracking-wide">
            <VectorIcon name="workspace_premium" className="w-4 h-4" />
            Full Quest Champion
          </span>
        </div>

        {/* Congratulatory Headline */}
        <h1 className="font-extrabold text-3xl sm:text-5xl text-[#091e26] tracking-tight leading-tight">
          Course Completed! <span>🎉</span>
        </h1>
        <p className="text-lg sm:text-2xl font-bold text-[#006875] mt-1">
          You did an amazing job,{' '}
          <span className="text-amber-600 underline decoration-amber-300 decoration-wavy decoration-2">
            {childName}!
          </span>
        </p>

        {/* 3 Prominent Stat Cards */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mt-6 pt-2">
          {/* Stat 1: Level Progress */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-emerald-100 flex flex-col items-center justify-between shadow-lg shadow-emerald-50">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#006875]">
              LEVEL PROGRESS
            </span>
            <div className="relative w-20 h-20 my-3 flex items-center justify-center">
              <LevelProgressRingSvg />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <VectorIcon name="check" className="w-5 h-5" />
                </div>
              </div>
            </div>
            <p className="font-extrabold text-base sm:text-lg text-[#091e26]">
              {totalLevels} / {totalLevels} Levels Completed
            </p>
          </div>

          {/* Stat 2: Star Vault */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-amber-100 flex flex-col items-center justify-between shadow-lg shadow-amber-50">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
              STAR VAULT
            </span>
            <div className="flex items-center justify-center gap-2 my-4">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-white flex items-center justify-center shadow-md transform -rotate-12">
                <VectorIcon name="star" className="w-5 h-5" />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-white flex items-center justify-center shadow-lg transform -translate-y-1">
                <VectorIcon name="star" className="w-6 h-6" />
              </div>
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-white flex items-center justify-center shadow-md transform rotate-12">
                <VectorIcon name="star" className="w-5 h-5" />
              </div>
            </div>
            <p className="font-extrabold text-base sm:text-xl text-[#091e26] tracking-tight">
              {totalStars} Stars Earned
            </p>
          </div>

          {/* Stat 3: Special Honor */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-sky-100 flex flex-col items-center justify-between shadow-lg shadow-sky-50">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#006875]">
              SPECIAL HONOR
            </span>
            <div className="w-18 h-18 rounded-2xl bg-gradient-to-tr from-[#006875] via-[#0eb4c9] to-cyan-300 flex items-center justify-center text-white shadow-lg my-3">
              <VectorIcon name="military_tech" className="w-9 h-9" />
            </div>
            <p className="font-extrabold text-base sm:text-lg text-[#091e26]">
              Speech Superstar 🎖️
            </p>
          </div>
        </div>

        {/* Primary Center Button */}
        <div className="w-full flex justify-center mt-8">
          <button
            type="button"
            disabled={isClosing}
            onClick={handleClose}
            className="min-w-[270px] min-h-[64px] px-10 py-4 bg-gradient-to-r from-[#006875] to-[#0eb4c9] hover:from-[#004f59] hover:to-[#0aa1b4] text-white font-extrabold text-lg sm:text-xl rounded-full shadow-xl shadow-cyan-600/25 active:scale-95 transition-all flex items-center justify-center gap-3 cursor-pointer disabled:pointer-events-none"
          >
            <VectorIcon name="home" className="w-6 h-6" />
            <span>Back to Dashboard 🏠</span>
          </button>
        </div>
      </div>
    </div>
  );
};
