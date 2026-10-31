import React, { useState, useEffect, useRef } from 'react';
import type { GameState } from '../../data/state/GameStateMachine';
import { playTapSound } from '../../utils/SoundEffects';
import { VectorIcon  } from '../../data/game_mock/SampleIllustration';

interface BottomActionBarProps {
  viewState: GameState;
  attemptsCount: number;
  maxTimeAnswer: number;
  timeRemaining: number;
  micAudioLevel: number; // 0 to 1 for live waveform height
  onHintClick: () => void;
  onMicClick: () => void;
  onNextClick: () => void;
  isEvaluating?: boolean;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  viewState,
  attemptsCount,
  maxTimeAnswer,
  timeRemaining,
  micAudioLevel,
  onHintClick,
  onMicClick,
  onNextClick,
  isEvaluating = false
}) => {
  const isRecording = viewState === 'Recording' || (viewState as string) === 'flashcard_recording';
  const isHinting = viewState === 'Hinting' || (viewState as string) === 'flashcard_hinting';
  const isIdle = viewState === 'Idle';
  const isHidden = isHinting || viewState === 'Preparing';

  // State to control 1-second swapping animation on speak button press
  const [isSwapping, setIsSwapping] = useState<boolean>(false);
  const swapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) {
        clearTimeout(swapTimerRef.current);
      }
    };
  }, []);

  // Reset swapping state if viewState changes to Recording
  useEffect(() => {
    if (viewState === 'Recording' || (viewState as string) === 'flashcard_recording') {
      setIsSwapping(false);
    }
  }, [viewState]);

  const handleSpeakClick = () => {
    if (isSwapping || isHinting || !isIdle) return;
    playTapSound();
    setIsSwapping(true);
    // 2D Swap animation duration (transition, scale, fade together: 650ms)
    swapTimerRef.current = setTimeout(() => {
      setIsSwapping(false);
      onMicClick();
    }, 650);
  };

  // Action Buttons Gating
  const isHintActive = attemptsCount > 0 && isIdle && !isSwapping;
  const isNextActive = attemptsCount >= 3 && isIdle && !isSwapping;

  // Format recording time: e.g. "0:02 spoken" / "0:04 left"
  const spokenSeconds = Math.max(0, maxTimeAnswer - timeRemaining);
  const sec = Math.floor(spokenSeconds);
  const formattedSpoken = `0:${sec < 10 ? '0' : ''}${sec}`;
  const progressRatio = Math.min(1, Math.max(0, spokenSeconds / maxTimeAnswer));

  return (
    <footer
      className={`relative z-20 w-full shrink-0 mx-auto flex flex-col items-center transition-all duration-500 ease-in-out ${
        isHidden
          ? 'h-0 min-h-0 max-h-0 pt-0 pb-0 my-0 border-0 opacity-0 pointer-events-none overflow-hidden'
          : 'h-auto min-h-[88px] sm:min-h-[104px] max-h-40 pt-1 pb-1 sm:pb-2 opacity-100 pointer-events-auto'
      }`}
      style={{
        transitionProperty: 'height, min-height, max-height, padding, margin, opacity',
        transitionDuration: '500ms',
        transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      {/* 1. RECORDING STATE UI: Centered Red Pulsing Mic + Waveforms + Progress Track */}
      {isRecording ? (
        <div className="w-[92%] flex flex-col items-center justify-center max-w-[966px] px-4 py-2 select-none anim-speak-swap-in">
          {/* Central Recording Module with Waveform Equalizers */}
          <div className="flex items-center justify-center gap-6 sm:gap-10 w-full mb-3">
            {/* Left Sound Waveform Equalizer */}
            <div className="flex items-center gap-2 sm:gap-2.5 h-20 sm:h-24">
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#38bdf8] transition-all duration-100"
                style={{ height: `${Math.max(12, 10 + micAudioLevel * 45)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#0284c7] transition-all duration-100"
                style={{ height: `${Math.max(16, 16 + micAudioLevel * 60)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#0284c7] transition-all duration-100"
                style={{ height: `${Math.max(20, 24 + micAudioLevel * 75)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#38bdf8] transition-all duration-100"
                style={{ height: `${Math.max(14, 14 + micAudioLevel * 55)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#7dd3fc] transition-all duration-100"
                style={{ height: `${Math.max(10, 8 + micAudioLevel * 35)}px` }}
              />
            </div>

            {/* Center: Prominent Red Circular Recording Button */}
            <div className="relative flex items-center justify-center">
              <div className="absolute -inset-4 rounded-full bg-[#dc2626]/20 animate-ping" style={{ animationDuration: '2.2s' }} />
              <div className="absolute -inset-2.5 rounded-full bg-[#fee2e2]/80 shadow-md" />
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  onMicClick(); // allow tap to finish early
                }}
                className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#b91c1c] hover:bg-[#991b1b] text-white flex flex-col items-center justify-center shadow-[0_12px_28px_rgba(185,28,28,0.45)] border-4 border-white select-none cursor-pointer active:scale-95 transition-transform"
                title="Tap to finish speaking"
              >
                <VectorIcon name="mic" className="w-8 h-8 sm:w-9 sm:h-9 text-white mt-1" />
                <span className="font-extrabold text-[10px] sm:text-[11px] tracking-wider text-white uppercase mt-0.5">
                  RECORDING
                </span>
              </button>
            </div>

            {/* Right Sound Waveform Equalizer */}
            <div className="flex items-center gap-2 sm:gap-2.5 h-20 sm:h-24">
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#7dd3fc] transition-all duration-100"
                style={{ height: `${Math.max(10, 8 + micAudioLevel * 35)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#38bdf8] transition-all duration-100"
                style={{ height: `${Math.max(14, 14 + micAudioLevel * 55)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#0284c7] transition-all duration-100"
                style={{ height: `${Math.max(20, 24 + micAudioLevel * 75)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#0284c7] transition-all duration-100"
                style={{ height: `${Math.max(16, 16 + micAudioLevel * 60)}px` }}
              />
              <span
                className="w-2 sm:w-2.5 rounded-full bg-[#38bdf8] transition-all duration-100"
                style={{ height: `${Math.max(12, 10 + micAudioLevel * 45)}px` }}
              />
            </div>
          </div>

          {/* Live Recording Progress Track */}
          <div className="w-full max-w-[680px] flex flex-col gap-2 mt-1">
            <div className="w-full h-3 sm:h-3.5 rounded-full bg-[#dcf1fd] overflow-hidden flex shadow-inner border border-white">
              <div
                className="h-full rounded-full bg-[#b91c1c] shadow-sm transition-all duration-200"
                style={{ width: `${progressRatio * 100}%` }}
              />
            </div>
            <div className="w-full flex items-center justify-between px-1 text-sm sm:text-base font-bold">
              <span className="text-[#091e26]/80 text-sm sm:text-base">{formattedSpoken} spoken</span>
              <div className="flex items-center gap-2 text-[#991b1b] text-sm sm:text-base">
                <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626] animate-pulse" />
                <span>{timeRemaining.toFixed(1)}s left</span>
              </div>
            </div>
          </div>
        </div>
      ) : isEvaluating ? (
        /* Evaluation Processing State */
        <div className="flex items-center justify-center gap-3 py-6 px-8 rounded-full bg-white/90 shadow-lg border border-sky-100 animate-pulse">
          <span className="w-3 h-3 rounded-full bg-[#0eb4c9] animate-ping" />
          <span className="font-extrabold text-xl text-[#006875]">Listening carefully to your sound... ✨</span>
        </div>
      ) : (
        /* 2. REGULAR 3-ZONE ACTION BAR: Hint (Speaker), Mic (Center large button), Next (Arrow) */
        <div
          className={`w-[92%] flex items-center justify-center gap-4 sm:gap-8 max-w-[1080px] px-4 py-2 transition-all duration-500 ease-in-out transform ${
            isHinting
              ? 'translate-y-20 opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100 pointer-events-auto'
          }`}
          style={{ willChange: 'transform, opacity' }}
        >
          {/* Column 1: Hint / Listen Button */}
          <button
            type="button"
            aria-label="Listen audio prompt hint"
            onClick={() => {
              if (isHintActive) {
                playTapSound();
                onHintClick();
              }
            }}
            disabled={!isHintActive}
            className={`flex items-center justify-center gap-3 px-8 sm:px-10 h-18 sm:h-20 rounded-full font-extrabold text-lg sm:text-xl select-none transition-all duration-200 ${
              isHintActive
                ? 'cursor-pointer shadow-[0_10px_26px_rgba(99,102,241,0.28)] hover:scale-105 active:scale-95 border-3 border-white/80 bg-gradient-to-r from-[#6366f1] to-[#818cf8] text-white'
                : 'opacity-40 pointer-events-none bg-[#c8dde9]/35 border border-[#bcc9cc]/40 text-[#8ca3af] cursor-not-allowed'
            }`}
            style={{ minWidth: '228px' }}
          >
            <VectorIcon name="volume_up" className="w-6 h-6 sm:w-7 sm:h-7" />
            <span>Listen</span>
          </button>

          {/* Column 2: Center Large Circular Mic Trigger Button */}
          <div className="relative flex items-center justify-center">
            {/* Concentric ambient invitation pulse rings */}
            {!isSwapping && (
              <>
                <div className="absolute -inset-3 sm:-inset-4 rounded-full bg-[#0ea5e9]/25 pointer-events-none speak-ring-1" />
                <div className="absolute -inset-6 sm:-inset-8 rounded-full bg-[#0ea5e9]/15 pointer-events-none speak-ring-2" />
              </>
            )}

            <button
              key={isRecording ? 'rec' : 'idle'}
              type="button"
              aria-label="Start recording your voice"
              onClick={handleSpeakClick}
              disabled={isHinting || isSwapping}
              className={`relative z-10 flex items-center justify-center gap-4 rounded-full bg-[#0ea5e9] hover:bg-[#0284c7] text-white shadow-[0_14px_40px_rgba(14,165,233,0.55)] hover:shadow-[0_20px_48px_rgba(14,165,233,0.7)] hover:scale-105 active:scale-95 transition-all duration-300 border-4 border-white group ring-6 sm:ring-8 ring-[#9defff]/80 px-12 sm:px-20 select-none overflow-hidden cursor-pointer ${
                isSwapping ? 'anim-speak-swap-press pointer-events-none' : 'anim-speak-swap-in'
              }`}
              style={{ minWidth: '336px', height: '88px', willChange: 'transform, opacity' }}
            >
              <VectorIcon
                name="record_voice_over"
                className="w-10 h-10 sm:w-11 sm:h-11 group-hover:scale-110 transition-transform"
              />
              <span className="font-extrabold text-2xl sm:text-3xl tracking-wide leading-none">
                Speak
              </span>
            </button>
          </div>

          {/* Column 3: Next Step Button */}
          <button
            type="button"
            aria-label="Next sound mission"
            onClick={() => {
              if (isNextActive) {
                playTapSound();
                onNextClick();
              }
            }}
            disabled={!isNextActive}
            className={`flex items-center justify-center gap-2.5 px-8 sm:px-10 h-18 sm:h-20 rounded-full font-extrabold text-lg sm:text-xl select-none transition-all duration-200 ${
              isNextActive
                ? 'cursor-pointer shadow-[0_10px_26px_rgba(16,185,129,0.35)] hover:scale-105 active:scale-95 border-3 border-white/80 bg-gradient-to-r from-[#10b981] to-[#059669] text-white animate-pulse'
                : 'opacity-40 pointer-events-none bg-[#c8dde9]/35 border border-[#bcc9cc]/40 text-[#8ca3af] cursor-not-allowed'
            }`}
            style={{ minWidth: '228px' }}
          >
            <span>Next</span>
            <VectorIcon name="arrow_forward" className="w-6 h-6 sm:w-7 sm:h-7" />
          </button>
        </div>
      )}
    </footer>
  );
};
