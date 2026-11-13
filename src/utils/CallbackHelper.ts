/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type React from 'react';
import { CourseData, GameContent, type GameStartResponse, type GameCompletionResponse } from '../types/GameModels';
import { runUniversalLoading } from '../components/ingame_components/sub_components/UniversalLoadingPanel';
import { playFlyingStarsAnimation } from '../components/ingame_components/sub_components/FlyingStarsAnimation';
import { speakTherapyWord, audioPreloadManager } from './SoundEffects';

/* ========================================================================= */
/* TYPES & INTERFACES                                                        */
/* ========================================================================= */

export type OverlayState =
  | 'none'
  | 'flashcard_complete_menu'
  | 'flashcard_retry'
  | 'flashcard_pause'
  | 'flashcard_course_completion';

export type TimerHandle = ReturnType<typeof setInterval>;

export interface VideoCompleteParams {
  sentence: string;
  audioUrl?: string | null;
  clearHintTimer: () => void;
  setIsKaraokeHighlighted: (value: boolean) => void;
  isPlayingSpeechRef: ReturnType<typeof React.useRef<boolean>>;
  onHintFinished: () => void;
}

export interface StartHintSequenceParams {
  level: GameContent;
  skipHint?: boolean;
  clearHintTimer: () => void;
  stopMicrophone: () => void;
  setHintProgress: (value: number) => void;
  setHintTimeElapsed: (value: number) => void;
  hintIntervalRef: ReturnType<typeof React.useRef<ReturnType<typeof setInterval> | null>>;
  onVideoComplete: () => void;
  onHintFinished?: () => void;
}

export interface SkipHintParams {
  clearHintTimer: () => void;
  setIsKaraokeHighlighted: (value: boolean) => void;
  isPlayingSpeechRef: ReturnType<typeof React.useRef<boolean>>;
  setHintProgress: (value: number) => void;
  setHintTimeElapsed: (value: number) => void;
  onHintFinished: () => void;
}

export interface SessionPreparationParams {
  mode: 'start' | 'resume';
  fetchSession: (onSessionFetched?: () => void) => Promise<GameStartResponse>;
  sessionId: number;
  preparingSessionIdRef: ReturnType<typeof React.useRef<number>>;
  lastLoadedLevelIdRef: ReturnType<typeof React.useRef<number | null>>;
  clearHintTimer: () => void;
  stopMicrophone: () => void;
  setIsKaraokeHighlighted: (value: boolean) => void;
  setCourseData: (course: CourseData) => void;
  setAttemptsCount: (attempts: number) => void;
  triggerPrepare: () => void;
  onDataReceived: () => void;
  startHintSequence: (level: GameContent) => void;
}

export interface NextLevelFlowParams {
  courseData: CourseData;
  overlayState: OverlayState;
  setOverlayState: (state: OverlayState) => void;
  stopMicrophone: () => void;
  clearHintTimer: () => void;
  setIsKaraokeHighlighted: (value: boolean) => void;
  setStarBounce: (bounce: boolean) => void;
  lastLoadedLevelIdRef: ReturnType<typeof React.useRef<number | null>>;
  setCourseData: (course: CourseData) => void;
  setAttemptsCount: (attempts: number) => void;
  triggerNextLevel: () => void;
  startHintSequence: (level: GameContent) => void;
  onGameCompleted?: (gameId: number) => Promise<GameCompletionResponse | null>;
  earnedStars?: number;
}

export interface SkipLevelFlowParams {
  courseData: CourseData;
  setOverlayState: (state: OverlayState) => void;
  stopMicrophone: () => void;
  clearHintTimer: () => void;
  setIsKaraokeHighlighted: (value: boolean) => void;
  lastLoadedLevelIdRef: ReturnType<typeof React.useRef<number | null>>;
  setCourseData: (course: CourseData) => void;
  setAttemptsCount: (attempts: number) => void;
  triggerSkip: () => void;
  startHintSequence: (level: GameContent) => void;
  onGameCompleted?: (gameId: number) => Promise<GameCompletionResponse | null>;
}

export interface BackToDashboardFlowParams {
  setOverlayState: (state: OverlayState) => void;
  stopMicrophone: () => void;
  clearHintTimer: () => void;
  navigate: (to: string) => void;
}

/* ========================================================================= */
/* GROUP 2: HINTING & DEMONSTRATION CALLBACKS                                */
/* ========================================================================= */

/**
 * Executes post-video completion flow: plays target speech synthesis with karaoke highlight,
 * then triggers onHintFinished to transition state to Idle.
 */
export function executeVideoCompleteHelper(params: VideoCompleteParams): void {
  const {
    sentence,
    audioUrl,
    clearHintTimer,
    setIsKaraokeHighlighted,
    isPlayingSpeechRef,
    onHintFinished
  } = params;

  clearHintTimer();
  if (isPlayingSpeechRef.current) return;
  isPlayingSpeechRef.current = true;

  let hasFinished = false;
  const finishTts = () => {
    if (hasFinished) return;
    hasFinished = true;
    isPlayingSpeechRef.current = false;
    setIsKaraokeHighlighted(false);
    onHintFinished();
  };

  // Safety fallback timeout: if TTS hangs or fails to fire callback, advance to Idle after 3.5s
  const safetyTimeout = setTimeout(finishTts, 3500);

  // Speak target sentence with yellow karaoke highlight (S3 audio -> fallback localTTS)
  setIsKaraokeHighlighted(true);
  speakTherapyWord(sentence, audioUrl, () => {
    clearTimeout(safetyTimeout);
    finishTts();
  });
}

/**
 * Executes immediate skip of the hinting state and clinician demonstration video:
 * - Cancels speech synthesis if running
 * - Clears hint timers and resets progress
 * - Resets karaoke highlights
 * - Calls onHintFinished to transition immediately to Idle state
 */
export function executeSkipHintHelper(params: SkipHintParams): void {
  const {
    clearHintTimer,
    setIsKaraokeHighlighted,
    isPlayingSpeechRef,
    setHintProgress,
    setHintTimeElapsed,
    onHintFinished
  } = params;

  clearHintTimer();
  audioPreloadManager.stop();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
  isPlayingSpeechRef.current = false;
  setIsKaraokeHighlighted(false);
  setHintProgress(0);
  setHintTimeElapsed(0);
  onHintFinished();
}

/**
 * Starts the clinician demonstration video timer progression.
 */
export function executeStartHintSequence(params: StartHintSequenceParams): void {
  const {
    skipHint,
    clearHintTimer,
    stopMicrophone,
    setHintProgress,
    setHintTimeElapsed,
    onHintFinished
  } = params;

  clearHintTimer();
  stopMicrophone();
  setHintProgress(0);
  setHintTimeElapsed(0);

  // If developer selected skip hint mode, skip video/hinting immediately and transition to Idle
  if (skipHint) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    onHintFinished?.();
    return;
  }

  // Await the video done playing in ItemSplashCard (ReactPlayer onEnded),
  // which will invoke onVideoComplete to proceed to the TTS connector and transition to Idle.
  // If video_url is null or empty, ItemSplashCard invokes onVideoComplete directly.
}

/* ========================================================================= */
/* GROUP 4: ONE-TIME SESSION PREPARATION (PREPARING -> HINTING)              */
/* ========================================================================= */

/**
 * Manages the one-time Preparing state on game start:
 * - Enters `Preparing` state
 * - Displays `UniversalLoadingPanel` while awaiting `startNewGame()` or `resumeGame()` from backend
 * - Refreshes UI (`courseData`, `attemptsCount`) when response returns
 * - Transitions from `Preparing` -> `Hinting` (`onDataReceived()`) and starts the first level's hint
 */
export async function executeSessionPreparationLoading(
  params: SessionPreparationParams
): Promise<void> {
  const {
    mode,
    fetchSession,
    sessionId,
    preparingSessionIdRef,
    lastLoadedLevelIdRef,
    clearHintTimer,
    stopMicrophone,
    setIsKaraokeHighlighted,
    setCourseData,
    setAttemptsCount,
    triggerPrepare,
    onDataReceived,
    startHintSequence
  } = params;

  clearHintTimer();
  stopMicrophone();
  setIsKaraokeHighlighted(false);
  triggerPrepare();

  let response: GameStartResponse | null = null;

  await runUniversalLoading({
    title: mode === 'resume' ? 'Resuming Mission...' : 'Preparing Mission...',
    subtitle:
      mode === 'resume'
        ? 'Loading saved game progress from therapy server...'
        : 'Generating new speech challenges from therapy server...',
    mascotIcon: '🐿️',
    enableSound: false,
    checkpoints: [
      { label: 'Connecting to therapy server...', percent: 40, icon: 'cloud_sync' },
      { label: 'Preloading sound cards from cloud...', percent: 85, icon: 'record_voice_over' },
      { label: 'Mission ready!', percent: 100, icon: 'check_circle' }
    ],
    task: async (progressNext) => {
      let step2Triggered = false;
      const advanceToPreloadStep = () => {
        if (!step2Triggered) {
          step2Triggered = true;
          progressNext();
        }
      };

      // Step 1: Connect and fetch session data
      response = await fetchSession(advanceToPreloadStep);
      advanceToPreloadStep();

      // Step 2: Ensure initial level's S3 audio is preloaded into memory cache
      if (response) {
        const firstLevelId = response.game_content_ids?.[0];
        const firstContent =
          response.progress?.contents?.find((c) => c.id === firstLevelId) ??
          response.progress?.contents?.[0];

        if (firstContent) {
          await audioPreloadManager.preloadLevelAudio(firstContent);
        }
      }

      // Step 3: Mission ready!
      progressNext();
    }
  });

  // Discard stale responses if a newer preparation session was initiated
  if (preparingSessionIdRef.current !== sessionId || !response) return;

  const nextCourseData = CourseData.fromGameStartResponse(response);
  setCourseData(nextCourseData);

  const firstLevelId =
    (response as GameStartResponse)?.game_content_ids?.[0] ??
    nextCourseData.game_content_ids?.[0];
  const firstLevel =
    (firstLevelId !== undefined ? nextCourseData.getLevelById(firstLevelId) : undefined) ??
    nextCourseData.getCurrentLevel();

  if (firstLevel && firstLevel.id !== 0) {
    lastLoadedLevelIdRef.current = firstLevel.id;
    setAttemptsCount((firstLevel.tried_attempts ?? 0) > 0 ? firstLevel.tried_attempts : 0);
    // From Preparing: Auto change to Hinting when session data is received
    onDataReceived();
    startHintSequence(firstLevel);
  }
}

/* ========================================================================= */
/* GROUP 5: LEVEL FLOW & NAVIGATION CALLBACKS                                */
/* ========================================================================= */

/**
 * Handles progressing to the next level or course completion overlay with flying stars.
 * Transitions directly from `Evaluating` -> `Hinting` without re-entering `Preparing`.
 */
export async function executeNextLevelHelper(params: NextLevelFlowParams): Promise<void> {
  const {
    courseData,
    overlayState,
    setOverlayState,
    stopMicrophone,
    clearHintTimer,
    setIsKaraokeHighlighted,
    setStarBounce,
    lastLoadedLevelIdRef,
    setCourseData,
    setAttemptsCount,
    triggerNextLevel,
    startHintSequence,
    onGameCompleted,
    earnedStars
  } = params;

  const isFromLevelComplete = overlayState === 'flashcard_complete_menu';

  setOverlayState('none');
  stopMicrophone();
  clearHintTimer();
  setIsKaraokeHighlighted(false);

  if (isFromLevelComplete) {
    const starsToAnimate =
      typeof earnedStars === 'number' && earnedStars > 0 ? earnedStars : 4;
    playFlyingStarsAnimation(starsToAnimate);
    setStarBounce(true);
    setTimeout(() => setStarBounce(false), 1400);
  }

  if (courseData.isLastLevel()) {
    // Completed all levels -> record game completion then show grand course completion overlay
    if (onGameCompleted && courseData.id > 0) {
      try {
        await onGameCompleted(courseData.id);
      } catch (err) {
        console.warn('[CallbackHelper] Error creating completion record on final level:', err);
      }
    }
    setOverlayState('flashcard_course_completion');
  } else {
    // Advance to next level
    courseData.advance();
    const nextLevel = courseData.getCurrentLevel();
    lastLoadedLevelIdRef.current = nextLevel.id;
    const isRetriedSkippedLevel = courseData.retriedLevelIds.has(nextLevel.id);
    setCourseData(
      new CourseData(
        [...courseData.levels],
        courseData.current_progress,
        courseData.id,
        courseData.child_id,
        courseData.ref_game_id,
        courseData.ref_category_id,
        courseData.progress,
        courseData.game_content_ids,
        courseData.retriedLevelIds
      )
    );
    setAttemptsCount(
      isRetriedSkippedLevel
        ? 0
        : (nextLevel.tried_attempts ?? 0) > 0
        ? nextLevel.tried_attempts
        : 0
    );
    // From Evaluating: User Trigger "Next level" -> transitions directly to Hinting
    triggerNextLevel();
    startHintSequence(nextLevel);
  }
}

/**
 * Handles skipping current level to the next level.
 * Transitions directly from `Idle` (or `Evaluating` on Attempt 5 auto-skip) -> `Hinting` without re-entering `Preparing`.
 */
export async function executeSkipLevelHelper(params: SkipLevelFlowParams): Promise<void> {
  const {
    courseData,
    setOverlayState,
    stopMicrophone,
    clearHintTimer,
    setIsKaraokeHighlighted,
    lastLoadedLevelIdRef,
    setCourseData,
    setAttemptsCount,
    triggerSkip,
    startHintSequence,
    onGameCompleted
  } = params;

  if (courseData.isLastLevel()) {
    if (onGameCompleted && courseData.id > 0) {
      try {
        await onGameCompleted(courseData.id);
      } catch (err) {
        console.warn('[CallbackHelper] Error creating completion record on skip:', err);
      }
    }
    setOverlayState('flashcard_course_completion');
    return;
  }
  stopMicrophone();
  clearHintTimer();
  setIsKaraokeHighlighted(false);
  courseData.advance();
  const nextLevel = courseData.getCurrentLevel();
  lastLoadedLevelIdRef.current = nextLevel.id;
  const isRetriedSkippedLevel = courseData.retriedLevelIds.has(nextLevel.id);
  setCourseData(
    new CourseData(
      [...courseData.levels],
      courseData.current_progress,
      courseData.id,
      courseData.child_id,
      courseData.ref_game_id,
      courseData.ref_category_id,
      courseData.progress,
      courseData.game_content_ids,
      courseData.retriedLevelIds
    )
  );
  setAttemptsCount(
    isRetriedSkippedLevel
      ? 0
      : (nextLevel.tried_attempts ?? 0) > 0
      ? nextLevel.tried_attempts
      : 0
  );
  // From Idle / Evaluating: Trigger "Skip" -> transitions directly to Hinting
  triggerSkip();
  startHintSequence(nextLevel);
}

/**
 * Handles tearing down audio/timers and navigating back to `/dashboard`.
 */
export function executeBackToDashboardHelper(params: BackToDashboardFlowParams): void {
  const { setOverlayState, stopMicrophone, clearHintTimer, navigate } = params;

  stopMicrophone();
  clearHintTimer();
  setOverlayState('none');
  navigate('/dashboard');
}
