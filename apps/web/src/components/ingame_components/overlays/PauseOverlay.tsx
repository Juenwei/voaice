import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { playTapSound } from '../../../utils/SoundEffects';
import { VectorIcon } from '../../../data/game_mock/SampleIllustration';

interface PauseOverlayProps {
  childName: string;
  onResume: () => void;
  onHome?: () => void | Promise<void>;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  childName,
  onResume,
  onHome
}) => {
  const navigate = useNavigate();
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear timeout on unmount if any
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleClose = useCallback(
    (action: 'resume' | 'home') => {
      if (isClosing) return;
      playTapSound();
      setIsClosing(true);

      // Animation completes within 0.8s (700ms duration)
      closeTimerRef.current = setTimeout(() => {
        if (action === 'resume') {
          onResume();
        } else {
          if (onHome) {
            void onHome();
          } else {
            navigate('/dashboard');
          }
        }
      }, 700);
    },
    [isClosing, onResume, onHome, navigate]
  );

  // Keyboard accessibility: Escape triggers resume/close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isClosing) {
        handleClose('resume');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isClosing, handleClose]);

  return (
    <div
      onClick={() => handleClose('resume')}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md bg-[#091e26]/45 select-none rounded-3xl rounded-[40px] rounded-modal-card overflow-hidden cursor-pointer ${
        isClosing ? 'anim-pause-backdrop-out pointer-events-none' : 'anim-pause-backdrop-in'
      }`}
      style={{ borderRadius: '40px' }}
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused Modal"
    >
      <style>{`
        @keyframes pauseBackdropIn {
          0% {
            opacity: 0;
            backdrop-filter: blur(0px);
          }
          100% {
            opacity: 1;
            backdrop-filter: blur(12px);
          }
        }

        @keyframes pauseBackdropOut {
          0% {
            opacity: 1;
            backdrop-filter: blur(12px);
          }
          100% {
            opacity: 0;
            backdrop-filter: blur(0px);
          }
        }

        @keyframes pausePanelIn {
          0% {
            opacity: 0;
            transform: scale(0.75) translateY(36px);
          }
          65% {
            opacity: 1;
            transform: scale(1.04) translateY(-6px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes pausePanelOut {
          0% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
          22% {
            opacity: 1;
            transform: scale(1.04) translateY(-6px);
          }
          100% {
            opacity: 0;
            transform: scale(0.75) translateY(32px);
          }
        }

        @keyframes pauseBadgeIn {
          0% {
            opacity: 0;
            transform: scale(0.4) rotate(-15deg);
          }
          70% {
            opacity: 1;
            transform: scale(1.12) rotate(4deg);
          }
          100% {
            opacity: 1;
            transform: scale(1) rotate(0deg);
          }
        }

        @keyframes pauseBadgeOut {
          0% {
            opacity: 1;
            transform: scale(1) rotate(0deg);
          }
          100% {
            opacity: 0;
            transform: scale(0.5) rotate(12deg);
          }
        }

        @keyframes pauseItemIn {
          0% {
            opacity: 0;
            transform: translateY(18px) scale(0.94);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes pauseItemOut {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateY(12px) scale(0.94);
          }
        }

        .anim-pause-backdrop-in {
          animation: pauseBackdropIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .anim-pause-backdrop-out {
          animation: pauseBackdropOut 0.68s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        .anim-pause-panel-in {
          animation: pausePanelIn 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          will-change: transform, opacity;
        }

        .anim-pause-panel-out {
          animation: pausePanelOut 0.65s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          will-change: transform, opacity;
        }

        .anim-pause-badge-in {
          animation: pauseBadgeIn 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 0.06s both;
        }

        .anim-pause-badge-out {
          animation: pauseBadgeOut 0.4s ease-in forwards;
        }

        .anim-pause-item-in-1 {
          animation: pauseItemIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both;
        }

        .anim-pause-item-in-2 {
          animation: pauseItemIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.16s both;
        }

        .anim-pause-item-in-3 {
          animation: pauseItemIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.22s both;
        }

        .anim-pause-item-out {
          animation: pauseItemOut 0.35s ease-in forwards;
        }

        @starting-style {
          .anim-pause-backdrop-in {
            opacity: 0;
          }
          .anim-pause-panel-in {
            opacity: 0;
            translate: 0 24px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .anim-pause-backdrop-in,
          .anim-pause-backdrop-out,
          .anim-pause-panel-in,
          .anim-pause-panel-out,
          .anim-pause-badge-in,
          .anim-pause-badge-out,
          .anim-pause-item-in-1,
          .anim-pause-item-in-2,
          .anim-pause-item-in-3,
          .anim-pause-item-out {
            animation-duration: 0.15s !important;
            animation-delay: 0s !important;
            translate: none !important;
            transform: none !important;
          }
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[500px] bg-white rounded-3xl rounded-[40px] rounded-modal-card shadow-[0_20px_60px_-15px_rgba(0,104,117,0.3)] border-4 border-white/90 p-8 sm:p-12 flex flex-col items-center text-center cursor-default ${
          isClosing ? 'anim-pause-panel-out' : 'anim-pause-panel-in'
        }`}
        style={{ borderRadius: '40px' }}
      >
        {/* Top Decorative Pause Pill Badge */}
        <div
          className={`w-16 h-16 rounded-full bg-[#e6f6ff] flex items-center justify-center mb-5 ring-4 ring-[#9defff]/40 shadow-inner ${
            isClosing ? 'anim-pause-badge-out' : 'anim-pause-badge-in'
          }`}
        >
          <div className="w-11 h-11 rounded-full bg-[#0eb4c9] text-white flex items-center justify-center shadow-sm">
            <VectorIcon name="pause" className="w-6 h-6" />
          </div>
        </div>

        {/* Heading & Friendly Subtitle */}
        <div className={`flex flex-col items-center ${isClosing ? 'anim-pause-item-out' : 'anim-pause-item-in-1'}`}>
          <h2 className="font-extrabold text-3xl sm:text-4xl text-[#091e26] tracking-tight leading-tight">
            Game Paused
          </h2>
          <p className="text-base sm:text-lg text-[#3c494b] mt-2 max-w-[320px] font-medium leading-snug">
            Take a gentle break or jump right back in!
          </p>
        </div>

        {/* Giant Oversized Circular Tactile Buttons (Pre-reader friendly 3-5 years) */}
        <div
          className={`mt-8 flex items-center justify-center gap-10 sm:gap-14 w-full ${
            isClosing ? 'anim-pause-item-out' : 'anim-pause-item-in-2'
          }`}
        >
          {/* Action 1: Large Green Play / Resume Button */}
          <div className="flex flex-col items-center group">
            <button
              type="button"
              disabled={isClosing}
              aria-label="Resume Sound Quest"
              onClick={() => handleClose('resume')}
              className="w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-[#13ba82] hover:bg-[#006c49] hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center text-white shadow-[0_12px_24px_rgba(19,186,130,0.4)] focus:outline-none focus:ring-4 focus:ring-[#6ffbbe] cursor-pointer disabled:pointer-events-none"
            >
              <VectorIcon name="play_arrow" className="w-11 h-11 sm:w-12 sm:h-12 translate-x-1" />
            </button>
            <span className="mt-3 font-extrabold text-lg sm:text-xl text-[#091e26] tracking-wide">
              Resume
            </span>
          </div>

          {/* Action 2: Large Sky Blue Home Button */}
          <div className="flex flex-col items-center group">
            <button
              type="button"
              disabled={isClosing}
              aria-label="Return to Home Menu"
              onClick={() => handleClose('home')}
              className="w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-[#0eb4c9] hover:bg-[#006875] hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center text-white shadow-[0_12px_24px_rgba(14,180,201,0.4)] focus:outline-none focus:ring-4 focus:ring-[#9defff] cursor-pointer disabled:pointer-events-none"
            >
              <VectorIcon name="home" className="w-10 h-10 sm:w-11 sm:h-11" />
            </button>
            <span className="mt-3 font-extrabold text-lg sm:text-xl text-[#091e26] tracking-wide">
              Home
            </span>
          </div>
        </div>

        {/* Child-Friendly Reassurance Note */}
        <div
          className={`mt-8 flex items-center gap-2 bg-[#f0f9ff] text-[#006875] px-4 py-2 rounded-full border border-sky-100 ${
            isClosing ? 'anim-pause-item-out' : 'anim-pause-item-in-3'
          }`}
        >
          <VectorIcon name="check_circle" className="w-4 h-4 text-[#fea619]" />
          <span className="font-bold text-xs tracking-wide">
            {childName}&apos;s progress is safely saved!
          </span>
        </div>
      </div>
    </div>
  );
};
