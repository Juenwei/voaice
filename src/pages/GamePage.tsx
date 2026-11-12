import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { initialChildUser, initialMascotData } from '../data/game_mock/MockData';
import {
  ChildUser,
  CourseData,
  GameContent,
  MascotData,
  buildWordEvaluationInputsFromLevel,
  type GameContentData,
  type GameContentResponse,
  type GameStartRequest,
  type GameStartResponse,
  type GameCompletionResponse,
  type PatchableGameContentStatus,
  type ServerVoiceEvaluationResponse,
  type WordEvaluationInput
} from '../types/GameModels';
import type { GeneratedGameContent } from '../services/activityApi';
import {
  completeGameContentLevel,
  resumeGame,
  skipGameContentLevel,
  startNewGame,
  createGameCompletion,
  GameCompletionError
} from '../services/gameApi';
import { HeaderBar } from '../components/ingame_components/HeaderBar';
import { ItemSplashCard } from '../components/ingame_components/ItemSplashCard';
import { SyllablesBoard } from '../components/ingame_components/SyllablesBoard';
import { SentenceBoard } from '../components/ingame_components/SentenceBoard';
import { BottomActionBar } from '../components/ingame_components/BottomActionBar';
import {
  LevelResultOverlay,
  type StarCount
} from '../components/ingame_components/overlays/LevelResultOverlay';
import { PauseOverlay } from '../components/ingame_components/overlays/PauseOverlay';
import { CourseCompletionOverlay } from '../components/ingame_components/overlays/CourseCompletionOverlay';
import {
  DeveloperFeature,
  type SpeechEvaluationOption,
  type RecordingPeriodOption,
  type BoardModeOption,
  type HintModeOption
} from '../components/ingame_components/sub_components/DeveloperFeature';
import { type TTSConnectorType, ttsConnector } from '../utils/TtsConnector';
import { audioPreloadManager } from '../utils/AudioPreloadManager';
import {
  type VoiceRecognitionConnectorType,
  voiceRecognitionConnector
} from '../utils/VoiceRecognitionConnector';
import { FlyingStarsOverlay } from '../components/ingame_components/sub_components/FlyingStarsAnimation';
import {
  UniversalLoadingPanel,
  runUniversalLoading
} from '../components/ingame_components/sub_components/UniversalLoadingPanel';
import { useGameStateMachine } from '../utils/GameStateMachine';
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
import { calculateEffectiveRecordingTime } from '../utils/EvaluationRules';
import {
  stopMicrophoneHelper,
  startMicrophoneRecordingHelper
} from '../utils/MicrophoneHelper';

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

  // Course and user models (populated from FastAPI /api/games/start or /api/games/{game_id}/resume)
  const [courseData, setCourseData] = useState<CourseData>(() => new CourseData([], 0));
  const [childUser, setChildUser] = useState<ChildUser>(() => initialChildUser);
  const [mascotData] = useState<MascotData>(() => initialMascotData);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isStartingSession, setIsStartingSession] = useState<boolean>(true);

  // Active level helper
  const currentLevel: GameContent = courseData.getCurrentLevel();

  // State Machine (Preparing | Hinting | Idle | Recording | Evaluating)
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
  const [completionData, setCompletionData] = useState<GameCompletionResponse | null>(null);
  const [attemptsCount, setAttemptsCount] = useState<number>(0);
  const [earnedStars, setEarnedStars] = useState<StarCount>(4);
  const [isKaraokeHighlighted, setIsKaraokeHighlighted] = useState<boolean>(false);
  const [starBounce, setStarBounce] = useState<boolean>(false);

  // Developer Feature settings
  const [speechEvaluation, setSpeechEvaluation] = useState<SpeechEvaluationOption>('default');
  const [recordingPeriod, setRecordingPeriod] = useState<RecordingPeriodOption>('default');
  const [boardModeSetting, setBoardModeSetting] = useState<BoardModeOption>('auto');
  const [hintMode, setHintMode] = useState<HintModeOption>('default');
  const hintModeRef = useRef<HintModeOption>('default');
  hintModeRef.current = hintMode;
  const [ttsConnectorType, setTtsConnectorType] = useState<TTSConnectorType>(() =>
    ttsConnector.getConnectorType()
  );
  const [voiceConnectorType, setVoiceConnectorType] = useState<VoiceRecognitionConnectorType>(() =>
    voiceRecognitionConnector.getConnectorType()
  );

  // Automatic determination: multi-word level uses SentenceBoard, single-word level uses SyllablesBoard
  const isMultiWordLevel = currentLevel.sentence.trim().split(/\s+/).filter(Boolean).length > 1;
  const effectiveBoardMode =
    boardModeSetting === 'auto'
      ? (isMultiWordLevel ? 'sentence' : 'syllables')
      : boardModeSetting;

  // Group 1: Effective recording duration helper based on developer settings
  const getEffectiveRecordingTime = useCallback(() => {
    return calculateEffectiveRecordingTime(recordingPeriod, currentLevel.max_time_answer);
  }, [recordingPeriod, currentLevel.max_time_answer]);

  // Timers & Audio
  const [timeRemaining, setTimeRemaining] = useState<number>(() => {
    return calculateEffectiveRecordingTime(recordingPeriod, currentLevel.max_time_answer);
  });
  const [micAudioLevel, setMicAudioLevel] = useState<number>(0);
  const [hintProgress, setHintProgress] = useState<number>(0);
  const [hintTimeElapsed, setHintTimeElapsed] = useState<number>(0);

  // Refs for audio analysis, recorded voice data & animation frames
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

  // Concurrency & session synchronization refs
  const recordingSessionIdRef = useRef<number>(0);
  const isFinishingRecordingRef = useRef<boolean>(false);
  const preparingSessionIdRef = useRef<number>(0);
  const lastLoadedLevelIdRef = useRef<number | null>(null);
  const currentLevelSentenceRef = useRef<string>(currentLevel.sentence);
  currentLevelSentenceRef.current = currentLevel.sentence;
  const resolvedLevelAudioUrl =
    currentLevel.sentence_audio_url ??
    (currentLevel.words?.length === 1 ? (currentLevel.words[0]?.audio_url ?? null) : null);
  const currentLevelAudioUrlRef = useRef<string | null>(resolvedLevelAudioUrl);
  currentLevelAudioUrlRef.current = resolvedLevelAudioUrl;
  const attemptsCountRef = useRef<number>(attemptsCount);
  attemptsCountRef.current = attemptsCount;

  // Lazy preload S3 audio whenever the active level changes
  useEffect(() => {
    if (currentLevel && currentLevel.id !== 0) {
      void audioPreloadManager.preloadLevelAudio(currentLevel);
    }
  }, [currentLevel]);

  // Resolve session launch mode and request parameters from router state or URL search params
  const resolveSessionLaunchConfig = useCallback(():
    | { mode: 'start'; payload: GameStartRequest }
    | { mode: 'resume'; gameId: number; initialSessionResponse?: GameStartResponse } => {
    const stateObj = (location.state as InGameLocationState | null) ?? {};
    const rawWindowParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

    const queryMode = searchParams.get('mode') ?? rawWindowParams?.get('mode');
    const rawGameId =
      searchParams.get('game_id') ??
      rawWindowParams?.get('game_id') ??
      stateObj.game_id;
    const rawRefGameId =
      searchParams.get('ref_game_id') ??
      rawWindowParams?.get('ref_game_id') ??
      stateObj.ref_game_id;

    const hasResumeGameIdOnly =
      rawGameId !== null &&
      rawGameId !== undefined &&
      (rawRefGameId === null || rawRefGameId === undefined);

    const mode: 'start' | 'resume' =
      queryMode === 'resume' || stateObj.mode === 'resume' || hasResumeGameIdOnly
        ? 'resume'
        : 'start';

    if (mode === 'resume') {
      const gameId = parseNonNegativeInt(rawGameId, 1);
      return {
        mode: 'resume',
        gameId,
        initialSessionResponse: stateObj.initialSessionResponse
      };
    }

    const refGameId = parseNonNegativeInt(rawRefGameId, 1);
    const childId = parseNonNegativeInt(
      searchParams.get('child_id') ??
        rawWindowParams?.get('child_id') ??
        stateObj.child_id,
      childUser.id ?? 1
    );
    const refCategory = parseNonNegativeInt(
      searchParams.get('ref_category') ??
        rawWindowParams?.get('ref_category') ??
        stateObj.ref_category,
      1
    );

    return {
      mode: 'start',
      payload: {
        ref_game_id: refGameId,
        child_id: childId,
        ref_category: refCategory,
        generated_content: stateObj.generated_content ?? []
      }
    };
  }, [location.state, searchParams, childUser.id]);

  // Group 3: Cleanup all timers, media recorder, and media tracks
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

  // Listen to star arrival to increment child star count
  useEffect(() => {
    const handleStarArrived = () => {
      setChildUser((prev) =>
        new ChildUser(
          prev.id,
          prev.name,
          prev.age_year,
          prev.age_month,
          prev.date_enrolled,
          prev.progress_star_count + 1,
          prev.icon_link
        )
      );
    };
    window.addEventListener('star-arrived', handleStarArrived);
    return () => {
      window.removeEventListener('star-arrived', handleStarArrived);
    };
  }, []);

  const clearHintTimer = useCallback(() => {
    if (hintIntervalRef.current) {
      clearInterval(hintIntervalRef.current);
      hintIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopMicrophone();
      clearHintTimer();
    };
  }, [stopMicrophone, clearHintTimer]);

  // Group 2: Callback when clinician demonstration video completes (or when video_url is null)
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

  // Group 2: Instant skip active hint sequence & video demonstration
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

  // Group 2: Handle hint mode option changes (auto-skips active hint if switched to 'skip' while Hinting)
  const handleHintModeChange = useCallback(
    (mode: HintModeOption) => {
      setHintMode(mode);
      hintModeRef.current = mode;
      if (mode === 'skip' && gameState === 'Hinting') {
        handleSkipCurrentHint();
      }
    },
    [gameState, handleSkipCurrentHint]
  );

  // Group 2: Start Hinting demonstration flow (video + TTS)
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

  // One-time Preparing flow on game start:
  // Switch to Preparing -> send startNewGame() / resumeGame() request & await -> preload level audio -> refresh UI -> transition to Hinting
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
            launchConfig.mode === 'resume'
              ? (launchConfig.initialSessionResponse ?? (await resumeGame(launchConfig.gameId)))
              : await startNewGame(launchConfig.payload);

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
    startHintSequence
  ]);

  // Fetch initial game session on mount
  useEffect(() => {
    void initializeGameSession();
  }, [initializeGameSession]);

  // Awaitable function for sending level evaluation result (`completed` or `skipped`) to FastAPI backend
  // (`PATCH /api/games/content`), activating UniversalLoadingPanel before proceeding to result / next level.
  const submitLevelResultToBackend = useCallback(
    async (
      status: PatchableGameContentStatus,
      customWords?: WordEvaluationInput[]
    ): Promise<GameContentResponse | null> => {
      if (!currentLevel || currentLevel.id === 0) {
        return null;
      }

      setApiError(null);
      const effectiveAttempts =
        status === 'completed'
          ? Math.max(1, attemptsCountRef.current)
          : Math.max(0, attemptsCountRef.current);

      const wordsPayload =
        status === 'completed'
          ? (customWords ?? buildWordEvaluationInputsFromLevel(currentLevel, 85))
          : [];

      let updatedContent: GameContentResponse | null = null;

      try {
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
            updatedContent =
              status === 'completed'
                ? await completeGameContentLevel(
                    currentLevel.id,
                    effectiveAttempts,
                    wordsPayload
                  )
                : await skipGameContentLevel(currentLevel.id, effectiveAttempts);
            progressNext();
          }
        });

        if (updatedContent) {
          const syncedLevel = GameContent.fromApi(updatedContent);
          setCourseData(
            (prev) =>
              new CourseData(
                prev.levels.map((lvl) => (lvl.id === syncedLevel.id ? syncedLevel : lvl)),
                prev.current_progress,
                prev.id,
                prev.child_id,
                prev.ref_game_id,
                prev.ref_category_id,
                prev.progress,
                prev.game_content_ids
              )
          );
        }

        return updatedContent;
      } catch (err: unknown) {
        console.error('[GamePage] Exception while patching game content:', err);
        const message =
          err instanceof Error ? err.message : 'Failed to update level progress on server.';
        setApiError(message);
        throw err;
      }
    },
    [currentLevel]
  );

  // Syncs local CourseData when serverVoiceProcessing directly mutates game_contents & contents_word on backend
  const syncLevelFromServerEvaluation = useCallback(
    (
      evalResult: ServerVoiceEvaluationResponse,
      fallbackStatus: 'completed' | 'incomplete'
    ) => {
      if (!currentLevel || currentLevel.id === 0) return;

      const rawUpdated: GameContentData = evalResult.updated_content ?? {
        id: evalResult.id ?? evalResult.game_content_id ?? currentLevel.id,
        game_progress_id: evalResult.game_progress_id ?? currentLevel.game_progress_id,
        status: evalResult.status ?? fallbackStatus,
        sentence: evalResult.sentence ?? currentLevel.sentence,
        img_url: evalResult.img_url ?? currentLevel.img_url,
        video_url:
          evalResult.video_url !== undefined ? evalResult.video_url : currentLevel.video_url,
        sentence_audio_url:
          evalResult.sentence_audio_url !== undefined
            ? evalResult.sentence_audio_url
            : currentLevel.sentence_audio_url,
        tried_attempts:
          evalResult.tried_attempts ?? Math.max(1, attemptsCountRef.current),
        sentence_pcc_score:
          evalResult.sentence_pcc_score !== undefined
            ? evalResult.sentence_pcc_score
            : currentLevel.sentence_pcc_score,
        words: Array.isArray(evalResult.words) ? evalResult.words : currentLevel.words
      };

      const syncedLevel = GameContent.fromApi(rawUpdated);
      setCourseData(
        (prev) =>
          new CourseData(
            prev.levels.map((lvl) => (lvl.id === syncedLevel.id ? syncedLevel : lvl)),
            prev.current_progress,
            prev.id,
            prev.child_id,
            prev.ref_game_id,
            prev.ref_category_id,
            prev.progress,
            prev.game_content_ids
          )
      );

      if (typeof evalResult.earned_stars === 'number' && evalResult.earned_stars >= 0) {
        const clamped = Math.max(0, Math.min(4, Math.round(evalResult.earned_stars))) as StarCount;
        setEarnedStars(clamped);
      } else {
        setEarnedStars(fallbackStatus === 'completed' ? 4 : 1);
      }
    },
    [currentLevel]
  );

  // Group 4: Process evaluation after recording finishes via active voiceRecognitionConnector delegate
  const finishRecording = useCallback(async () => {
    setApiError(null);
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
      onSubmissionFailed: () => {
        triggerTryAgain();
      },
      levelData: currentLevel,
      attemptsCount: Math.max(1, attemptsCountRef.current),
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
    onRecordingFinished,
    speechEvaluation,
    submitLevelResultToBackend,
    triggerTryAgain,
    currentLevel,
    syncLevelFromServerEvaluation
  ]);

  // Group 3: Start Mic Recording flow (delegated to MicrophoneHelper.ts)
  const startRecording = useCallback(async () => {
    await startMicrophoneRecordingHelper({
      effectiveDuration: getEffectiveRecordingTime(),
      clearHintTimer,
      stopMicrophone,
      setTimeRemaining,
      setAttemptsCount: (updater) => {
        setAttemptsCount((prev) => {
          const next = typeof updater === 'function' ? updater(prev) : updater;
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
  }, [clearHintTimer, stopMicrophone, getEffectiveRecordingTime, finishRecording]);

  // Group 5: Handlers for Overlays and Next Level
  const handleTryAgain = () => {
    setOverlayState('none');
    // From Evaluating: User Trigger "Try Again" -> transitions to Idle
    triggerTryAgain();
  };

  // Awaitable callback to record final game completion metrics on the FastAPI backend
  // when completing the final level (POST /api/games/{game_id}/completions)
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
              recordedCompletion = await createGameCompletion(gameId);
              setCompletionData(recordedCompletion);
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
    []
  );

  const handleNextLevel = async () => {
    await executeNextLevelHelper({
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
      onGameCompleted: handleRecordGameCompletion,
      earnedStars
    });
  };

  const handleSkipLevel = async () => {
    try {
      await submitLevelResultToBackend('skipped');
    } catch {
      // Block advancing if PATCH /api/games/content fails
      return;
    }

    await executeSkipLevelHelper({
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
      onGameCompleted: handleRecordGameCompletion
    });
  };

  const handleTriggerHint = () => {
    // From Idle: User Trigger "Hinting" -> transitions to Hinting
    triggerHint();
    startHintSequence(currentLevel);
  };

  // Dedicated Mic Click Handler: start recording when Idle, stop early when Recording
  const handleMicClick = useCallback(() => {
    if (gameState === 'Idle') {
      triggerRecord();
      startRecording();
    } else if (gameState === 'Recording') {
      finishRecording();
    }
  }, [gameState, triggerRecord, startRecording, finishRecording]);

  const handleBackToDashboard = () => {
    executeBackToDashboardHelper({
      setOverlayState,
      stopMicrophone,
      clearHintTimer,
      navigate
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

  return (
    <main className="w-full h-screen min-h-screen max-h-screen flex flex-col justify-between p-3 sm:p-5 md:p-6 bg-gradient-to-b from-[#f8fcff] via-[#f4faff] to-[#eaf5fc] overflow-hidden select-none relative">
      {/* Decorative Background Ambient Glows */}
      <div className="absolute -top-24 -left-20 w-[420px] h-[420px] rounded-full bg-[#9defff]/20 blur-[100px] pointer-events-none" />
      <div className="absolute top-1/4 -right-24 w-[460px] h-[460px] rounded-full bg-[#ffddb8]/35 blur-[110px] pointer-events-none" />
      <div className="absolute -bottom-24 left-1/4 w-[400px] h-[400px] rounded-full bg-[#6ffbbe]/20 blur-[90px] pointer-events-none" />

      {/* 1. TOP HEADER BAR */}
      <HeaderBar
        childUser={childUser}
        courseData={courseData}
        onPauseClick={handlePause}
        starBounce={starBounce}
      />

      {/* API Error Banner (if FastAPI /api/games/start or /api/games/{game_id}/resume fails) */}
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

      {/* 2. CENTRAL CONTENT AREA: Two-Card Stage */}
      <section
        className={`relative z-10 w-[92%] flex-1 flex flex-col ${
          gameState === 'Hinting' ? 'justify-stretch' : 'justify-center'
        } gap-3 sm:gap-4 my-1.5 sm:my-2 mx-auto max-w-[1180px] min-h-0 transition-all duration-500 ease-in-out`}
      >
        {/* Top Card: Item Splash Vector / Clinical Video Demo + Floating Mascot */}
        <ItemSplashCard
          levelData={currentLevel}
          mascotData={mascotData}
          viewState={gameState}
          onVideoComplete={handleVideoComplete}
          onSkipVideo={handleSkipCurrentHint}
          hintProgress={hintProgress}
          hintTimeElapsed={hintTimeElapsed}
        />

        {/* Bottom Card: Dynamic Syllables Board OR Sentence Board */}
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

      {/* 3. BOTTOM ACTION BAR: Hint (Speaker), Mic (Center), Next (Arrow) */}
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
      />

      {/* ========================================================================= */}
      {/* OVERLAY MODALS (Blurs & Dims Background)                                 */}
      {/* ========================================================================= */}

      {/* 1. flashcard_complete_menu Overlay */}
      {overlayState === 'flashcard_complete_menu' && (
        <LevelResultOverlay
          isPass={true}
          starCount={earnedStars}
          onButtonCallback={handleNextLevel}
          wordAnswer={currentLevel.sentence}
        />
      )}

      {/* 2. flashcard_retry Overlay */}
      {overlayState === 'flashcard_retry' && (
        <LevelResultOverlay
          isPass={false}
          starCount={1}
          onButtonCallback={handleTryAgain}
          wordAnswer={currentLevel.sentence}
        />
      )}

      {/* 3. flashcard_pause Overlay */}
      {overlayState === 'flashcard_pause' && (
        <PauseOverlay
          childName={childUser.name}
          onResume={handleResume}
          onHome={handleHome}
        />
      )}

      {/* 4. flashcard_course_completion Overlay */}
      {overlayState === 'flashcard_course_completion' && (
        <CourseCompletionOverlay
          childName={childUser.name}
          totalLevels={courseData.levels.length}
          totalStars={childUser.progress_star_count}
          onBackToDashboard={handleBackToDashboard}
          completionData={completionData}
        />
      )}

      {/* 5. Developer Feature Controls (Bottom-Right Widget) */}
      <DeveloperFeature
        speechEvaluation={speechEvaluation}
        onSpeechEvaluationChange={setSpeechEvaluation}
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

      {/* 6. Fullscreen Flying Stars Rewards Overlay */}
      <FlyingStarsOverlay />

      {/* 7. Universal Loading Panel Overlay */}
      <UniversalLoadingPanel />
    </main>
  );
}
