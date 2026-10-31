/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type React from 'react';
import { CourseData, GameContent } from '../types/GameModels';
import { runUniversalLoading } from '../components/ingame_components/sub_components/UniversalLoadingPanel';
import { playFlyingStarsAnimation } from '../components/ingame_components/sub_components/FlyingStarsAnimation';
import { speakTherapyWord } from './SoundEffects';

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
  clearHintTimer: () => void;
  setIsKaraokeHighlighted: (value: boolean) => void;
  isPlayingSpeechRef: ReturnType<typeof React.useRef<boolean>>;
  onHintFinished: () => void;
}

export interface StartHintSequenceParams {
  level: GameContent;
  clearHintTimer: () => void;
  stopMicrophone: () => void;
  setHintProgress: (value: number) => void;
  setHintTimeElapsed: (value: number) => void;
  hintIntervalRef: ReturnType<typeof React.useRef<ReturnType<typeof setInterval> | null>>;
  onVideoComplete: () => void;
}

export interface LevelPreparationParams {
  level: GameContent;
  sessionId: number;
  preparingSessionIdRef: ReturnType<typeof React.useRef<number>>;
  clearHintTimer: () => void;
  stopMicrophone: () => void;
  setIsKaraokeHighlighted: (value: boolean) => void;
  onDataReceived: () => void;
  startHintSequence: (level: GameContent) => void;
}

export interface NextLevelFlowParams {
  courseData: CourseData;
  overlayState: OverlayState;
  setOverlayState: (state: OverlayState) => void;
  stopMicrophone: () => void;
  clearHintTimer: () => void;
  setStarBounce: (bounce: boolean) => void;
  lastLoadedLevelIdRef: ReturnType<typeof React.useRef<number | null>>;
  setCourseData: (course: CourseData) => void;
  setAttemptsCount: (attempts: number) => void;
  triggerNextLevel: () => void;
  prepareAndLoadLevel: (level: GameContent) => void;
}

export interface SkipLevelFlowParams {
  courseData: CourseData;
  setOverlayState: (state: OverlayState) => void;
  stopMicrophone: () => void;
  clearHintTimer: () => void;
  lastLoadedLevelIdRef: ReturnType<typeof React.useRef<number | null>>;
  setCourseData: (course: CourseData) => void;
  setAttemptsCount: (attempts: number) => void;
  triggerSkip: () => void;
  prepareAndLoadLevel: (level: GameContent) => void;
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
    clearHintTimer,
    setIsKaraokeHighlighted,
    isPlayingSpeechRef,
    onHintFinished
  } = params;

  clearHintTimer();
  if (isPlayingSpeechRef.current) return;
  isPlayingSpeechRef.current = true;

  // Speak target sentence with yellow karaoke highlight
  setIsKaraokeHighlighted(true);
  speakTherapyWord(sentence, () => {
    isPlayingSpeechRef.current = false;
    // Audio complete: remove highlight & auto change to Idle when the hint is done
    setIsKaraokeHighlighted(false);
    onHintFinished();
  });
}

/**
 * Starts the clinician demonstration video timer progression.
 */
export function executeStartHintSequence(params: StartHintSequenceParams): void {
  const {
    level,
    clearHintTimer,
    stopMicrophone,
    setHintProgress,
    setHintTimeElapsed,
    hintIntervalRef,
    onVideoComplete
  } = params;

  clearHintTimer();
  stopMicrophone();
  setHintProgress(0);
  setHintTimeElapsed(0);

  // If video_url is null or empty, ItemSplashCard calls onVideoComplete directly
  if (!level.video_url) {
    return;
  }

  const videoDuration = 5.0; // 5 seconds demonstration video
  const stepMs = 100;
  let elapsed = 0;

  hintIntervalRef.current = setInterval(() => {
    elapsed += stepMs / 1000;
    setHintTimeElapsed(elapsed);
    setHintProgress(Math.min(1, elapsed / videoDuration));

    if (elapsed >= videoDuration) {
      clearHintTimer();
      onVideoComplete();
    }
  }, stepMs);
}

/* ========================================================================= */
/* GROUP 4: LOADING & ASYNC STATE MACHINE CHECKPOINTS                        */
/* ========================================================================= */

/**
 * Manages the Preparing state: runs UniversalLoadingPanel checkpoints, verifies
 * session freshness, and transitions to Hinting upon data reception.
 */
export async function executeLevelPreparationLoading(params: LevelPreparationParams): Promise<void> {
  const {
    level,
    sessionId,
    preparingSessionIdRef,
    clearHintTimer,
    stopMicrophone,
    setIsKaraokeHighlighted,
    onDataReceived,
    startHintSequence
  } = params;

  clearHintTimer();
  stopMicrophone();
  setIsKaraokeHighlighted(false);

  // Trigger UniversalLoadingPanel during Preparing
  await runUniversalLoading({
    title: 'Preparing Mission...',
    subtitle: `Fetching speech challenges for "${level.sentence}"`,
    mascotIcon: '🐿️',
    enableSound: false,
    checkpoints: [
      { label: 'Connecting to therapy server...', percent: 45, icon: 'cloud_sync' },
      { label: 'Loading sound cards & clinician demo...', percent: 90, icon: 'video_library' },
      { label: 'Level ready!', percent: 100, icon: 'check_circle' }
    ],
    task: async (progressNext) => {
      // Dummy async process using setTimeout for auto change
      await new Promise((r) => setTimeout(r, 400));
      progressNext();
      await new Promise((r) => setTimeout(r, 350));
      progressNext();
      await new Promise((r) => setTimeout(r, 150));
    }
  });

  // Discard stale responses if a newer preparation session was initiated
  if (preparingSessionIdRef.current !== sessionId) return;

  // From Preparing : Auto change to Hinting when level data is received
  onDataReceived();
  startHintSequence(level);
}

/* ========================================================================= */
/* GROUP 5: LEVEL FLOW & NAVIGATION CALLBACKS                                */
/* ========================================================================= */

/**
 * Handles progressing to the next level or course completion overlay with flying stars.
 */
export function executeNextLevelHelper(params: NextLevelFlowParams): void {
  const {
    courseData,
    overlayState,
    setOverlayState,
    stopMicrophone,
    clearHintTimer,
    setStarBounce,
    lastLoadedLevelIdRef,
    setCourseData,
    setAttemptsCount,
    triggerNextLevel,
    prepareAndLoadLevel
  } = params;

  const isFromLevelComplete = overlayState === 'flashcard_complete_menu';

  setOverlayState('none');
  stopMicrophone();
  clearHintTimer();

  if (isFromLevelComplete) {
    playFlyingStarsAnimation(4);
    setStarBounce(true);
    setTimeout(() => setStarBounce(false), 1400);
  }

  if (courseData.isLastLevel()) {
    // Completed all levels -> show grand course completion overlay
    setOverlayState('flashcard_course_completion');
  } else {
    // Advance to next level
    courseData.advance();
    const nextLevel = courseData.getCurrentLevel();
    lastLoadedLevelIdRef.current = nextLevel.id;
    setCourseData(
      new CourseData(
        [...courseData.levels],
        courseData.current_progress,
        courseData.id,
        courseData.child_id,
        courseData.ref_game_id,
        courseData.ref_category_id,
        courseData.progress,
        courseData.game_content_ids
      )
    );
    setAttemptsCount(0);
    // From Evaluating: User Trigger "Next level" -> transitions to Preparing
    triggerNextLevel();
    prepareAndLoadLevel(nextLevel);
  }
}

/**
 * Handles skipping current level to the next level.
 */
export function executeSkipLevelHelper(params: SkipLevelFlowParams): void {
  const {
    courseData,
    setOverlayState,
    stopMicrophone,
    clearHintTimer,
    lastLoadedLevelIdRef,
    setCourseData,
    setAttemptsCount,
    triggerSkip,
    prepareAndLoadLevel
  } = params;

  if (courseData.isLastLevel()) {
    setOverlayState('flashcard_course_completion');
    return;
  }
  stopMicrophone();
  clearHintTimer();
  courseData.advance();
  const nextLevel = courseData.getCurrentLevel();
  lastLoadedLevelIdRef.current = nextLevel.id;
  setCourseData(
    new CourseData(
      [...courseData.levels],
      courseData.current_progress,
      courseData.id,
      courseData.child_id,
      courseData.ref_game_id,
      courseData.ref_category_id,
      courseData.progress,
      courseData.game_content_ids
    )
  );
  setAttemptsCount(0);
  // From Idle: User Trigger "Skip" -> transitions to Preparing
  triggerSkip();
  prepareAndLoadLevel(nextLevel);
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
