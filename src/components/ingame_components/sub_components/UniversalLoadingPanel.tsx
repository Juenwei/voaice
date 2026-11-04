/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { playStarChime, playMascotCheer } from '../../../utils/SoundEffects';
import { VectorIcon } from '../../../data/game_mock/SampleIllustration';


export interface LoadingCheckpoint {
  label: string;
  percent?: number; // Target percentage (0 - 100)
  icon?: string; // Material symbols icon name or emoji
}


export type CheckpointInput = string | LoadingCheckpoint;

export interface UniversalLoadingOptions {
  title?: string;
  subtitle?: string;
  mascotIcon?: string;
  checkpoints: CheckpointInput[];
  task?: (progressNext: () => void, signal: AbortSignal) => Promise<void>;
  enableSound?: boolean;
  onComplete?: () => void;
}

interface ActiveLoadingState {
  id: number;
  isOpen: boolean;
  title: string;
  subtitle?: string;
  mascotIcon: string;
  normalizedCheckpoints: LoadingCheckpoint[];
  activeStepIndex: number;
  enableSound: boolean;
  resolvePromise?: () => void;
  rejectPromise?: (err: unknown) => void;
}

// Concurrency State: guarantees strictly 1 active task running at any time
let activeTaskId = 0;
let activeAbortController: AbortController | null = null;
let activePendingResolve: (() => void) | null = null;

// Global event bus for imperative `runUniversalLoading(...)`
type LoadingEventListener = (
  options: UniversalLoadingOptions,
  resolve: () => void,
  reject: (err: unknown) => void,
  taskId: number,
  signal: AbortSignal
) => void;

type KillEventListener = () => void;
let globalLoadingListener: LoadingEventListener | null = null;
let globalKillListener: KillEventListener | null = null;

/**
 * Immediately stops and kills any currently running UniversalLoadingPanel task.
 * Aborts the active AbortSignal, invalidates callbacks, resets the UI, and resolves any pending promise.
 */
export function stopUniversalLoading(): void {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  // Invalidate any ongoing task callbacks immediately
  activeTaskId += 1;

  if (globalKillListener) {
    globalKillListener();
  }

  if (activePendingResolve) {
    const prev = activePendingResolve;
    activePendingResolve = null;
    prev();
  }
}

export const killUniversalLoadingTask = stopUniversalLoading;

/**
 * Imperative async helper to run UniversalLoadingPanel with awaitable checkpoints.
 *
 * Guarantees that only ONE task runs at a time. If a new task is added while a previous
 * task is still running, the previous task is immediately stopped and killed.
 *
 * @example
 * await runUniversalLoading({
 *   title: "Adventure Loading!",
 *   checkpoints: [
 *     { label: "Packing speech backpack...", icon: "backpack" },
 *     { label: "Waking up squirrel...", icon: "pets" },
 *     { label: "Polishing shiny stars...", icon: "auto_awesome" },
 *     { label: "Ready to explore!", icon: "rocket_launch" }
 *   ],
 *   task: async (progressNext, signal) => {
 *     await loadAssets({ signal });
 *     progressNext();
 *     await initAudio({ signal });
 *     progressNext();
 *     await prepareGame({ signal });
 *     progressNext();
 *   }
 * });
 */
export function runUniversalLoading(options: UniversalLoadingOptions): Promise<void> {
  // Concurrency Guard:
  // If an existing task is already running, immediately stop and kill it!
  if (activeAbortController || activePendingResolve) {
    console.log(
      `[UniversalLoadingPanel] New task added: immediately stopping and killing previous task #${activeTaskId}`
    );
    stopUniversalLoading();
  }

  // Generate unique taskId and AbortController for this task
  activeTaskId += 1;
  const currentTaskId = activeTaskId;
  const controller = new AbortController();
  activeAbortController = controller;

  return new Promise<void>((resolve, reject) => {
    const safeResolve = () => {
      // Guard: Ignore if this task was killed or superseded
      if (activeTaskId !== currentTaskId) return;
      if (activePendingResolve === safeResolve) {
        activePendingResolve = null;
      }
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      resolve();
    };

    const safeReject = (err: unknown) => {
      // Guard: Ignore if this task was killed or superseded
      if (activeTaskId !== currentTaskId) return;
      if (activePendingResolve === safeResolve) {
        activePendingResolve = null;
      }
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      reject(err);
    };

    activePendingResolve = safeResolve;

    if (globalLoadingListener) {
      globalLoadingListener(options, safeResolve, safeReject, currentTaskId, controller.signal);
    } else {
      console.warn('UniversalLoadingPanel is not mounted in the DOM. Resolving immediately.');
      if (options.task) {
        options.task(() => {}, controller.signal)
          .then(() => {
            if (activeTaskId === currentTaskId) safeResolve();
          })
          .catch((err) => {
            if (activeTaskId === currentTaskId) safeReject(err);
          });
      } else {
        safeResolve();
      }
    }
  });
}

/**
 * Custom React Hook for triggering or stopping the universal loading panel
 */
export function useUniversalLoading() {
  const startLoading = useCallback((options: UniversalLoadingOptions) => {
    return runUniversalLoading(options);
  }, []);

  const stopLoading = useCallback(() => {
    stopUniversalLoading();
  }, []);

  return { startLoading, stopLoading };
}

export interface UniversalLoadingPanelProps {
  /** If provided, overrides internal global event listening for direct controlled usage */
  isOpen?: boolean;
  title?: string;
  subtitle?: string;
  mascotIcon?: string;
  checkpoints?: CheckpointInput[];
  activeStepIndex?: number;
  currentPercent?: number;
  onClose?: () => void;
}

/**
 * UniversalLoadingPanel - Child-friendly, fancy animated loading overlay
 * Supports smooth progress lerping, active checkpoint progression, and whimsical pediatric styling.
 */
export const UniversalLoadingPanel: React.FC<UniversalLoadingPanelProps> = ({
  isOpen: propIsOpen,
  title: propTitle,
  subtitle: propSubtitle,
  mascotIcon: propMascot,
  checkpoints: propCheckpoints,
  activeStepIndex: propActiveStepIndex,
  currentPercent: propCurrentPercent
}) => {
  // Global managed state
  const [internalState, setInternalState] = useState<ActiveLoadingState | null>(null);

  // Animated progress state with lerp
  const [displayPercent, setDisplayPercent] = useState<number>(0);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isFinishing, setIsFinishing] = useState<boolean>(false);

  // Target percentage and animation refs
  const targetPercentRef = useRef<number>(0);
  const currentPercentRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const isWaitingRef = useRef<boolean>(true);
  const progressNextFnRef = useRef<(() => void) | null>(null);

  // Normalize checkpoints into standard objects with percentages
  const normalizeCheckpoints = useCallback((items: CheckpointInput[]): LoadingCheckpoint[] => {
    if (!items || items.length === 0) {
      return [{ label: 'Loading adventure...', percent: 100, icon: 'auto_awesome' }];
    }
    const count = items.length;
    return items.map((item, idx) => {
      const isLast = idx === count - 1;
      const defaultPercent = isLast ? 100 : Math.round(((idx + 1) / count) * 90);
      if (typeof item === 'string') {
        return {
          label: item,
          percent: defaultPercent,
          icon: idx === count - 1 ? 'rocket_launch' : 'auto_awesome'
        };
      }
      return {
        ...item,
        percent: item.percent !== undefined ? item.percent : defaultPercent,
        icon: item.icon || (idx === count - 1 ? 'rocket_launch' : 'auto_awesome')
      };
    });
  }, []);

  // Active task identity, resolve, and cancellation refs
  const currentActiveTaskIdRef = useRef<number>(0);
  const activeAbortSignalRef = useRef<AbortSignal | null>(null);
  const activeResolveRef = useRef<(() => void) | null>(null);
  const safetyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Set up global listener
  useEffect(() => {
    globalLoadingListener = (options, resolve, reject, taskId, signal) => {
      // Clear any prior safety timeout and pending close timer
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
        safetyTimeoutRef.current = null;
      }
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      currentActiveTaskIdRef.current = taskId;
      activeAbortSignalRef.current = signal;
      activeResolveRef.current = resolve;

      const normalized = normalizeCheckpoints(options.checkpoints);
      const firstTarget = normalized[0]?.percent ?? 25;

      targetPercentRef.current = firstTarget;
      currentPercentRef.current = 0;
      setDisplayPercent(0);
      setActiveStep(0);
      setIsFinishing(false);
      isWaitingRef.current = true;

      const state: ActiveLoadingState = {
        id: taskId,
        isOpen: true,
        title: options.title || 'Loading Adventure!',
        subtitle: options.subtitle || 'Getting ready for fun practice...',
        mascotIcon: options.mascotIcon || '🐿️',
        normalizedCheckpoints: normalized,
        activeStepIndex: 0,
        enableSound: options.enableSound !== false,
        resolvePromise: resolve,
        rejectPromise: reject
      };

      setInternalState(state);

      // Define progressNext trigger
      let currentIdx = 0;
      const progressNext = () => {
        // STRICT GUARD: If this task was stopped/killed, superseded by a new task, or aborted, DROP IMMEDIATELY!
        if (currentActiveTaskIdRef.current !== taskId || signal.aborted) {
          return;
        }

        currentIdx++;
        if (currentIdx < normalized.length) {
          const nextTarget = normalized[currentIdx]?.percent ?? 100;
          targetPercentRef.current = nextTarget;
          setActiveStep(currentIdx);
          isWaitingRef.current = true;

          if (state.enableSound) {
            playStarChime(currentIdx);
          }
        } else {
          // Final completion trigger
          targetPercentRef.current = 100;
          isWaitingRef.current = false;
          setIsFinishing(true);
          if (state.enableSound) {
            playMascotCheer();
          }
        }
      };

      progressNextFnRef.current = progressNext;

      // Concurrency safety fallback: force resolve after 7 seconds max
      safetyTimeoutRef.current = setTimeout(() => {
        if (currentActiveTaskIdRef.current !== taskId || signal.aborted) return;
        const res = activeResolveRef.current;
        activeResolveRef.current = null;
        if (res) res();
        setInternalState(null);
        setIsFinishing(false);
      }, 7000);

      // Execute task if provided
      if (options.task) {
        options.task(progressNext, signal)
          .then(() => {
            // STRICT GUARD: If this task was stopped/killed, superseded by a new task, or aborted, DO NOT TOUCH UI!
            if (currentActiveTaskIdRef.current !== taskId || signal.aborted) {
              return;
            }
            // Task ended: ensure we reach 100%
            targetPercentRef.current = 100;
            isWaitingRef.current = false;
            setIsFinishing(true);
            if (state.enableSound) {
              playMascotCheer();
            }
          })
          .catch((err) => {
            // STRICT GUARD: If this task was stopped/killed, superseded, or aborted, ignore error!
            if (currentActiveTaskIdRef.current !== taskId || signal.aborted) {
              return;
            }
            console.error('UniversalLoading task error:', err);
            const res = activeResolveRef.current;
            activeResolveRef.current = null;
            setInternalState(null);
            setIsFinishing(false);
            if (res) res();
          });
      }
    };

    globalKillListener = () => {
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
        safetyTimeoutRef.current = null;
      }
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      currentActiveTaskIdRef.current = 0;
      activeAbortSignalRef.current = null;
      setInternalState(null);
      setIsFinishing(false);
      setDisplayPercent(0);
      setActiveStep(0);
      currentPercentRef.current = 0;
      targetPercentRef.current = 0;
    };

    return () => {
      globalLoadingListener = null;
      globalKillListener = null;
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
      }
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, [normalizeCheckpoints]);

  // Combined active state from props or internal
  const isOpen = propIsOpen !== undefined ? propIsOpen : (internalState?.isOpen ?? false);
  const checkpoints = internalState?.normalizedCheckpoints || normalizeCheckpoints(propCheckpoints || []);
  const title = propTitle || internalState?.title || 'Loading Adventure!';
  const subtitle = propSubtitle || internalState?.subtitle || 'Getting ready for fun practice...';
  const mascotIcon = propMascot || internalState?.mascotIcon || '🐿️';
  const currentStep = propActiveStepIndex !== undefined ? propActiveStepIndex : activeStep;

  // Sync propCurrentPercent if provided in controlled mode
  useEffect(() => {
    if (propCurrentPercent !== undefined) {
      targetPercentRef.current = propCurrentPercent;
    }
  }, [propCurrentPercent]);

  // Smooth lerp loop with gentle creep while waiting
  useEffect(() => {
    if (!isOpen) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let running = true;

    const tick = () => {
      if (!running) return;

      const target = targetPercentRef.current;
      const cur = currentPercentRef.current;

      // Determine intermediate target: while waiting at a checkpoint, creep up to 88% of the gap
      // so the progress bar never looks frozen to the child
      let effectiveTarget = target;
      if (isWaitingRef.current && target < 100) {
        const stepTarget = checkpoints[currentStep]?.percent ?? target;
        const prevTarget = currentStep > 0 ? (checkpoints[currentStep - 1]?.percent ?? 0) : 0;
        const gap = stepTarget - prevTarget;
        effectiveTarget = Math.max(prevTarget + gap * 0.88, cur + 0.1);
        effectiveTarget = Math.min(stepTarget - 0.5, effectiveTarget);
      }

      // Lerp math: standard exponential ease-out
      const diff = effectiveTarget - cur;
      let nextVal = cur;

      if (Math.abs(diff) > 0.05) {
        nextVal = cur + diff * 0.055;
      } else if (isWaitingRef.current && cur < target - 1) {
        // Subtle micro-creep
        nextVal = cur + 0.02;
      } else if (!isWaitingRef.current && cur < 100) {
        // Finishing sprint towards 100%
        nextVal = cur + (100 - cur) * 0.12;
      }

      // Clamp
      nextVal = Math.min(100, Math.max(0, nextVal));
      currentPercentRef.current = nextVal;
      setDisplayPercent(nextVal);

      // Check if finished
      if (!isWaitingRef.current && nextVal >= 99.8) {
        currentPercentRef.current = 100;
        setDisplayPercent(100);

        if (safetyTimeoutRef.current) {
          clearTimeout(safetyTimeoutRef.current);
          safetyTimeoutRef.current = null;
        }

        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current);
        }

        const finishingTaskId = currentActiveTaskIdRef.current;

        // Pause 550ms at 100% for celebration comprehension, then resolve and close
        closeTimerRef.current = setTimeout(() => {
          // STRICT GUARD: only close if this task is STILL the active task!
          if (currentActiveTaskIdRef.current !== finishingTaskId) return;

          const res = activeResolveRef.current;
          activeResolveRef.current = null;
          if (res) {
            res();
          }
          setInternalState(null);
          setIsFinishing(false);
        }, 550);
        return;
      }

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen, currentStep, checkpoints, internalState]);

  if (!isOpen) return null;

  const currentCheckpoint = checkpoints[Math.min(currentStep, checkpoints.length - 1)];
  const roundedPercent = Math.min(100, Math.round(displayPercent));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#091e26]/65 backdrop-blur-md anim-overlay-backdrop select-none"
    >
      {/* Whimsical Ambient Glows & Stardust Particles */}
      <div className="absolute w-80 h-80 rounded-full bg-[#38bdf8]/20 blur-3xl -top-10 -left-10 pointer-events-none anim-float" />
      <div className="absolute w-80 h-80 rounded-full bg-[#fea619]/25 blur-3xl -bottom-10 -right-10 pointer-events-none anim-float" />

      {/* Floating Sparkles in Background */}
      <div className="absolute top-[15%] left-[20%] text-2xl text-amber-300 opacity-60 pointer-events-none anim-star">
        ✨
      </div>
      <div className="absolute bottom-[20%] left-[15%] text-xl text-cyan-300 opacity-70 pointer-events-none anim-float">
        ⭐
      </div>
      <div className="absolute top-[25%] right-[18%] text-3xl text-amber-200 opacity-50 pointer-events-none anim-star">
        🌟
      </div>
      <div className="absolute bottom-[18%] right-[22%] text-2xl text-cyan-200 opacity-60 pointer-events-none anim-float">
        🫧
      </div>

      {/* Main Fancy Pediatric Loading Card */}
      <div className="relative w-full max-w-[460px] bg-gradient-to-b from-white via-[#f7fcff] to-[#eaf5fc] rounded-[36px] sm:rounded-[44px] p-6 sm:p-8 shadow-[0_24px_60px_-10px_rgba(0,104,117,0.45)] border-4 border-white/95 text-center flex flex-col items-center anim-panel-pop-up overflow-hidden">
        {/* Soft cyan inner ambient highlight */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-36 bg-[#bae6fd]/40 rounded-full blur-2xl pointer-events-none" />

        {/* Mascot / Avatar Center Piece */}
        <div className="relative mb-3 sm:mb-4">
          {/* Animated Glow Rings around mascot */}
          <div className="absolute inset-0 rounded-full bg-[#fea619]/30 blur-md anim-amber-pulse" />
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-[#ffe8b3] via-[#fff4d6] to-white border-4 border-white shadow-[0_8px_20px_rgba(254,166,25,0.35)] flex items-center justify-center text-4xl sm:text-5xl anim-mascot">
            <span className="transform transition-transform hover:scale-110 select-none">
              {mascotIcon}
            </span>
          </div>

          {/* Rotating mini star orbit */}
          <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-[#fea619] text-white flex items-center justify-center text-xs shadow-md border-2 border-white anim-star">
            ⭐
          </div>
          <div className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-[#006875] text-cyan-200 flex items-center justify-center text-[10px] shadow-md border-2 border-white anim-float">
            ✨
          </div>
        </div>

        {/* Title & Subtitle */}
        <h2 className="text-2xl sm:text-[28px] font-black text-[#006875] tracking-tight leading-tight mb-1 drop-shadow-sm">
          {title}
        </h2>
        <p className="text-xs sm:text-sm font-bold text-[#4a6b74] mb-5 tracking-tight px-3">
          {subtitle}
        </p>

        {/* Active Checkpoint Label Pill */}
        <div className="w-full max-w-[360px] bg-white/95 border-2 border-[#fed7aa] rounded-2xl sm:rounded-3xl px-4 py-2.5 sm:py-3 mb-5 shadow-sm flex items-center justify-between gap-3 transition-all duration-300">
          <div className="flex items-center gap-2.5 min-w-0 text-left">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#ffeed9] text-[#704200] flex items-center justify-center shrink-0 border border-[#fed7aa] shadow-inner font-bold text-sm">
              {currentCheckpoint?.icon && currentCheckpoint.icon.length > 2 ? (
                <VectorIcon name={currentCheckpoint.icon} className="w-4 h-4 text-[#fea619]" />
              ) : (
                <span>{currentCheckpoint?.icon || '⭐'}</span>
              )}
            </div>
            <span className="text-xs sm:text-sm font-extrabold text-[#091e26] truncate tracking-tight">
              {currentCheckpoint?.label || 'Loading...'}
            </span>
          </div>

          {/* Step indicator badge (e.g. 2/4) */}
          <span className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full bg-[#e6f6ff] text-[#006875] border border-[#d6ebf7] tabular-nums">
            {Math.min(currentStep + 1, checkpoints.length)}/{checkpoints.length}
          </span>
        </div>

        {/* Bubbly Progress Bar Track */}
        <div className="w-full relative mb-3">
          {/* Track Container */}
          <div className="w-full h-7 sm:h-8 bg-[#d8eef9] rounded-full p-1 border-2 border-white shadow-[inset_0_2px_4px_rgba(0,104,117,0.15)] relative overflow-hidden flex items-center">
            {/* Animated Gradient Fill Bar */}
            <div
              className={`h-full rounded-full transition-all duration-150 ease-out relative overflow-hidden flex items-center justify-end ${
                isFinishing
                  ? 'bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#059669]'
                  : 'bg-gradient-to-r from-[#fea619] via-[#ff7e29] to-[#fea619]'
              } shadow-[0_2px_10px_rgba(254,166,25,0.4)]`}
              style={{
                width: `${Math.max(6, roundedPercent)}%`
              }}
            >
              {/* Animated Candy Shimmer Stripes */}
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(45deg, rgba(255,255,255,0.8) 0, rgba(255,255,255,0.8) 10px, transparent 10px, transparent 20px)',
                  backgroundSize: '28px 28px'
                }}
              />

              {/* Leading Head Star Badge */}
              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white text-amber-500 flex items-center justify-center text-[10px] sm:text-xs font-black shadow-md mr-0.5 shrink-0 anim-star">
                {isFinishing ? '✓' : '★'}
              </div>
            </div>
          </div>
        </div>

        {/* Percentage Number and Status */}
        <div className="w-full flex items-center justify-between px-2 mb-4">
          <span className="text-xs font-extrabold text-[#006875]/80 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#10b981] animate-ping" />
            {isFinishing ? 'All Done! Ready to go!' : 'Working magic...'}
          </span>
          <span className="text-xl sm:text-2xl font-black text-[#006875] font-mono tabular-nums tracking-tight">
            {roundedPercent}%
          </span>
        </div>

        {/* Checkpoint Stepper Breadcrumbs */}
        <div className="w-full flex items-center justify-center gap-1.5 sm:gap-2 pt-2 border-t border-[#d6ebf7]/60">
          {checkpoints.map((cp, idx) => {
            const isCompleted = idx < currentStep || isFinishing;
            const isCurrent = idx === currentStep && !isFinishing;

            return (
              <div
                key={idx}
                className="flex items-center gap-1 group relative"
                title={cp.label}
              >
                <div
                  className={`flex items-center justify-center rounded-full transition-all duration-300 font-extrabold text-[10px] sm:text-xs ${
                    isCompleted
                      ? 'w-6 h-6 sm:w-7 sm:h-7 bg-[#10b981] text-white shadow-sm'
                      : isCurrent
                      ? 'w-6 h-6 sm:w-7 sm:h-7 bg-[#fea619] text-[#4d2800] ring-2 ring-amber-300 shadow-md scale-110 anim-amber-pulse'
                      : 'w-5 h-5 sm:w-6 sm:h-6 bg-[#d0e6f1] text-[#3c494b] opacity-70'
                  }`}
                >
                  {isCompleted ? (
                    <VectorIcon name="check" className="w-3.5 h-3.5" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>

                {/* Connecting Line between steps */}
                {idx < checkpoints.length - 1 && (
                  <div
                    className={`w-3 sm:w-5 h-1 rounded-full transition-colors ${
                      idx < currentStep || isFinishing ? 'bg-[#10b981]' : 'bg-[#d6ebf7]'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
