/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactPlayer from 'react-player';
import { GameContent, MascotData } from '../../types/GameModels';
import type { GameState } from '../../utils/GameStateMachine';
import { SquirrelMascotSvg } from '../../data/game_mock/SampleIllustration';
import { playMascotCheer, playTapSound } from '../../utils/SoundEffects';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://127.0.0.1:8000';

/**
 * Resolves a media URL (video/image) to an absolute URL.
 * Handles absolute URLs (http://, https://, blob:, data:) and relative backend endpoints.
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  const cleanBase = API_BASE_URL.replace(/\/+$/, '');
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (cleanBase.endsWith('/api/v1') && cleanPath.startsWith('/api/v1')) {
    return `${cleanBase}${cleanPath.replace(/^\/api\/v1/, '')}`;
  }
  return `${cleanBase}${cleanPath}`;
}

/**
 * Formats seconds into mm:ss format.
 */
function formatTime(seconds: number): string {
  const totalSecs = Math.max(0, Math.floor(seconds));
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

interface ItemSplashCardProps {
  levelData: GameContent;
  mascotData: MascotData;
  viewState: GameState;
  onVideoComplete?: () => void;
  onSkipVideo?: () => void;
  hintProgress?: number; // 0 to 1
  hintTimeElapsed?: number; // seconds
}

export const ItemSplashCard: React.FC<ItemSplashCardProps> = ({
  levelData,
  mascotData,
  viewState,
  onVideoComplete,
  onSkipVideo,
  hintProgress = 0,
  hintTimeElapsed = 0
}) => {
  const isHinting = viewState === 'Hinting' || (viewState as string) === 'flashcard_hinting';

  // Access video_url from levelData: GameContent and resolve to proper .mp4 URL
  const rawVideoUrl = levelData.video_url?.trim() || null;
  const resolvedVideoUrl = rawVideoUrl ? resolveMediaUrl(rawVideoUrl) : '';
  const resolvedImgUrl = resolveMediaUrl(levelData.img_url);
  const hasVideo = Boolean(resolvedVideoUrl);
  const showVideoPlayer = isHinting && hasVideo;

  const [phraseIdx, setPhraseIdx] = useState(0);
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [mascotBounce, setMascotBounce] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoCurrentTime, setVideoCurrentTime] = useState<number>(0);

  const hasTriggeredCompleteRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const currentPhrase = mascotData.speak_lines[phraseIdx % mascotData.speak_lines.length] || 'You can do it! ✨';

  // Helper to pause playback when leaving video player mode or unmounting
  const stopVideo = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    try {
      video.pause();
    } catch (err) {
      console.warn('[ItemSplashCard] Video pause warning:', err);
    }
  }, []);

  // Safe ref assignment
  const handleVideoRef = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
  }, []);

  // Handle autoplay fallback: if browser autoplay policy blocks unmuted audio, fallback to muted
  useEffect(() => {
    if (!showVideoPlayer || !resolvedVideoUrl || hasEnded) return;

    console.log(`Resource from Response (game_content.id : ${levelData.id}): \n Image : ${levelData.img_url} \nVideo : ${levelData.video_url} `);

    const timer = setTimeout(() => {
      const video = videoRef.current;
      if (video && video.paused && !video.ended && !hasEnded) {
        console.warn('[ItemSplashCard] Video autoplay with audio paused, attempting muted playback fallback');
        setIsMuted(true);
        video.muted = true;
        video.play().catch((err) => {
          console.warn('[ItemSplashCard] Muted playback attempt warning:', err);
        });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [showVideoPlayer, resolvedVideoUrl, hasEnded, levelData.id, levelData.img_url, levelData.video_url]);

  // Pause playback when leaving video player mode (e.g. Hinting -> Idle)
  useEffect(() => {
    if (!showVideoPlayer && videoRef.current) {
      stopVideo(videoRef.current);
    }
  }, [showVideoPlayer, stopVideo]);

  // Overall unmount cleanup for ItemSplashCard
  useEffect(() => {
    return () => {
      stopVideo(videoRef.current);
    };
  }, [stopVideo]);

  // Reset completion trigger flag, mute state, ended state, and video metrics when switching levels, entering Hinting, or changing video URLs
  useEffect(() => {
    hasTriggeredCompleteRef.current = false;
    setHasEnded(false);
    setIsMuted(false);
    setVideoDuration(0);
    setVideoCurrentTime(0);
  }, [levelData.id, resolvedVideoUrl, isHinting]);

  // When in Hinting state and video_url is null or empty, invoke onVideoComplete() once
  useEffect(() => {
    if (isHinting && !hasVideo) {
      if (!hasTriggeredCompleteRef.current) {
        hasTriggeredCompleteRef.current = true;
        onVideoComplete?.();
      }
    }
  }, [isHinting, hasVideo, onVideoComplete]);

  const handleVideoEnded = useCallback(() => {
    // Explicitly mark video ended and pause so ReactPlayer does not re-trigger playback on subsequent re-renders
    setHasEnded(true);
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (!hasTriggeredCompleteRef.current) {
      hasTriggeredCompleteRef.current = true;
      onVideoComplete?.();
    }
  }, [onVideoComplete]);

  const handleVideoError = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
      console.warn('[ItemSplashCard] Video failed to load or play .mp4 file:', resolvedVideoUrl, e);
      setHasEnded(true);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      // Gracefully advance state so user is never stuck in Hinting on network or file error
      if (!hasTriggeredCompleteRef.current) {
        hasTriggeredCompleteRef.current = true;
        onVideoComplete?.();
      }
    },
    [resolvedVideoUrl, onVideoComplete]
  );

  const handleLoadedMetadata = useCallback((e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    const target = e.currentTarget;
    if (target.duration && !isNaN(target.duration) && isFinite(target.duration)) {
      setVideoDuration(target.duration);
    }
  }, []);

  const handleTimeUpdate = useCallback((e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    const target = e.currentTarget;
    setVideoCurrentTime(target.currentTime);
  }, []);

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

  // Calculate timeline display: based on actual video duration and playback time
  const activeDuration = videoDuration;
  const activeElapsed = videoCurrentTime > 0 ? videoCurrentTime : hintTimeElapsed;
  const activeProgress =
    activeDuration > 0 ? Math.min(1, Math.max(0, activeElapsed / activeDuration)) : hintProgress;

  const formattedElapsed = formatTime(activeElapsed);
  const formattedDuration = formatTime(activeDuration);


  return (
    <div
      className={`relative w-full rounded-2xl sm:rounded-3xl md:rounded-[36px] bg-white shadow-[0_12px_36px_rgba(0,104,117,0.08)] border border-white flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ease-in-out ${showVideoPlayer
          ? 'flex-1 min-h-0 h-full'
          : 'flex-1 min-h-0 max-h-[340px]'
        }`}
      style={{ willChange: 'flex-grow, height, min-height, max-height' }}
    >
      {/* 1. HINTING STATE: Full-Bleed Clinician Demonstration Video Player (shown only when video_url is defined) */}
      {showVideoPlayer ? (
        <div className="relative w-full h-full flex flex-col justify-between overflow-hidden bg-[#c8dde9] select-none transition-all duration-500 ease-in-out">
          {/* Video Header Scrim with Therapy Badge and Skip Option */}
          <div className="absolute top-0 inset-x-0 z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2 sm:py-3 bg-gradient-to-b from-[#091e26]/80 via-[#091e26]/40 to-transparent text-white">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <span className="flex h-2.5 w-2.5 sm:h-3 sm:w-3 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6ffbbe] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 sm:h-3 sm:w-3 bg-[#13ba82]" />
              </span>
              <span className="font-extrabold text-[11px] sm:text-sm tracking-wide uppercase drop-shadow truncate">
                Clinician Demonstration • Front Articulation Focus
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 bg-[#091e26]/60 backdrop-blur-md px-2.5 sm:px-3.5 py-1 rounded-full text-xs font-bold text-white shadow-sm border border-white/20">
                <span>{levelData.sentence}</span>
              </div>
              {isMuted && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMuted(false);
                    if (videoRef.current) {
                      videoRef.current.muted = false;
                      videoRef.current.play().catch(() => { });
                    }
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/20 hover:bg-white/30 text-white backdrop-blur-md transition-all active:scale-95 cursor-pointer flex items-center gap-1"
                  title="Click to unmute"
                >
                  🔇 Unmute
                </button>
              )}
              {onSkipVideo && (
                <button
                  type="button"
                  onClick={onSkipVideo}
                  className="px-2.5 sm:px-3 py-1 rounded-full text-xs font-bold bg-[#fea619] hover:bg-[#e09214] text-white shadow-sm border border-white/20 transition-all active:scale-95 cursor-pointer"
                  title="Skip video demonstration"
                >
                  Skip ⏭️
                </button>
              )}
            </div>
          </div>

          {/* Video Viewport: Articulation Demonstration .mp4 Video Player via ReactPlayer */}
          <div className="relative w-full h-full flex items-center justify-center bg-[#091e26] overflow-hidden">
            {resolvedVideoUrl && (
              <ReactPlayer
                ref={handleVideoRef}
                key={resolvedVideoUrl}
                src={resolvedVideoUrl}
                playing={showVideoPlayer && !hasEnded}
                autoPlay={!hasEnded}
                loop={false}
                muted={isMuted}
                playsInline={true}
                width="100%"
                height="100%"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleVideoEnded}
                onError={handleVideoError}
              >
                <source src={resolvedVideoUrl} type="video/mp4" />
              </ReactPlayer>
            )}
          </div>

          {/* Video Scrubber & Timeline Bar */}
          <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-[#091e26]/85 via-[#091e26]/50 to-transparent px-4 sm:px-6 pt-4 pb-2.5 sm:pb-3.5 text-white flex flex-col gap-1">
            <div className="w-full flex items-center gap-3">
              <span className="font-bold text-xs tabular-nums text-sky-100">{formattedElapsed}</span>
              {/* Progress Capsule */}
              <div className="relative flex-1 h-2.5 sm:h-3 bg-white/30 rounded-full overflow-hidden backdrop-blur-sm">
                <div
                  className="h-full bg-[#fea619] rounded-full transition-all duration-300 shadow-[0_0_12px_rgba(254,166,25,0.9)]"
                  style={{ width: `${Math.min(100, Math.max(0, activeProgress * 100))}%` }}
                >
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-white rounded-full shadow-md" />
                </div>
              </div>
              <span className="font-bold text-xs tabular-nums text-sky-100">{formattedDuration}</span>
            </div>
          </div>
        </div>
      ) : (
        /* 2. REGULAR / UNLOCKED / RECORDING STATE: Clean 2D Vector Splash + Mascot */
        <div className="relative w-full h-full min-h-0 flex flex-col items-center justify-center p-2 sm:p-4 select-none transition-all duration-500 ease-in-out">
          {/* Central Item Illustration */}
          <div
            className="anim-float cursor-pointer transition-transform duration-300 hover:scale-105 active:scale-95 flex items-center justify-center w-full h-full min-h-0 max-h-[220px]"
            title={`Target: ${levelData.sentence}`}
          >
            {resolvedImgUrl && (
              <img
                src={resolvedImgUrl}
                alt={levelData.sentence}
                className="max-h-full max-w-full w-auto h-full max-h-[190px] sm:max-h-[220px] object-contain select-none"
                draggable={false}
              />
            )}
          </div>

          {/* Floating Squirrel Mascot cheering in bottom-right */}
          <div
            className={`absolute bottom-2 right-3 sm:bottom-3.5 sm:right-6 flex items-end gap-2 sm:gap-3 transition-opacity duration-300 ${isHinting ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
          >
            {/* Speech Bubble */}
            {bubbleVisible && (
              <div
                className="relative bg-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl sm:rounded-3xl rounded-br-none shadow-[0_8px_24px_-4px_rgba(0,0,0,0.12)] border border-[#ffddb8] flex items-center gap-1.5 sm:gap-2 animate-bounce select-none"
                style={{ animationDuration: '2.5s' }}
              >
                <span className="text-sm sm:text-lg">✨</span>
                <span className="font-extrabold text-xs sm:text-sm md:text-base text-[#855300] tracking-tight">
                  {currentPhrase}
                </span>
                <div className="absolute -bottom-1.5 right-3 w-3 h-3 bg-white rotate-45 border-r border-b border-[#ffddb8]" />
              </div>
            )}

            {/* Mascot Round Button */}
            <button
              type="button"
              aria-label="Squirrel mascot cheerleader"
              onClick={handleMascotClick}
              className={`relative group w-12 h-12 sm:w-15 sm:h-15 md:w-18 md:h-18 rounded-full bg-[#fea619] p-1 shadow-[0_10px_25px_rgba(254,166,25,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer shrink-0 ${mascotBounce ? 'scale-125 rotate-12' : ''
                }`}
            >
              <div className="w-full h-full rounded-full bg-[#ffddb8] flex items-center justify-center overflow-hidden border-2 border-white">
                <SquirrelMascotSvg className="w-9 h-9 sm:w-11 sm:h-11 md:w-13 md:h-13" />
              </div>
              <span className="absolute -top-1 -right-1 w-5 h-5 sm:w-5.5 sm:h-5.5 bg-[#10b981] rounded-full flex items-center justify-center text-[10px] sm:text-xs text-white font-black shadow-sm group-hover:rotate-12 transition-transform">
                ♪
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
