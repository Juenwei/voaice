/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CourseData, GameContent } from '../types/GameModels';
import type { SpeechEvaluationOption, RecordingPeriodOption } from '../components/ingame_components/sub_components/DeveloperFeature';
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
  answer: string;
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

export interface MicrophoneTeardownParams {
  animFrameRef: ReturnType<typeof React.useRef<number | null>>;
  mediaStreamRef: ReturnType<typeof React.useRef<MediaStream | null>>;
  audioContextRef: ReturnType<typeof React.useRef<AudioContext | null>>;
  recordingTimerRef: ReturnType<typeof React.useRef<ReturnType<typeof setInterval> | null>>;
  simIntervalRef: ReturnType<typeof React.useRef<ReturnType<typeof setInterval> | null>>;
  setMicAudioLevel: (level: number) => void;
}

export interface StartAudioAnalysisParams {
  stream: MediaStream;
  sessionId: number;
  effectiveDuration: number;
  recordingSessionIdRef: ReturnType<typeof React.useRef<number>>;
  isFinishingRecordingRef: ReturnType<typeof React.useRef<boolean>>;
  silenceTimerRef: ReturnType<typeof React.useRef<number>>;
  animFrameRef: ReturnType<typeof React.useRef<number | null>>;
  audioContextRef: ReturnType<typeof React.useRef<AudioContext | null>>;
  analyserRef: ReturnType<typeof React.useRef<AnalyserNode | null>>;
  setMicAudioLevel: (level: number) => void;
  onFinishRecording: () => void;
}

export interface SimulationFallbackParams {
  sessionId: number;
  recordingSessionIdRef: ReturnType<typeof React.useRef<number>>;
  isFinishingRecordingRef: ReturnType<typeof React.useRef<boolean>>;
  simIntervalRef: ReturnType<typeof React.useRef<ReturnType<typeof setInterval> | null>>;
  setMicAudioLevel: (level: number) => void;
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
  courseData: CourseData;
  setOverlayState: (state: OverlayState) => void;
  lastLoadedLevelIdRef: ReturnType<typeof React.useRef<number | null>>;
  setCourseData: (course: CourseData) => void;
  setAttemptsCount: (attempts: number) => void;
  triggerNextLevel: () => void;
  prepareAndLoadLevel: (level: GameContent) => void;
}

/* ========================================================================= */
/* GROUP 1: EVALUATION & TIMING HELPERS                                      */
/* ========================================================================= */

/**
 * Calculates effective recording duration in seconds based on Developer Feature setting.
 */
export function calculateEffectiveRecordingTime(
  recordingPeriod: RecordingPeriodOption,
  defaultMaxTime: number
): number {
  if (recordingPeriod === '1s') return 1;
  if (recordingPeriod === '3s') return 3;
  return defaultMaxTime;
}

/**
 * Computes pass/fail speech assessment based on Developer Feature speech evaluation settings.
 */
export function evaluateSpeechScore(speechEvaluation: SpeechEvaluationOption): boolean {
  if (speechEvaluation === 'always_right') return true;
  if (speechEvaluation === 'always_wrong') return false;
  // Default: Alternates or evaluates simulated score >= 60%
  const simulatedScore = Math.random() > 0.35 ? 85 : 45;
  return simulatedScore >= 60;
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
    answer,
    clearHintTimer,
    setIsKaraokeHighlighted,
    isPlayingSpeechRef,
    onHintFinished
  } = params;

  clearHintTimer();
  if (isPlayingSpeechRef.current) return;
  isPlayingSpeechRef.current = true;

  // Speak target answer with yellow karaoke highlight
  setIsKaraokeHighlighted(true);
  speakTherapyWord(answer, () => {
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

  // If video_link is undefined, ItemSplashCard calls onVideoComplete directly
  if (!level.video_link) {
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
/* GROUP 3: AUDIO & MICROPHONE LIFECYCLE CALLBACKS                           */
/* ========================================================================= */

/**
 * Stops and tears down active Web Audio analyzers, media streams, and timers.
 */
export function stopMicrophoneHelper(params: MicrophoneTeardownParams): void {
  const {
    animFrameRef,
    mediaStreamRef,
    audioContextRef,
    recordingTimerRef,
    simIntervalRef,
    setMicAudioLevel
  } = params;

  if (animFrameRef.current) {
    cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = null;
  }
  if (mediaStreamRef.current) {
    mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  }
  if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
    audioContextRef.current.close().catch(() => {});
    audioContextRef.current = null;
  }
  if (recordingTimerRef.current) {
    clearInterval(recordingTimerRef.current);
    recordingTimerRef.current = null;
  }
  if (simIntervalRef.current) {
    clearInterval(simIntervalRef.current);
    simIntervalRef.current = null;
  }
  setMicAudioLevel(0);
}

/**
 * Initializes Web Audio API AnalyserNode, calculates normalized volume, and monitors VAD silence.
 */
export function startMicrophoneAudioAnalysis(params: StartAudioAnalysisParams): void {
  const {
    stream,
    sessionId,
    effectiveDuration,
    recordingSessionIdRef,
    isFinishingRecordingRef,
    silenceTimerRef,
    animFrameRef,
    audioContextRef,
    analyserRef,
    setMicAudioLevel,
    onFinishRecording
  } = params;

  const AudioCtxClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtxClass();
  audioContextRef.current = ctx;

  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  analyserRef.current = analyser;

  const source = ctx.createMediaStreamSource(stream);
  source.connect(analyser);

  const dataArray = new Uint8Array(analyser.frequencyBinCount);

  const updateAudio = () => {
    if (recordingSessionIdRef.current !== sessionId || isFinishingRecordingRef.current) return;
    if (!analyserRef.current) return;
    analyserRef.current.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const avg = sum / dataArray.length;
    const normalized = Math.min(1, avg / 128);
    setMicAudioLevel(normalized);

    // Voice Activity Detection (VAD) silence counter
    if (normalized < 0.08) {
      silenceTimerRef.current = (silenceTimerRef.current ?? 0) + 0.016;
    } else {
      silenceTimerRef.current = 0;
    }

    // Auto-stop if 3.0 consecutive seconds of silence detected (or silence exceeds duration)
    if ((silenceTimerRef.current ?? 0) >= Math.min(3.0, effectiveDuration)) {
      onFinishRecording();
      return;
    }

    animFrameRef.current = requestAnimationFrame(updateAudio);
  };

  animFrameRef.current = requestAnimationFrame(updateAudio);
}

/**
 * Graceful fallback audio simulation when browser microphone is blocked or unavailable.
 */
export function startMicrophoneSimulationFallback(params: SimulationFallbackParams): void {
  const {
    sessionId,
    recordingSessionIdRef,
    isFinishingRecordingRef,
    simIntervalRef,
    setMicAudioLevel
  } = params;

  let tick = 0;
  simIntervalRef.current = setInterval(() => {
    if (recordingSessionIdRef.current !== sessionId || isFinishingRecordingRef.current) return;
    tick++;
    const simulatedLevel = 0.2 + Math.abs(Math.sin(tick * 0.4)) * 0.6;
    setMicAudioLevel(simulatedLevel);
  }, 100);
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
    subtitle: `Fetching speech challenges for "${level.answer}"`,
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
    setCourseData(new CourseData([...courseData.levels], courseData.current_progress));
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
  setCourseData(new CourseData([...courseData.levels], courseData.current_progress));
  setAttemptsCount(0);
  // From Idle: User Trigger "Skip" -> transitions to Preparing
  triggerSkip();
  prepareAndLoadLevel(nextLevel);
}

/**
 * Handles restarting course from the beginning and resetting progress.
 */
export function executeBackToDashboardHelper(params: BackToDashboardFlowParams): void {
  const {
    courseData,
    setOverlayState,
    lastLoadedLevelIdRef,
    setCourseData,
    setAttemptsCount,
    triggerNextLevel,
    prepareAndLoadLevel
  } = params;

  setOverlayState('none');
  courseData.reset();
  const firstLevel = courseData.levels[0];
  lastLoadedLevelIdRef.current = firstLevel.id;
  setCourseData(new CourseData([...courseData.levels], 0));
  setAttemptsCount(0);
  triggerNextLevel();
  prepareAndLoadLevel(firstLevel);
}
