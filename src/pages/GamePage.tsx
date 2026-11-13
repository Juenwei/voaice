/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

/* ========================================================================= */
/* 1. CONTEXT, SERVICES & SINGLETONS                                         */
/* ========================================================================= */
import { useChild } from '../context/ChildContext';
import { gameManager, useGameManager } from '../services/gameManager';
import {
  useGameRulesConfig,
  type HintModeOption
} from '../services/gameRulesConfig';
import {
  resumeGame,
  startNewGame,
  GameCompletionError
} from '../services/gameApi';

/* ========================================================================= */
/* 2. DOMAIN TYPES & SCHEMAS                                                 */
/* ========================================================================= */
import {
  GameContent,
  hasAnySodaMistakeSelected,
  type GameStartRequest,
  type GameStartResponse,
  type GameCompletionResponse,
  type PatchableGameContentStatus,
  type WordEvaluationInput
} from '../types/GameModels';
import type { GeneratedGameContent } from '../services/activityApi';

/* ========================================================================= */
/* 3. STATE MACHINE                                                          */
/* ========================================================================= */
import { useGameStateMachine } from '../utils/GameStateMachine';

/* ========================================================================= */
/* 4. UTILS & HELPERS                                                        */
/* ========================================================================= */
import { audioPreloadManager } from '../utils/AudioPreloadManager';
import { calculateEffectiveRecordingTime } from '../utils/EvaluationRules';
import { ttsConnector } from '../utils/TtsConnector';
import { voiceRecognitionConnector } from '../utils/VoiceRecognitionConnector';
import {
  stopMicrophoneHelper,
  startMicrophoneRecordingHelper
} from '../utils/MicrophoneHelper';
import {
  type OverlayState,
  type TimerHandle,
  executeVideoCompleteHelper,
  executeStartHintSequence,
  executeSkipHintHelper,
  executeSessionPreparationLoading,
  executeNextLevelHelper,
  executeSkipLevelHelper,
  executeBackToDashboardHelper
} from '../utils/CallbackHelper';

/* ========================================================================= */
/* 5. VISUAL STAGE COMPONENTS                                                */
/* ========================================================================= */
import { HeaderBar } from '../components/ingame_components/HeaderBar';
import { ItemSplashCard } from '../components/ingame_components/ItemSplashCard';
import { SentenceBoard } from '../components/ingame_components/SentenceBoard';
import { SyllablesBoard } from '../components/ingame_components/SyllablesBoard';
import { BottomActionBar } from '../components/ingame_components/BottomActionBar';

/* ========================================================================= */
/* 6. VISUAL OVERLAYS                                                        */
/* ========================================================================= */
import { LevelResultOverlay } from '../components/ingame_components/overlays/LevelResultOverlay';
import { PauseOverlay } from '../components/ingame_components/overlays/PauseOverlay';
import { CourseCompletionOverlay } from '../components/ingame_components/overlays/CourseCompletionOverlay';

/* ========================================================================= */
/* 7. SUB-COMPONENTS & FEEDBACK MODALS                                       */
/* ========================================================================= */
import { DeveloperFeature } from '../components/ingame_components/sub_components/DeveloperFeature';
import { FlyingStarsOverlay } from '../components/ingame_components/sub_components/FlyingStarsAnimation';
import {
  UniversalLoadingPanel,
  runUniversalLoading
} from '../components/ingame_components/sub_components/UniversalLoadingPanel';

/* ========================================================================= */
/* TYPES & ROUTE STATE HELPERS                                               */
/* ========================================================================= */
interface InGameLocationState {
  mode?: 'start' | 'resume';
  game_id?: number;
  ref_game_id?: number;
  child_id?: number;
  ref_category?: number;
  generated_content?: GeneratedGameContent[];
  initialSessionResponse?: GameStartResponse;
}

function parseNonNegativeInt(raw: string | number | null | undefined, fallback: number): number {
  if (raw === null || raw === undefined || raw === '') {
    return fallback;
  }
  const num = Number(raw);
  return Number.isInteger(num) && num >= 0 ? num : fallback;
}

export default function InGame() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { selectedChild, children: childList, setSelectedChild } = useChild();

  /* ----------------------------------------------------------------------- */
  /* SECTION 1: Active Child Resolution                                      */
  /* ----------------------------------------------------------------------- */
  const locationState = location.state as InGameLocationState | null;
  const stateChildId = locationState?.child_id ?? searchParams.get('child_id');
  const savedChildId = typeof window !== 'undefined' ? localStorage.getItem('voaice_active_child') : null;

  const activeChild =
    selectedChild ??
    (stateChildId != null && stateChildId !== ''
      ? childList.find((c) => String(c.id) === String(stateChildId))
      : undefined) ??
    (savedChildId != null && savedChildId !== ''
      ? childList.find((c) => String(c.id) === String(savedChildId))
      : undefined) ??
    childList[0] ??
    null;

  /* ----------------------------------------------------------------------- */
  /* SECTION 2: GameManager & GameRulesConfig Singletons                     */
  /* ----------------------------------------------------------------------- */
  const {
    courseData,
    currentLevel,
    childUser,
    mascotData,
    attemptsCount,
    earnedStars,
    completionData,
    isStartingSession,
    apiError,
    setCourseData,
    setAttemptsCount,
    setEarnedStars,
    setIsStartingSession,
    setApiError,
    syncActiveChild,
    recordLevelSodaMistake,
    submitLevelResult,
    recordGameCompletion,
    syncLevelFromServerEvaluation,
    cleanUpAndReset
  } = useGameManager();

  const {
    speechEvaluation,
    sodaMistakes,
    recordingPeriod,
    boardMode: boardModeSetting,
    hintMode,
    ttsConnectorType,
    voiceConnectorType,
    setSpeechEvaluation,
    setSodaMistakes,
    setRecordingPeriod,
    setBoardMode: setBoardModeSetting,
    setHintMode,
    setTtsConnectorType,
    setVoiceConnectorType
  } = useGameRulesConfig();

  // Sync active child profile to GameManager whenever it is resolved or changes
  useEffect(() => {
    syncActiveChild(activeChild);
  }, [activeChild, syncActiveChild]);

  // After PATCH /children/{id}/stars succeeds, push the server's accumulated_stars total into
  // ChildContext so Dashboard/Profile show it. The in-game header keeps its own animated count
  // (syncActiveChild only resets ChildUser when the child id changes).
  const activeChildRef = useRef(activeChild);
  useEffect(() => {
    activeChildRef.current = activeChild;
  }, [activeChild]);

  useEffect(() => {
    return gameManager.onChildStarsSynced((childId, accumulatedStars) => {
      const current = activeChildRef.current;
      if (!current || String(current.id) !== String(childId)) return;
      if (current.starsEarned === accumulatedStars) return;
      setSelectedChild({ ...current, starsEarned: accumulatedStars });
    });
  }, [setSelectedChild]);

  /* ----------------------------------------------------------------------- */
  /* SECTION 3: State Machine & Visual UI States                             */
  /* ----------------------------------------------------------------------- */
  const {
    gameState,
    triggerPrepare,
    onDataReceived,
    onHintFinished,
    triggerRecord,
    triggerHint,
    triggerSkip,
    onRecordingFinished,
    triggerTryAgain,
    triggerNextLevel
  } = useGameStateMachine('Preparing');

  const [overlayState, setOverlayState] = useState<OverlayState>('none');
  const [isKaraokeHighlighted, setIsKaraokeHighlighted] = useState<boolean>(false);
  const [starBounce, setStarBounce] = useState<boolean>(false);

  const hintModeRef = useRef<HintModeOption>(hintMode);
  useEffect(() => {
    hintModeRef.current = hintMode;
  }, [hintMode]);

  // Board layout mode: multi-word level uses SentenceBoard, single-word level uses SyllablesBoard
  const isMultiWordLevel = currentLevel.sentence.trim().split(/\s+/).filter(Boolean).length > 1;
  const effectiveBoardMode =
    boardModeSetting === 'auto'
      ? (isMultiWordLevel ? 'sentence' : 'syllables')
      : boardModeSetting;

  const getEffectiveRecordingTime = useCallback(() => {
    return calculateEffectiveRecordingTime(recordingPeriod, currentLevel.max_time_answer);
  }, [recordingPeriod, currentLevel.max_time_answer]);

  /* ----------------------------------------------------------------------- */
  /* SECTION 4: Audio, Timers & Concurrency Refs                             */
  /* ----------------------------------------------------------------------- */
  const [timeRemaining, setTimeRemaining] = useState<number>(() => {
    return calculateEffectiveRecordingTime(recordingPeriod, currentLevel.max_time_answer);
  });
  const [micAudioLevel, setMicAudioLevel] = useState<number>(0);
  const [hintProgress, setHintProgress] = useState<number>(0);
  const [hintTimeElapsed, setHintTimeElapsed] = useState<number>(0);

  // Audio capture & analysis refs
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const recordedAudioBlobRef = useRef<Blob | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<TimerHandle | null>(null);
  const simIntervalRef = useRef<TimerHandle | null>(null);
  const silenceTimerRef = useRef<number>(0);
  const hintIntervalRef = useRef<TimerHandle | null>(null);
  const isPlayingSpeechRef = useRef<boolean>(false);

  // Session & level concurrency refs
  const recordingSessionIdRef = useRef<number>(0);
  const isFinishingRecordingRef = useRef<boolean>(false);
  const preparingSessionIdRef = useRef<number>(0);
  const lastLoadedLevelIdRef = useRef<number | null>(null);
  const currentLevelSentenceRef = useRef<string>(currentLevel.sentence);
  const resolvedLevelAudioUrl =
    currentLevel.sentence_audio_url ??
    (currentLevel.words?.length === 1 ? (currentLevel.words[0]?.audio_url ?? null) : null);
  const currentLevelAudioUrlRef = useRef<string | null>(resolvedLevelAudioUrl);
  const attemptsCountRef = useRef<number>(attemptsCount);

  useEffect(() => {
    currentLevelSentenceRef.current = currentLevel.sentence;
    currentLevelAudioUrlRef.current = resolvedLevelAudioUrl;
  }, [currentLevel.sentence, resolvedLevelAudioUrl]);

  useEffect(() => {
    attemptsCountRef.current = attemptsCount;
  }, [attemptsCount]);

  /* ----------------------------------------------------------------------- */
  /* SECTION 5: Lifecycle & Preload Effects                                  */
  /* ----------------------------------------------------------------------- */

  // Preload S3 level audio whenever active level changes
  useEffect(() => {
    if (currentLevel && currentLevel.id !== 0) {
      void audioPreloadManager.preloadLevelAudio(currentLevel);
    }
  }, [currentLevel]);

  const stopMicrophone = useCallback(() => {
    stopMicrophoneHelper({
      animFrameRef,
      mediaStreamRef,
      mediaRecorderRef,
      audioContextRef,
      recordingTimerRef,
      simIntervalRef,
      setMicAudioLevel
    });
  }, []);

  const clearHintTimer = useCallback(() => {
    if (hintIntervalRef.current) {
      clearInterval(hintIntervalRef.current);
      hintIntervalRef.current = null;
    }
  }, []);

  // Teardown microphone and timers when unmounting
  useEffect(() => {
    return () => {
      stopMicrophone();
      clearHintTimer();
    };
  }, [stopMicrophone, clearHintTimer]);

  /* ----------------------------------------------------------------------- */
  /* SECTION 6: Hinting & Clinical Video Demonstration Flow                  */
  /* ----------------------------------------------------------------------- */
  const handleVideoComplete = useCallback(() => {
    executeVideoCompleteHelper({
      sentence: currentLevelSentenceRef.current,
      audioUrl: currentLevelAudioUrlRef.current,
      clearHintTimer,
      setIsKaraokeHighlighted,
      isPlayingSpeechRef,
      onHintFinished
    });
  }, [clearHintTimer, onHintFinished]);

  const handleSkipCurrentHint = useCallback(() => {
    executeSkipHintHelper({
      clearHintTimer,
      setIsKaraokeHighlighted,
      isPlayingSpeechRef,
      setHintProgress,
      setHintTimeElapsed,
      onHintFinished
    });
  }, [clearHintTimer, onHintFinished]);

  const handleHintModeChange = useCallback(
    (mode: HintModeOption) => {
      setHintMode(mode);
      hintModeRef.current = mode;
      if (mode === 'skip' && gameState === 'Hinting') {
        handleSkipCurrentHint();
      }
    },
    [gameState, handleSkipCurrentHint, setHintMode]
  );

  const startHintSequence = useCallback(
    (level: GameContent) => {
      currentLevelSentenceRef.current = level.sentence;
      currentLevelAudioUrlRef.current =
        level.sentence_audio_url ??
        (level.words?.length === 1 ? (level.words[0]?.audio_url ?? null) : null);
      executeStartHintSequence({
        level,
        skipHint: hintModeRef.current === 'skip',
        clearHintTimer,
        stopMicrophone,
        setHintProgress,
        setHintTimeElapsed,
        hintIntervalRef,
        onVideoComplete: handleVideoComplete,
        onHintFinished
      });
    },
    [clearHintTimer, stopMicrophone, handleVideoComplete, onHintFinished]
  );

  const handleTriggerHint = () => {
    triggerHint();
    startHintSequence(currentLevel);
  };

  /* ----------------------------------------------------------------------- */
  /* SECTION 7: Session Initialization Flow                                  */
  /* ----------------------------------------------------------------------- */
  const resolveSessionLaunchConfig = useCallback(():
    | {
        mode: 'start';
        payload: GameStartRequest;
        initialSessionResponse?: GameStartResponse;
      }
    | {
        mode: 'resume';
        gameId: number;
        initialSessionResponse?: GameStartResponse;
      } => {
    const rawWindowParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

    const queryMode = searchParams.get('mode') ?? rawWindowParams?.get('mode');
    const rawGameId =
      searchParams.get('game_id') ??
      rawWindowParams?.get('game_id') ??
      locationState?.game_id;
    const rawRefGameId =
      searchParams.get('ref_game_id') ??
      rawWindowParams?.get('ref_game_id') ??
      locationState?.ref_game_id;

    const hasResumeGameIdOnly =
      rawGameId !== null &&
      rawGameId !== undefined &&
      (rawRefGameId === null || rawRefGameId === undefined);

    const mode: 'start' | 'resume' =
      queryMode === 'resume' || locationState?.mode === 'resume' || hasResumeGameIdOnly
        ? 'resume'
        : 'start';

    if (mode === 'resume') {
      const gameId = parseNonNegativeInt(rawGameId, 1);
      return {
        mode: 'resume',
        gameId,
        initialSessionResponse: locationState?.initialSessionResponse
      };
    }

    const refGameId = parseNonNegativeInt(rawRefGameId, 1);
    const childId = parseNonNegativeInt(
      searchParams.get('child_id') ??
        rawWindowParams?.get('child_id') ??
        locationState?.child_id ??
        (activeChild?.id ? Number(activeChild.id) : undefined) ??
        (savedChildId ? Number(savedChildId) : undefined),
      childUser.id > 0 ? childUser.id : 1
    );
    const refCategory = parseNonNegativeInt(
      searchParams.get('ref_category') ??
        rawWindowParams?.get('ref_category') ??
        locationState?.ref_category,
      1
    );

    return {
      mode: 'start',
      payload: {
        ref_game_id: refGameId,
        child_id: childId,
        ref_category: refCategory,
        generated_content: locationState?.generated_content ?? []
      },
      initialSessionResponse: locationState?.initialSessionResponse
    };
  }, [locationState, searchParams, childUser.id, activeChild, savedChildId]);

  const initializeGameSession = useCallback(async () => {
    setIsStartingSession(true);
    setApiError(null);
    const sessionId = ++preparingSessionIdRef.current;

    try {
      const launchConfig = resolveSessionLaunchConfig();
      await executeSessionPreparationLoading({
        mode: launchConfig.mode,
        fetchSession: async (onSessionFetched) => {
          const response =
            launchConfig.initialSessionResponse ??
            (launchConfig.mode === 'resume'
              ? await resumeGame(launchConfig.gameId)
              : await startNewGame(launchConfig.payload));

          onSessionFetched?.();

          const firstLevelId = response.game_content_ids?.[0];
          const firstContent =
            response.progress?.contents?.find((c) => c.id === firstLevelId) ??
            response.progress?.contents?.[0];

          if (firstContent) {
            await audioPreloadManager.preloadLevelAudio(firstContent);
          }

          return response;
        },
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
      });
    } catch (err: unknown) {
      console.error('[GamePage] Exception while loading game session:', err);
      const message = err instanceof Error ? err.message : 'Failed to start game session.';
      setApiError(message);
    } finally {
      setIsStartingSession(false);
    }
  }, [
    resolveSessionLaunchConfig,
    clearHintTimer,
    stopMicrophone,
    triggerPrepare,
    onDataReceived,
    startHintSequence,
    setIsStartingSession,
    setApiError,
    setCourseData,
    setAttemptsCount
  ]);

  const hasInitializedRef = useRef<boolean>(false);

  // Auto-initialize game session once on mount
  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      void initializeGameSession();
    }
  }, [initializeGameSession]);

  /* ----------------------------------------------------------------------- */
  /* SECTION 8: Recording, Evaluation & Backend Mutation Flow                */
  /* ----------------------------------------------------------------------- */
  const handleRecordGameCompletion = useCallback(
    async (gameId: number): Promise<GameCompletionResponse | null> => {
      try {
        let recordedCompletion: GameCompletionResponse | null = null;
        await runUniversalLoading({
          title: 'Calculating Final Results...',
          subtitle: 'Finalizing your speech quest session...',
          mascotIcon: '🏆',
          enableSound: true,
          checkpoints: [
            {
              label: 'Calculating overall scores & SODA metrics...',
              percent: 60,
              icon: 'auto_awesome'
            },
            {
              label: 'Victory unlocked!',
              percent: 100,
              icon: 'military_tech'
            }
          ],
          task: async (progressNext) => {
            progressNext();
            try {
              recordedCompletion = await recordGameCompletion(gameId);
            } catch (err: unknown) {
              if (err instanceof GameCompletionError && err.isConflict) {
                console.warn(
                  `[GamePage] Game completion already exists or conflict for game_id=${gameId}:`,
                  err.message
                );
              } else {
                console.error('[GamePage] Error creating game completion record:', err);
              }
            }
            progressNext();
          }
        });
        return recordedCompletion;
      } catch (err) {
        console.warn('[GamePage] Encountered error during game completion loading modal:', err);
        return null;
      }
    },
    [recordGameCompletion]
  );

  const submitLevelResultToBackend = useCallback(
    async (
      status: PatchableGameContentStatus,
      customWords?: WordEvaluationInput[]
    ) => {
      if (!currentLevel || currentLevel.id === 0) {
        return null;
      }

      setApiError(null);
      const effectiveAttempts =
        status === 'skipped'
          ? Math.max(
              3,
              Math.min(5, attemptsCountRef.current || currentLevel.tried_attempts || 3)
            )
          : Math.max(1, Math.min(5, attemptsCountRef.current || 1));

      try {
        if (status === 'incomplete') {
          return await submitLevelResult({
            status: 'incomplete',
            effectiveAttempts,
            customWords,
            voiceConnectorType
          });
        }

        let updatedContent = null;
        await runUniversalLoading({
          title: status === 'completed' ? 'Saving Mission Result...' : 'Skipping Level...',
          subtitle:
            status === 'completed'
              ? `Recording evaluation score for "${currentLevel.sentence}"...`
              : `Updating progress for "${currentLevel.sentence}"...`,
          mascotIcon: status === 'completed' ? '⭐' : '⏭️',
          enableSound: false,
          checkpoints: [
            {
              label:
                status === 'completed'
                  ? 'Sending word SODA & PCC scores...'
                  : 'Sending skip status to server...',
              percent: 55,
              icon: 'cloud_upload'
            },
            { label: 'Progress saved!', percent: 100, icon: 'check_circle' }
          ],
          task: async (progressNext) => {
            progressNext();
            updatedContent = await submitLevelResult({
              status,
              effectiveAttempts,
              customWords,
              voiceConnectorType
            });
            progressNext();
          }
        });

        return updatedContent;
      } catch (err: unknown) {
        console.error('[GamePage] Exception while patching game content:', err);
        const message =
          err instanceof Error ? err.message : 'Failed to update level progress on server.';
        setApiError(message);
        throw err;
      }
    },
    [currentLevel, submitLevelResult, voiceConnectorType, setApiError]
  );

  const finishRecording = useCallback(async () => {
    setApiError(null);

    if (
      voiceConnectorType === 'localVoiceProcessing' &&
      speechEvaluation === 'always_wrong' &&
      hasAnySodaMistakeSelected(sodaMistakes)
    ) {
      recordLevelSodaMistake(sodaMistakes);
    }

    await voiceRecognitionConnector.processVoice({
      speechEvaluation,
      stopMicrophone,
      isFinishingRecordingRef,
      recordingSessionIdRef,
      recordedAudioBlobRef,
      onRecordingFinished,
      setOverlayState,
      onLevelCompleted: async () => {
        setEarnedStars(4);
        await submitLevelResultToBackend('completed');
      },
      onAttemptFailed: async () => {
        await submitLevelResultToBackend('incomplete');
      },
      onAutoSkipAtMaxAttempts: async () => {
        await submitLevelResultToBackend('skipped');
        await executeSkipLevelHelper({
          courseData: gameManager.getCourseData(),
          setOverlayState,
          stopMicrophone,
          clearHintTimer,
          setIsKaraokeHighlighted,
          lastLoadedLevelIdRef,
          setCourseData,
          setAttemptsCount,
          triggerSkip,
          startHintSequence,
          onGameCompleted: handleRecordGameCompletion
        });
      },
      onSubmissionFailed: () => {
        triggerTryAgain();
      },
      levelData: currentLevel,
      attemptsCount: Math.max(1, Math.min(5, attemptsCountRef.current)),
      onServerEvaluationSuccess: (evalResult) => {
        syncLevelFromServerEvaluation(evalResult, 'completed');
      },
      onServerEvaluationRetry: (evalResult) => {
        syncLevelFromServerEvaluation(evalResult, 'incomplete');
      },
      onServerError: (errorMessage) => {
        setApiError(errorMessage);
      }
    });
  }, [
    stopMicrophone,
    clearHintTimer,
    onRecordingFinished,
    speechEvaluation,
    voiceConnectorType,
    sodaMistakes,
    recordLevelSodaMistake,
    submitLevelResultToBackend,
    triggerTryAgain,
    triggerSkip,
    startHintSequence,
    handleRecordGameCompletion,
    currentLevel,
    syncLevelFromServerEvaluation,
    setCourseData,
    setAttemptsCount,
    setApiError,
    setEarnedStars
  ]);

  const startRecording = useCallback(async () => {
    await startMicrophoneRecordingHelper({
      effectiveDuration: getEffectiveRecordingTime(),
      clearHintTimer,
      stopMicrophone,
      setTimeRemaining,
      setAttemptsCount: (updater) => {
        setAttemptsCount((prev) => {
          const rawNext = typeof updater === 'function' ? updater(prev) : updater;
          const next = Math.max(0, Math.min(5, rawNext));
          attemptsCountRef.current = next;
          return next;
        });
      },
      setMicAudioLevel,
      onFinishRecording: finishRecording,
      recordingSessionIdRef,
      isFinishingRecordingRef,
      silenceTimerRef,
      recordingTimerRef,
      simIntervalRef,
      mediaStreamRef,
      mediaRecorderRef,
      recordedChunksRef,
      recordedAudioBlobRef,
      audioContextRef,
      analyserRef,
      animFrameRef
    });
  }, [clearHintTimer, stopMicrophone, getEffectiveRecordingTime, finishRecording, setAttemptsCount]);

  const handleMicClick = useCallback(() => {
    if (gameState === 'Idle') {
      triggerRecord();
      startRecording();
    } else if (gameState === 'Recording') {
      finishRecording();
    }
  }, [gameState, triggerRecord, startRecording, finishRecording]);

  /* ----------------------------------------------------------------------- */
  /* SECTION 9: Level Advancement, Overlays & Navigation Handlers            */
  /* ----------------------------------------------------------------------- */
  const handleTryAgain = () => {
    setOverlayState('none');
    triggerTryAgain();
  };

  const handleNextLevel = async () => {
    await executeNextLevelHelper({
      courseData: gameManager.getCourseData(),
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
      onGameCompleted: handleRecordGameCompletion,
      earnedStars
    });
  };

  const handleSkipLevel = async () => {
    try {
      await submitLevelResultToBackend('skipped');
    } catch {
      return;
    }

    await executeSkipLevelHelper({
      courseData: gameManager.getCourseData(),
      setOverlayState,
      stopMicrophone,
      clearHintTimer,
      setIsKaraokeHighlighted,
      lastLoadedLevelIdRef,
      setCourseData,
      setAttemptsCount,
      triggerSkip,
      startHintSequence,
      onGameCompleted: handleRecordGameCompletion
    });
  };

  const handlePause = () => {
    clearHintTimer();
    stopMicrophone();
    setOverlayState('flashcard_pause');
  };

  const handleResume = () => {
    setOverlayState('none');
    if (gameState === 'Hinting') {
      startHintSequence(currentLevel);
    }
  };

  const handleHome = () => {
    setOverlayState('none');
    setAttemptsCount(0);
    triggerTryAgain();
  };

  const handleBackToDashboard = async () => {
    await cleanUpAndReset();
    executeBackToDashboardHelper({
      setOverlayState,
      stopMicrophone,
      clearHintTimer,
      navigate
    });
  };

  /* ----------------------------------------------------------------------- */
  /* SECTION 10: Visual Stage Render                                         */
  /* ----------------------------------------------------------------------- */
  return (
    <main className="w-full h-screen min-h-screen max-h-screen flex flex-col justify-between p-3 sm:p-5 md:p-6 bg-gradient-to-b from-[#f8fcff] via-[#f4faff] to-[#eaf5fc] overflow-hidden select-none relative">
      {/* Decorative Ambient Glows */}
      <div className="absolute -top-24 -left-20 w-[420px] h-[420px] rounded-full bg-[#9defff]/20 blur-[100px] pointer-events-none" />
      <div className="absolute top-1/4 -right-24 w-[460px] h-[460px] rounded-full bg-[#ffddb8]/35 blur-[110px] pointer-events-none" />
      <div className="absolute -bottom-24 left-1/4 w-[400px] h-[400px] rounded-full bg-[#6ffbbe]/20 blur-[90px] pointer-events-none" />

      {/* 1. Top Header Bar */}
      <HeaderBar
        childUser={childUser}
        courseData={courseData}
        onPauseClick={handlePause}
        starBounce={starBounce}
      />

      {/* 2. API Error Alert Banner */}
      {apiError && (
        <div
          role="alert"
          className="relative z-30 w-[92%] max-w-[1180px] mx-auto mt-2 bg-rose-50 border-2 border-rose-200 text-rose-900 px-4 py-3 rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-col text-left">
            <span className="font-extrabold text-sm sm:text-base">
              Unable to load game session
            </span>
            <span className="text-xs sm:text-sm text-rose-700 font-medium">{apiError}</span>
          </div>
          <button
            type="button"
            disabled={isStartingSession}
            onClick={() => void initializeGameSession()}
            className="px-4 py-2 rounded-xl bg-[#006875] hover:bg-[#004f59] text-white font-bold text-xs sm:text-sm shadow transition-all cursor-pointer disabled:opacity-50"
          >
            {isStartingSession ? 'Retrying...' : 'Retry'}
          </button>
        </div>
      )}

      {/* 3. Central Two-Card Stage */}
      <section
        className={`relative z-10 w-[92%] flex-1 flex flex-col ${
          gameState === 'Hinting' ? 'justify-stretch' : 'justify-center'
        } gap-3 sm:gap-4 my-1.5 sm:my-2 mx-auto max-w-[1180px] min-h-0 transition-all duration-500 ease-in-out`}
      >
        <ItemSplashCard
          levelData={currentLevel}
          mascotData={mascotData}
          viewState={gameState}
          onVideoComplete={handleVideoComplete}
          onSkipVideo={handleSkipCurrentHint}
          hintProgress={hintProgress}
          hintTimeElapsed={hintTimeElapsed}
        />

        {effectiveBoardMode === 'sentence' ? (
          <SentenceBoard
            levelData={currentLevel}
            isKaraokeHighlighted={isKaraokeHighlighted}
            viewState={gameState}
            attemptsCount={attemptsCount}
          />
        ) : (
          <SyllablesBoard
            levelData={currentLevel}
            isKaraokeHighlighted={isKaraokeHighlighted}
            viewState={gameState}
            attemptsCount={attemptsCount}
          />
        )}
      </section>

      {/* 4. Bottom Action Bar */}
      <BottomActionBar
        viewState={gameState}
        attemptsCount={attemptsCount}
        maxTimeAnswer={getEffectiveRecordingTime()}
        timeRemaining={timeRemaining}
        micAudioLevel={micAudioLevel}
        onHintClick={handleTriggerHint}
        onMicClick={handleMicClick}
        onNextClick={handleSkipLevel}
        isEvaluating={gameState === 'Evaluating'}
        canSkip={courseData.isLevelRequeued(currentLevel.id)}
      />

      {/* 5. Overlay Modals */}
      {overlayState === 'flashcard_complete_menu' && (
        <LevelResultOverlay
          isPass={true}
          starCount={earnedStars}
          onButtonCallback={handleNextLevel}
          wordAnswer={currentLevel.sentence}
        />
      )}

      {overlayState === 'flashcard_retry' && (
        <LevelResultOverlay
          isPass={false}
          starCount={1}
          onButtonCallback={handleTryAgain}
          wordAnswer={currentLevel.sentence}
        />
      )}

      {overlayState === 'flashcard_pause' && (
        <PauseOverlay
          childName={childUser.name}
          onResume={handleResume}
          onHome={handleHome}
        />
      )}

      {overlayState === 'flashcard_course_completion' && (
        <CourseCompletionOverlay
          childName={childUser.name}
          totalLevels={courseData.levels.length}
          totalStars={childUser.progress_star_count}
          onBackToDashboard={handleBackToDashboard}
          completionData={completionData}
        />
      )}

      {/* 6. Developer Feature Controls Drawer */}
      <DeveloperFeature
        speechEvaluation={speechEvaluation}
        onSpeechEvaluationChange={setSpeechEvaluation}
        sodaMistakes={sodaMistakes}
        onSodaMistakesChange={setSodaMistakes}
        recordingPeriod={recordingPeriod}
        onRecordingPeriodChange={(period) => {
          setRecordingPeriod(period);
          if (gameState !== 'Recording') {
            const newTime =
              period === '1s' ? 1 : period === '3s' ? 3 : currentLevel.max_time_answer;
            setTimeRemaining(newTime);
          }
        }}
        boardMode={boardModeSetting}
        onBoardModeChange={setBoardModeSetting}
        hintMode={hintMode}
        onHintModeChange={handleHintModeChange}
        onSkipCurrentHint={handleSkipCurrentHint}
        currentGameState={gameState}
        ttsConnectorType={ttsConnectorType}
        onTtsConnectorChange={(option) => {
          ttsConnector.setConnector(option);
          setTtsConnectorType(option);
        }}
        voiceConnectorType={voiceConnectorType}
        onVoiceConnectorChange={(option) => {
          voiceRecognitionConnector.setConnector(option);
          setVoiceConnectorType(option);
        }}
      />

      {/* 7. Fullscreen Flying Stars Rewards Overlay */}
      <FlyingStarsOverlay />

      {/* 8. Universal Loading Panel Modal */}
      <UniversalLoadingPanel />
    </main>
  );
}
