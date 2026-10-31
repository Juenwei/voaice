/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GameContent, MascotData } from '../../types/GameModels';
import type { GameState } from '../../data/state/GameStateMachine';
import { LevelIllustrationPicker, SquirrelMascotSvg ,VectorIcon} from '../../data/game_mock/SampleIllustration';
import { playMascotCheer, playTapSound } from '../../utils/SoundEffects';

interface ItemSplashCardProps {
  levelData: GameContent;
  mascotData: MascotData;
  viewState: GameState;
  onVideoComplete?: () => void;
  hintProgress?: number; // 0 to 1
  hintTimeElapsed?: number; // seconds
  hintDuration?: number; // seconds
}

export const ItemSplashCard: React.FC<ItemSplashCardProps> = ({
  levelData,
  mascotData,
  viewState,
  onVideoComplete,
  hintProgress = 0,
  hintTimeElapsed = 0,
  hintDuration = 6
}) => {
  const isHinting = viewState === 'Hinting' || (viewState as string) === 'flashcard_hinting';
  const hasVideo = Boolean(levelData.video_link);
  const showVideoPlayer = isHinting && hasVideo;
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [mascotBounce, setMascotBounce] = useState(false);
  const hasTriggeredCompleteRef = useRef(false);

  const currentPhrase = mascotData.speak_lines[phraseIdx % mascotData.speak_lines.length] || 'You can do it! ✨';

  // When in Hinting state and video_link is undefined or empty, invoke onVideoComplete() once
  useEffect(() => {
    if (isHinting) {
      if (!levelData.video_link && !hasTriggeredCompleteRef.current) {
        hasTriggeredCompleteRef.current = true;
        onVideoComplete?.();
      }
    } else {
      // Reset trigger flag when leaving Hinting state so subsequent hints can fire once
      hasTriggeredCompleteRef.current = false;
    }
  }, [levelData.id, levelData.video_link, isHinting, onVideoComplete]);

  const handleMascotClick = () => {
    playTapSound();
    playMascotCheer();
    setMascotBounce(true);
    setPhraseIdx((prev) => (prev + 1) % mascotData.speak_lines.length);
    setBubbleVisible(true);
    setTimeout(() => {
      setMascotBounce(false);
    }, 400);
  };

  // Re-enable bubble when switching levels or entering Idle
  useEffect(() => {
    setBubbleVisible(true);
  }, [levelData.id, viewState]);

  const formattedElapsed = `0:0${Math.floor(hintTimeElapsed)}`;
  const formattedDuration = `0:0${Math.ceil(hintDuration)}`;

  return (
    <div
      className={`relative w-full rounded-3xl sm:rounded-[36px] bg-white shadow-[0_12px_36px_rgba(0,104,117,0.08)] border border-white flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ease-in-out ${
        showVideoPlayer
          ? 'flex-[2.8] sm:flex-[3] min-h-[260px] h-full'
          : 'shrink-0 h-[280px] sm:h-[320px] md:h-[350px] min-h-[180px] max-h-[480px]'
      }`}
      style={{ willChange: 'flex-grow, height, min-height, max-height' }}
    >
      {/* 1. HINTING STATE: Full-Bleed Clinician Demonstration Video Player (shown only when video_link is defined) */}
      {showVideoPlayer ? (
        <div className="relative w-full h-full flex flex-col justify-between overflow-hidden bg-[#c8dde9] select-none transition-all duration-500 ease-in-out">
          {/* Video Header Scrim with Therapy Badge */}
          <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-[#091e26]/80 via-[#091e26]/40 to-transparent text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6ffbbe] opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#13ba82]" />
              </span>
              <span className="font-extrabold text-xs sm:text-sm tracking-wide uppercase drop-shadow">
                Clinician Demonstration • Front Articulation Focus
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-[#091e26]/60 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-bold text-white shadow-sm border border-white/20">
              <span>{levelData.answer}</span>
            </div>
          </div>

          {/* Video Viewport: Clean Pediatric Articulation Demo Simulation */}
          <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-tr from-[#dcf1fd] via-[#e6f6ff] to-[#f4faff] overflow-hidden">
            {/* Ambient clinician face / mouth visual simulation */}
            <div className="relative flex flex-col items-center justify-center">
              {/* Articulation target halo */}
              <div className="relative w-48 h-48 sm:w-60 sm:h-60 rounded-full border-4 border-dashed border-[#0eb4c9]/70 animate-[spin_12s_linear_infinite] flex items-center justify-center">
                <div className="w-36 h-36 rounded-full bg-[#9defff]/30 blur-md animate-pulse" />
              </div>

              {/* Vector demonstration character */}
              <div className="absolute flex flex-col items-center">
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-b from-[#ffe4d6] to-[#fed7aa] border-4 border-white shadow-lg flex flex-col items-center justify-center overflow-hidden">
                  {/* Eyes smiling */}
                  <div className="flex items-center gap-6 mb-2">
                    <span className="w-3 h-2 rounded-t-full border-t-2 border-[#684000]" />
                    <span className="w-3 h-2 rounded-t-full border-t-2 border-[#684000]" />
                  </div>
                  {/* Mouth articulating syllable with sound rings */}
                  <div className="relative w-12 h-8 rounded-full bg-[#dc2626] border-2 border-[#991b1b] flex items-center justify-center shadow-inner animate-pulse">
                    <div className="w-6 h-3 rounded-full bg-[#fca5a5]" />
                  </div>
                </div>
                {/* Lip position badge */}
                <div className="mt-3 px-3 py-1 bg-white/90 rounded-full text-xs font-bold text-[#006875] shadow-sm border border-[#0eb4c9]/40">
                  Target Phoneme: {levelData.syllables[0]?.phoneme || '/æ/'}
                </div>
              </div>
            </div>

            {/* Mode indicator pill */}
            <div className="absolute bottom-16 right-6 z-20 flex items-center gap-2 bg-[#091e26]/75 backdrop-blur-md text-white px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-md">
              <VectorIcon name="sync" className="w-4 h-4 text-[#fea619] animate-spin" />
            </div>
          </div>

          {/* Video Scrubber & Timeline Bar */}
          <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-[#091e26]/85 via-[#091e26]/50 to-transparent px-6 pt-6 pb-4 text-white flex flex-col gap-1.5">
            <div className="w-full flex items-center gap-3">
              <span className="font-bold text-xs tabular-nums text-sky-100">{formattedElapsed}</span>
              {/* Progress Capsule */}
              <div className="relative flex-1 h-3 bg-white/30 rounded-full overflow-hidden backdrop-blur-sm">
                <div
                  className="h-full bg-[#fea619] rounded-full transition-all duration-300 shadow-[0_0_12px_rgba(254,166,25,0.9)]"
                  style={{ width: `${Math.min(100, Math.max(0, hintProgress * 100))}%` }}
                >
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-md" />
                </div>
              </div>
              <span className="font-bold text-xs tabular-nums text-sky-100">{formattedDuration}</span>
            </div>
          </div>
        </div>
      ) : (
        /* 2. REGULAR / UNLOCKED / RECORDING STATE: Clean 2D Vector Splash + Mascot */
        <div className="relative w-full h-full flex flex-col items-center justify-center p-3 sm:p-5 select-none transition-all duration-500 ease-in-out">
          {/* Central Item Vector Illustration */}
          <div className="anim-float cursor-pointer transition-transform duration-300 hover:scale-105 active:scale-95 flex items-center justify-center max-h-[240px]" title={`Target: ${levelData.answer}`}>
            <LevelIllustrationPicker imageName={levelData.image_link} className="w-40 h-40 sm:w-52 sm:h-52 max-h-[220px]" />
          </div>

          {/* Floating Squirrel Mascot cheering in bottom-right */}
          <div
            className={`absolute bottom-6 right-8 flex items-end gap-3.5 transition-opacity duration-300 ${
              isHinting ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            {/* Speech Bubble */}
            {bubbleVisible && (
              <div
                className="relative bg-white px-5 py-2.5 sm:py-3 rounded-3xl rounded-br-none shadow-[0_8px_24px_-4px_rgba(0,0,0,0.12)] border border-[#ffddb8] flex items-center gap-2 animate-bounce select-none"
                style={{ animationDuration: '2.5s' }}
              >
                <span className="text-xl">✨</span>
                <span className="font-extrabold text-base sm:text-lg text-[#855300] tracking-tight">
                  {currentPhrase}
                </span>
                <div className="absolute -bottom-2 right-4 w-4 h-4 bg-white rotate-45 border-r border-b border-[#ffddb8]" />
              </div>
            )}

            {/* Mascot Round Button */}
            <button
              type="button"
              aria-label="Squirrel mascot cheerleader"
              onClick={handleMascotClick}
              className={`relative group w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-[#fea619] p-1 shadow-[0_10px_25px_rgba(254,166,25,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer ${
                mascotBounce ? 'scale-125 rotate-12' : ''
              }`}
            >
              <div className="w-full h-full rounded-full bg-[#ffddb8] flex items-center justify-center overflow-hidden border-2 border-white">
                <SquirrelMascotSvg className="w-14 h-14" />
              </div>
              <span className="absolute -top-1 -right-1 w-6 h-6 bg-[#10b981] rounded-full flex items-center justify-center text-xs text-white font-black shadow-sm group-hover:rotate-12 transition-transform">
                ♪
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
