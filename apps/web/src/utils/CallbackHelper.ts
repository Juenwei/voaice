/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type React from 'react';
import {
  CourseData,
  GameContent,
  doesLevelNeedAudioGeneration,
  type GameStartResponse,
  type GameContentResponse,
  type GameCompletionResponse
} from '../types/GameModels';
import { getGameContentById, generateGameContentAudio } from '../services/gameApi';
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
  onDataReceived: () => void;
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
  onDataReceived: () => void;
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
/* GROUP 3: ON-DEMAND LEVEL FETCH, TTS GENERATION & BACKGROUND LAZY-LOADER   */
/* ========================================================================= */

const levelPreparationPromises = new Map<number, Promise<GameContent>>();
const fullyPreparedLevelIds = new Set<number>();

export function clearLevelPreparationCache(): void {
  levelPreparationPromises.clear();
  fullyPreparedLevelIds.clear();
}

/**
 * Loads a single `game_content_id` on demand:
 * 1. Sends `GET /api/v1/games/content/{gameContentId}` to fetch `GameContentResponse`.
 * 2. Checks if any required audio URL is missing (`doesLevelNeedAudioGeneration` — checking `sentence_audio_url` only when `words.length > 1`).
 * 3. If missing, calls `POST /api/v1/tts/content/{gameContentId}` to generate via Gemini LLM TTS and upload to Cloud Storage.
 * 4. Hydrates the level into `courseData` and preloads its audio into `AudioPreloadManager`.
 * Deduplicates concurrent requests for the same `gameContentId`.
 */
export async function ensureLevelLoadedAndPreloaded(
  gameContentId: number,
  courseData: CourseData,
  setCourseData: (course: CourseData) => void,
  onProgressStep?: (step: 'content_fetched' | 'audio_ready') => void
): Promise<GameContent> {
  const existingPromise = levelPreparationPromises.get(gameContentId);
  if (existingPromise) {
    onProgressStep?.('content_fetched');
    const result = await existingPromise;
    setCourseData(courseData.upsertLevel(result));
    onProgressStep?.('audio_ready');
    return result;
  }

  const loadTask = (async (): Promise<GameContent> => {
    try {
      // Step 1: GET /api/v1/games/content/{game_content_id}
      let contentData: GameContentResponse = await getGameContentById(gameContentId);
      onProgressStep?.('content_fetched');

      // Step 2: If any required URL is empty/null (double-checking single vs multi-word for sentence_audio_url),
      // call backend Gemini LLM TTS to generate & upload to Cloud Storage
      if (doesLevelNeedAudioGeneration(contentData)) {
        contentData = await generateGameContentAudio(gameContentId);
      }

      const hydratedLevel = GameContent.fromApi(contentData);
      const updatedCourse = courseData.upsertLevel(hydratedLevel);
      setCourseData(updatedCourse);

      // Step 3: Preload level audio into browser memory cache
      await audioPreloadManager.preloadLevelAudio(hydratedLevel);
      fullyPreparedLevelIds.add(gameContentId);
      onProgressStep?.('audio_ready');

      return hydratedLevel;
    } catch (error) {
      levelPreparationPromises.delete(gameContentId);
      fullyPreparedLevelIds.delete(gameContentId);
      throw error;
    }
  })();

  levelPreparationPromises.set(gameContentId, loadTask);
  return loadTask;
}

/**
 * Silently lazy-loads the next level (`current_progress + 1`) in the background
 * after the current level finishes loading and enters gameplay.
 */
export function lazyLoadNextLevelInBackground(
  courseData: CourseData,
  setCourseData: (course: CourseData) => void
): void {
  const nextIndex = courseData.current_progress + 1;
  const nextContentId = courseData.game_content_ids?.[nextIndex];
  if (typeof nextContentId !== 'number' || nextContentId <= 0) {
    return;
  }

  if (fullyPreparedLevelIds.has(nextContentId) || levelPreparationPromises.has(nextContentId)) {
    return;
  }

  console.log(`[CallbackHelper] Background lazy-loading next level (game_content_id: ${nextContentId})`);
  void ensureLevelLoadedAndPreloaded(nextContentId, courseData, setCourseData).catch((err) => {
    console.warn(
      `[CallbackHelper] Background lazy-load for game_content_id=${nextContentId} encountered an error (will retry when level loads):`,
      err
    );
  });
}

/* ========================================================================= */
/* GROUP 4: SESSION & LEVEL PREPARATION (PREPARING -> HINTING)               */
/* ========================================================================= */

/**
 * Manages the Preparing state on game start/resume:
 * - Enters `Preparing` state
 * - Displays `UniversalLoadingPanel` while awaiting `startNewGame()` or `resumeGame()` from backend
 * - Fetches Level 1 (`GET /api/v1/games/content/{id}`), generates missing TTS audio if needed, and preloads audio
 * - Closes `UniversalLoadingPanel`, transitions `Preparing` -> `Hinting` (`onDataReceived()`), starts hint sequence,
 *   and triggers background lazy-loading for Level 2.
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
  clearLevelPreparationCache();
  triggerPrepare();

  let response: GameStartResponse | null = null;
  let nextCourseData: CourseData | null = null;
  let hydratedFirstLevel: GameContent | null = null;

  await runUniversalLoading({
    title: mode === 'resume' ? 'Resuming Mission...' : 'Preparing Mission...',
    subtitle:
      mode === 'resume'
        ? 'Loading saved game progress from therapy server...'
        : 'Setting up speech challenges & checking cloud audio...',
    mascotIcon: '🐿️',
    enableSound: false,
    checkpoints: [
      { label: 'Connecting to therapy server...', percent: 35, icon: 'cloud_sync' },
      { label: 'Loading level & generating speech audio...', percent: 80, icon: 'record_voice_over' },
      { label: 'Mission ready!', percent: 100, icon: 'check_circle' }
    ],
    task: async (progressNext) => {
      let step2Triggered = false;
      const advanceToLevelLoadStep = () => {
        if (!step2Triggered) {
          step2Triggered = true;
          progressNext();
        }
      };

      // Step 1: Connect and fetch session data (game_content_ids[])
      response = await fetchSession(advanceToLevelLoadStep);
      advanceToLevelLoadStep();

      if (!response) return;

      nextCourseData = CourseData.fromGameStartResponse(response);
      setCourseData(nextCourseData);

      // Step 2: Fetch Level 1 content, generate missing Gemini TTS audio if any URL is null, and preload audio
      const firstLevelId =
        response.game_content_ids?.[0] ?? nextCourseData.game_content_ids?.[0];

      if (typeof firstLevelId === 'number' && firstLevelId > 0) {
        hydratedFirstLevel = await ensureLevelLoadedAndPreloaded(
          firstLevelId,
          nextCourseData,
          setCourseData
        );
      }

      // Step 3: Mission ready!
      progressNext();
    }
  });

  // Discard stale responses if a newer preparation session was initiated
  if (preparingSessionIdRef.current !== sessionId || !response || !nextCourseData) return;

  const firstLevel =
    hydratedFirstLevel ?? (nextCourseData as CourseData).getCurrentLevel();

  if (firstLevel && firstLevel.id !== 0) {
    lastLoadedLevelIdRef.current = firstLevel.id;
    setAttemptsCount((firstLevel.tried_attempts ?? 0) > 0 ? firstLevel.tried_attempts : 0);
    // From Preparing: Auto change to Hinting when level data & audio are ready
    onDataReceived();
    startHintSequence(firstLevel);

    // Kick off non-blocking background lazy-load for the second level (game_content_ids[1])
    lazyLoadNextLevelInBackground(nextCourseData, setCourseData);
  }
}

/* ========================================================================= */
/* GROUP 5: LEVEL FLOW & NAVIGATION CALLBACKS                                */
/* ========================================================================= */

/**
 * Helper to load a target level during level transition (`Next Level` or `Skip Level`).
 * If the level was already lazy-loaded in the background, resolves immediately;
 * otherwise displays `UniversalLoadingPanel` until GET content + TTS generation + audio preload complete.
 */
async function loadTargetLevelForTransition(
  targetLevelId: number,
  courseData: CourseData,
  setCourseData: (course: CourseData) => void
): Promise<GameContent> {
  if (fullyPreparedLevelIds.has(targetLevelId)) {
    return ensureLevelLoadedAndPreloaded(targetLevelId, courseData, setCourseData);
  }

  let loadedLevel: GameContent = courseData.getCurrentLevel();

  await runUniversalLoading({
    title: 'Loading Next Level...',
    subtitle: 'Preparing sound cards and speech audio...',
    mascotIcon: '🐿️',
    enableSound: false,
    checkpoints: [
      { label: 'Fetching level content...', percent: 40, icon: 'cloud_sync' },
      { label: 'Generating & preloading speech audio...', percent: 85, icon: 'record_voice_over' },
      { label: 'Level ready!', percent: 100, icon: 'check_circle' }
    ],
    task: async (progressNext) => {
      let step2Triggered = false;
      loadedLevel = await ensureLevelLoadedAndPreloaded(
        targetLevelId,
        courseData,
        setCourseData,
        (step) => {
          if (step === 'content_fetched' && !step2Triggered) {
            step2Triggered = true;
            progressNext();
          }
        }
      );
      if (!step2Triggered) {
        progressNext();
      }
      progressNext();
    }
  });

  return loadedLevel;
}

/**
 * Handles progressing to the next level or course completion overlay with flying stars.
 * Transitions `Evaluating` -> `Preparing` -> `Hinting` and triggers background lazy-load for the following level.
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
    onDataReceived,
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
    // Advance to next level and transition state machine to Preparing
    courseData.advance();
    const nextLevelStub = courseData.getCurrentLevel();
    const isRetriedSkippedLevel = courseData.retriedLevelIds.has(nextLevelStub.id);

    triggerNextLevel();

    let hydratedNextLevel = nextLevelStub;
    if (nextLevelStub.id > 0) {
      try {
        hydratedNextLevel = await loadTargetLevelForTransition(
          nextLevelStub.id,
          courseData,
          setCourseData
        );
      } catch (err) {
        console.error(`[CallbackHelper] Failed to load level id=${nextLevelStub.id}:`, err);
      }
    }

    lastLoadedLevelIdRef.current = hydratedNextLevel.id;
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
        : (hydratedNextLevel.tried_attempts ?? 0) > 0
        ? hydratedNextLevel.tried_attempts
        : 0
    );

    // Transition Preparing -> Hinting once level data & audio are ready
    onDataReceived();
    startHintSequence(hydratedNextLevel);

    // Lazy-load the subsequent level (N + 1) in the background
    lazyLoadNextLevelInBackground(courseData, setCourseData);
  }
}

/**
 * Handles skipping current level to the next level.
 * Transitions `Idle` / `Evaluating` -> `Preparing` -> `Hinting` and triggers background lazy-load for the following level.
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
    onDataReceived,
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
  const nextLevelStub = courseData.getCurrentLevel();
  const isRetriedSkippedLevel = courseData.retriedLevelIds.has(nextLevelStub.id);

  triggerSkip();

  let hydratedNextLevel = nextLevelStub;
  if (nextLevelStub.id > 0) {
    try {
      hydratedNextLevel = await loadTargetLevelForTransition(
        nextLevelStub.id,
        courseData,
        setCourseData
      );
    } catch (err) {
      console.error(`[CallbackHelper] Failed to load level id=${nextLevelStub.id} on skip:`, err);
    }
  }

  lastLoadedLevelIdRef.current = hydratedNextLevel.id;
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
      : (hydratedNextLevel.tried_attempts ?? 0) > 0
      ? hydratedNextLevel.tried_attempts
      : 0
  );

  // Transition Preparing -> Hinting once level data & audio are ready
  onDataReceived();
  startHintSequence(hydratedNextLevel);

  // Lazy-load the subsequent level (N + 1) in the background
  lazyLoadNextLevelInBackground(courseData, setCourseData);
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
