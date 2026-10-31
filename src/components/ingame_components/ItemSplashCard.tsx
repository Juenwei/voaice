/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GameContent, MascotData } from '../../types/GameModels';
import type { GameState } from '../../data/state/GameStateMachine';
import { SquirrelMascotSvg } from '../../data/game_mock/SampleIllustration';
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
  const hasVideo = Boolean(levelData.video_url);
  const showVideoPlayer = isHinting && hasVideo;
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [mascotBounce, setMascotBounce] = useState(false);
  const hasTriggeredCompleteRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const currentPhrase = mascotData.speak_lines[phraseIdx % mascotData.speak_lines.length] || 'You can do it! ✨';

  // Handle video autoplay / pause synchronization with showVideoPlayer
  useEffect(() => {
    if (showVideoPlayer && videoRef.current) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch((err: unknown) => {
          console.warn('[ItemSplashCard] Video autoplay prevented:', err);
        });
      }
    } else if (!showVideoPlayer && videoRef.current) {
      videoRef.current.pause();
    }
  }, [showVideoPlayer, levelData.video_url]);

  // When in Hinting state and video_url is null or empty, invoke onVideoComplete() once
  useEffect(() => {
    if (isHinting) {
      if (!levelData.video_url && !hasTriggeredCompleteRef.current) {
        hasTriggeredCompleteRef.current = true;
        onVideoComplete?.();
      }
    } else {
      // Reset trigger flag when leaving Hinting state so subsequent hints can fire once
      hasTriggeredCompleteRef.current = false;
    }
  }, [levelData.id, levelData.video_url, isHinting, onVideoComplete]);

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
      {/* 1. HINTING STATE: Full-Bleed Clinician Demonstration Video Player (shown only when video_url is defined) */}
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
              <span>{levelData.sentence}</span>
            </div>
          </div>

          {/* Video Viewport: Articulation Demonstration Video Player */}
          <div className="relative w-full h-full flex items-center justify-center bg-[#091e26] overflow-hidden">
            {levelData.video_url && (
              <video
                ref={videoRef}
                src={levelData.video_url}
                className="w-full h-full object-contain"
                playsInline
                autoPlay
                onEnded={() => {
                  if (!hasTriggeredCompleteRef.current) {
                    hasTriggeredCompleteRef.current = true;
                    onVideoComplete?.();
                  }
                }}
              />
            )}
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
          {/* Central Item Illustration */}
          <div className="anim-float cursor-pointer transition-transform duration-300 hover:scale-105 active:scale-95 flex items-center justify-center max-h-[240px]" title={`Target: ${levelData.sentence}`}>
            {levelData.img_url && (
              <img
                src={levelData.img_url}
                alt={levelData.sentence}
                className="w-40 h-40 sm:w-52 sm:h-52 max-h-[220px] object-contain select-none"
                draggable={false}
              />
            )}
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
