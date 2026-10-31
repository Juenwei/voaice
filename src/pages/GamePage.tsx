import React, { useState, useEffect, useRef, useCallback } from 'react';
import { initialChildUser, initialCourseData, initialMascotData } from '../data/game_mock/MockData';
import { ChildUser, CourseData, GameContent, MascotData } from '../types/GameModels';
import { HeaderBar } from '../components/ingame_components/HeaderBar';
import { ItemSplashCard } from '../components/ingame_components/ItemSplashCard';
import { SyllablesBoard } from '../components/ingame_components/SyllablesBoard';
import { SentenceBoard } from '../components/ingame_components/SentenceBoard';
import { BottomActionBar } from '../components/ingame_components/BottomActionBar';
import { LevelResultOverlay } from '../components/ingame_components/overlays/LevelResultOverlay';
import { PauseOverlay } from '../components/ingame_components/overlays/PauseOverlay';
import { CourseCompletionOverlay } from '../components/ingame_components/overlays/CourseCompletionOverlay';
import {
  DeveloperFeature,
  type SpeechEvaluationOption,
  type RecordingPeriodOption,
  type BoardModeOption
} from '../components/ingame_components/sub_components/DeveloperFeature';
import { type TTSConnectorType, ttsConnector } from '../utils/TtsConnector';
import {
  type VoiceRecognitionConnectorType,
  voiceRecognitionConnector
} from '../utils/VoiceRecognitionConnector';
import { FlyingStarsOverlay } from '../components/ingame_components/sub_components/FlyingStarsAnimation';
import { UniversalLoadingPanel } from '../components/ingame_components/sub_components/UniversalLoadingPanel';
import { useGameStateMachine } from '../data/state/GameStateMachine';
import {
  type OverlayState,
  type TimerHandle,
  calculateEffectiveRecordingTime,
  executeVideoCompleteHelper,
  executeStartHintSequence,
  stopMicrophoneHelper,
  startMicrophoneAudioAnalysis,
  startMicrophoneSimulationFallback,
  executeLevelPreparationLoading,
  executeNextLevelHelper,
  executeSkipLevelHelper,
  executeBackToDashboardHelper
} from '../utils/CallbackHelper';

export default function InGame() {
  // Course and user models
  const [courseData, setCourseData] = useState<CourseData>(() => initialCourseData);
  const [childUser, setChildUser] = useState<ChildUser>(() => initialChildUser);
  const [mascotData] = useState<MascotData>(() => initialMascotData);

  // Active level helper
  const currentLevel: GameContent = courseData.getCurrentLevel();

  // State Machine (Replaces legacy ViewState: Preparing | Hinting | Idle | Recording | Evaluating)
  const {
    gameState,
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
  const [attemptsCount, setAttemptsCount] = useState<number>(0);
  const [isKaraokeHighlighted, setIsKaraokeHighlighted] = useState<boolean>(false);
  const [starBounce, setStarBounce] = useState<boolean>(false);

  // Developer Feature settings
  const [speechEvaluation, setSpeechEvaluation] = useState<SpeechEvaluationOption>('default');
  const [recordingPeriod, setRecordingPeriod] = useState<RecordingPeriodOption>('default');
  const [boardModeSetting, setBoardModeSetting] = useState<BoardModeOption>('auto');
  const [ttsConnectorType, setTtsConnectorType] = useState<TTSConnectorType>(() =>
    ttsConnector.getConnectorType()
  );
  const [voiceConnectorType, setVoiceConnectorType] = useState<VoiceRecognitionConnectorType>(() =>
    voiceRecognitionConnector.getConnectorType()
  );

  // Automatic determination: multi-word level uses SentenceBoard, single-word level uses SyllablesBoard
  const isMultiWordLevel = currentLevel.answer.trim().split(/\s+/).length > 1;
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

  // Refs for audio analysis & animation frames
  const mediaStreamRef = useRef<MediaStream | null>(null);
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

  // URL route handling for /game/{course}
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (!path.startsWith('/game/')) {
        window.history.replaceState(null, '', '/game/speech-level-1');
      }
    }
  }, []);

  // Group 3: Cleanup all timers and media tracks
  const stopMicrophone = useCallback(() => {
    stopMicrophoneHelper({
      animFrameRef,
      mediaStreamRef,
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

  // Group 2: Callback when clinician demonstration video completes (or when video_link is undefined)
  const handleVideoComplete = useCallback(() => {
    executeVideoCompleteHelper({
      answer: currentLevel.answer,
      clearHintTimer,
      setIsKaraokeHighlighted,
      isPlayingSpeechRef,
      onHintFinished
    });
  }, [clearHintTimer, currentLevel.answer, onHintFinished]);

  // Group 2: Start Hinting demonstration flow (video + TTS)
  const startHintSequence = useCallback(
    (level: GameContent) => {
      executeStartHintSequence({
        level,
        clearHintTimer,
        stopMicrophone,
        setHintProgress,
        setHintTimeElapsed,
        hintIntervalRef,
        onVideoComplete: handleVideoComplete
      });
    },
    [clearHintTimer, stopMicrophone, handleVideoComplete]
  );

  // Group 4: Preparing state fetches level data from server with UniversalLoadingPanel
  const prepareAndLoadLevel = useCallback(
    async (level: GameContent) => {
      const sessionId = ++preparingSessionIdRef.current;
      await executeLevelPreparationLoading({
        level,
        sessionId,
        preparingSessionIdRef,
        clearHintTimer,
        stopMicrophone,
        setIsKaraokeHighlighted,
        onDataReceived,
        startHintSequence
      });
    },
    [clearHintTimer, stopMicrophone, onDataReceived, startHintSequence]
  );

  // Initialize level: auto-start in Preparing state when level ID actually changes
  useEffect(() => {
    if (lastLoadedLevelIdRef.current !== currentLevel.id) {
      lastLoadedLevelIdRef.current = currentLevel.id;
      prepareAndLoadLevel(currentLevel);
    }
  }, [currentLevel.id, prepareAndLoadLevel]);

  // Group 4: Process evaluation after recording finishes via active voiceRecognitionConnector delegate
  const finishRecording = useCallback(async () => {
    await voiceRecognitionConnector.processVoice({
      speechEvaluation,
      stopMicrophone,
      isFinishingRecordingRef,
      recordingSessionIdRef,
      onRecordingFinished,
      setOverlayState
    });
  }, [stopMicrophone, onRecordingFinished, speechEvaluation]);

  // Group 3: Start Mic Recording flow
  const startRecording = useCallback(async () => {
    clearHintTimer();
    stopMicrophone();

    const sessionId = ++recordingSessionIdRef.current;
    isFinishingRecordingRef.current = false;

    const effectiveDuration = getEffectiveRecordingTime();
    setTimeRemaining(effectiveDuration);
    silenceTimerRef.current = 0;

    // Increment attempts
    setAttemptsCount((prev) => prev + 1);

    // Maximum level duration countdown timer: starts immediately to drive live UI progress bar
    let remaining = effectiveDuration;
    recordingTimerRef.current = setInterval(() => {
      if (recordingSessionIdRef.current !== sessionId || isFinishingRecordingRef.current) {
        return;
      }
      remaining -= 0.1;
      setTimeRemaining(Math.max(0, remaining));

      if (remaining <= 0) {
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        finishRecording();
      }
    }, 100);

    // Request microphone
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        // If recording was stopped or cancelled while waiting for mic permission, release immediately
        if (recordingSessionIdRef.current !== sessionId || isFinishingRecordingRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        mediaStreamRef.current = stream;

        startMicrophoneAudioAnalysis({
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
          onFinishRecording: finishRecording
        });
      } else {
        throw new Error('Microphone not supported');
      }
    } catch {
      startMicrophoneSimulationFallback({
        sessionId,
        recordingSessionIdRef,
        isFinishingRecordingRef,
        simIntervalRef,
        setMicAudioLevel
      });
    }
  }, [clearHintTimer, stopMicrophone, getEffectiveRecordingTime, finishRecording]);

  // Group 5: Handlers for Overlays and Next Level
  const handleTryAgain = () => {
    setOverlayState('none');
    // From Evaluating: User Trigger "Try Again" -> transitions to Idle
    triggerTryAgain();
  };

  const handleNextLevel = () => {
    executeNextLevelHelper({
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
    });
  };

  const handleSkipLevel = () => {
    executeSkipLevelHelper({
      courseData,
      setOverlayState,
      stopMicrophone,
      clearHintTimer,
      lastLoadedLevelIdRef,
      setCourseData,
      setAttemptsCount,
      triggerSkip,
      prepareAndLoadLevel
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
      courseData,
      setOverlayState,
      lastLoadedLevelIdRef,
      setCourseData,
      setAttemptsCount,
      triggerNextLevel,
      prepareAndLoadLevel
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
          hintProgress={hintProgress}
          hintTimeElapsed={hintTimeElapsed}
          hintDuration={5.0}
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
            starCount={4}
            onButtonCallback={handleNextLevel}
            wordAnswer={currentLevel.answer}
          />
        )}

        {/* 2. flashcard_retry Overlay */}
        {overlayState === 'flashcard_retry' && (
          <LevelResultOverlay
            isPass={false}
            starCount={1}
            onButtonCallback={handleTryAgain}
            wordAnswer={currentLevel.answer}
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
              const newTime = period === '1s' ? 1 : period === '3s' ? 3 : currentLevel.max_time_answer;
              setTimeRemaining(newTime);
            }
          }}
          boardMode={boardModeSetting}
          onBoardModeChange={setBoardModeSetting}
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
