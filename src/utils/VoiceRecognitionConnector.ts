import type React from 'react';
import type { SpeechEvaluationOption } from '../services/gameRulesConfig';
import { runUniversalLoading } from '../components/ingame_components/sub_components/UniversalLoadingPanel';
import {
  evaluateGameContentSpeech,
  type GameContentData,
  type ServerVoiceEvaluationResponse
} from '../services/gameApi';
import { type OverlayState } from './CallbackHelper';
import { evaluateSpeechScore } from './EvaluationRules';
import { playCelebrationFanfare, playGentleRetrySound } from './SoundEffects';
import { convertBlobToWav } from './WavEncoder';

export interface VoiceEvaluationParams {
  speechEvaluation: SpeechEvaluationOption;
  stopMicrophone: () => void;
  isFinishingRecordingRef: ReturnType<typeof React.useRef<boolean>>;
  recordingSessionIdRef: ReturnType<typeof React.useRef<number>>;
  recordedAudioBlobRef?: ReturnType<typeof React.useRef<Blob | null>>;
  onRecordingFinished: () => void;
  setOverlayState: (state: OverlayState) => void;
  onLevelCompleted?: () => Promise<void>;
  onAttemptFailed?: (attemptNumber: number) => Promise<void>;
  onAutoSkipAtMaxAttempts?: (attemptNumber: number) => Promise<void>;
  onSubmissionFailed?: () => void;
  // Server Voice Recognition context & direct-mutation callbacks:
  levelData?: GameContentData;
  attemptsCount?: number;
  onServerEvaluationSuccess?: (response: ServerVoiceEvaluationResponse) => Promise<void> | void;
  onServerEvaluationRetry?: (response: ServerVoiceEvaluationResponse) => void;
  onServerError?: (errorMessage: string) => void;
}

export type VoiceProcessingDelegate = (params: VoiceEvaluationParams) => Promise<void>;
export type VoiceRecognitionConnectorType = 'localVoiceProcessing' | 'serverVoiceProcessing';

export class NotImplementedException extends Error {
  constructor(message = 'NotImplementedException: Feature is not implemented.') {
    super(message);
    this.name = 'NotImplementedException';
  }
}

/**
 * Local voice recognition & evaluation flow (stops mic, transitions to Evaluating,
 * runs UniversalLoadingPanel checkpoints, evaluates score, awaits backend result submission
 * on pass, and triggers result overlay).
 */
export async function localVoiceProcessing(params: VoiceEvaluationParams): Promise<void> {
  const {
    speechEvaluation,
    stopMicrophone,
    isFinishingRecordingRef,
    recordingSessionIdRef,
    onRecordingFinished,
    setOverlayState,
    onLevelCompleted,
    onAttemptFailed,
    onAutoSkipAtMaxAttempts,
    onSubmissionFailed,
    attemptsCount
  } = params;

  // Concurrency guard: avoid re-entry if already finishing
  if (isFinishingRecordingRef.current) return;
  isFinishingRecordingRef.current = true;
  recordingSessionIdRef.current = (recordingSessionIdRef.current ?? 0) + 1;

  // Immediately stop microphone audio tracks, simulation, and countdown timers
  stopMicrophone();

  // From Recording: Auto change to Evaluating when recording is done (async process)
  onRecordingFinished();

  // Trigger UniversalLoadingPanel during Evaluating state
  await runUniversalLoading({
    title: 'Analyzing Voice...',
    subtitle: 'Sending audio to speech recognition engine...',
    mascotIcon: '🎙️',
    enableSound: true,
    checkpoints: [
      { label: 'Uploading speech audio...', percent: 50, icon: 'upload' },
      { label: 'Evaluating pronunciation & syllables...', percent: 100, icon: 'auto_awesome' }
    ],
    task: async (progressNext) => {
      // Dummy async process using setTimeout
      await new Promise((r) => setTimeout(r, 450));
      progressNext();
      await new Promise((r) => setTimeout(r, 350));
    }
  });

  isFinishingRecordingRef.current = false;

  const isPass = evaluateSpeechScore(speechEvaluation);
  const effectiveAttempt = Math.max(1, Math.min(5, Math.floor(attemptsCount ?? 1)));

  if (isPass) {
    // High Score (Pass / Excellence): await backend PATCH before showing result overlay
    if (onLevelCompleted) {
      try {
        await onLevelCompleted();
      } catch {
        // Block transitioning to the result overlay if the PATCH request fails
        onSubmissionFailed?.();
        return;
      }
    }
    playCelebrationFanfare();
    setOverlayState('flashcard_complete_menu');
  } else if (effectiveAttempt >= 5 && onAutoSkipAtMaxAttempts) {
    // Attempt 5 fail: Auto-skip triggers immediately (status = 'skipped') and advances to next level
    playGentleRetrySound();
    try {
      await onAutoSkipAtMaxAttempts(effectiveAttempt);
    } catch {
      onSubmissionFailed?.();
    }
  } else {
    // Attempts 1–4 fail: Persist incremental attempt (status = 'incomplete') and stay on level
    if (onAttemptFailed) {
      try {
        await onAttemptFailed(effectiveAttempt);
      } catch {
        onSubmissionFailed?.();
        return;
      }
    }
    playGentleRetrySound();
    setOverlayState('flashcard_retry');
  }
}

/**
 * Server-side voice recognition & evaluation flow:
 * 1. Stops microphone & transitions state to Evaluating
 * 2. Encodes recorded browser audio Blob to 16-bit PCM `audio/wav`
 * 3. Sends `POST /api/v1/games/content/{id}/evaluate` (backend evaluates speech & directly mutates DB)
 * 4. Syncs updated `GameContentData` / stars into UI state and displays Pass or Try Again overlay
 */
export async function serverVoiceProcessing(params: VoiceEvaluationParams): Promise<void> {
  const {
    speechEvaluation,
    stopMicrophone,
    isFinishingRecordingRef,
    recordingSessionIdRef,
    recordedAudioBlobRef,
    onRecordingFinished,
    setOverlayState,
    onAutoSkipAtMaxAttempts,
    onSubmissionFailed,
    levelData,
    attemptsCount,
    onServerEvaluationSuccess,
    onServerEvaluationRetry,
    onServerError
  } = params;

  // Concurrency guard: avoid re-entry if already finishing
  if (isFinishingRecordingRef.current) return;
  isFinishingRecordingRef.current = true;
  recordingSessionIdRef.current = (recordingSessionIdRef.current ?? 0) + 1;

  // Immediately stop microphone audio tracks, simulation, and countdown timers
  stopMicrophone();

  // From Recording: Auto change to Evaluating when recording is done
  onRecordingFinished();

  const levelId = levelData?.id ?? 0;
  const effectiveAttempts = Math.max(1, attemptsCount ?? levelData?.tried_attempts ?? 1);
  let evalResult: ServerVoiceEvaluationResponse | null = null;

  try {
    await runUniversalLoading({
      title: 'Analyzing Voice on Server...',
      subtitle: levelData?.sentence
        ? `Evaluating pronunciation for "${levelData.sentence}"...`
        : 'Sending audio to speech recognition server...',
      mascotIcon: '🎙️',
      enableSound: true,
      checkpoints: [
        { label: 'Encoding 16-bit WAV audio...', percent: 25, icon: 'graphic_eq' },
        { label: 'Uploading speech sample to server...', percent: 55, icon: 'cloud_upload' },
        { label: 'Calculating SODA & PCC scores...', percent: 85, icon: 'auto_awesome' },
        { label: 'Evaluation complete!', percent: 100, icon: 'check_circle' }
      ],
      task: async (progressNext) => {
        if (!levelId || levelId <= 0) {
          throw new Error('Cannot evaluate voice on server: active level has no valid game_content_id.');
        }

        // Brief pause so mediaRecorder.onstop finishes flushing any final chunk
        await new Promise((r) => setTimeout(r, 80));

        // 1. Convert recorded browser audio into 16-bit PCM WAV
        const wavBlob = await convertBlobToWav(recordedAudioBlobRef?.current ?? null);
        progressNext();

        // 2. Upload WAV + tried_attempts to POST /api/v1/games/content/{game_content_id}/evaluate
        progressNext();
        evalResult = await evaluateGameContentSpeech(
          levelId,
          wavBlob,
          effectiveAttempts
        );
        progressNext();
      }
    });
  } catch (error: unknown) {
    isFinishingRecordingRef.current = false;
    const message =
      error instanceof Error
        ? error.message
        : 'Server voice evaluation failed. Please check your connection and try again.';
    console.error('[VoiceRecognitionConnector] serverVoiceProcessing error:', error);
    onServerError?.(message);
    onSubmissionFailed?.();
    return;
  }

  isFinishingRecordingRef.current = false;

  if (!evalResult) {
    onSubmissionFailed?.();
    return;
  }

  const resolvedResult = evalResult as ServerVoiceEvaluationResponse;

  console.log('[VoiceRecognitionConnector] VTTResponse from server:', {
    word_accuracy_score: resolvedResult.word_accuracy_score,
    feedback: resolvedResult.feedback,
    isPass: resolvedResult.isPass,
    star_received: resolvedResult.star_received
  });

  const nestedStatus =
    resolvedResult.modified_content?.status ??
    resolvedResult.updated_content?.status ??
    resolvedResult.status;
  const nestedScore =
    resolvedResult.word_accuracy_score ??
    resolvedResult.modified_content?.sentence_pcc_score ??
    resolvedResult.updated_content?.sentence_pcc_score ??
    resolvedResult.sentence_pcc_score;

  let isPass: boolean;
  if (typeof resolvedResult.isPass === 'boolean') {
    isPass = resolvedResult.isPass;
  } else if (typeof resolvedResult.is_pass === 'boolean') {
    isPass = resolvedResult.is_pass;
  } else if (nestedStatus === 'completed') {
    isPass = true;
  } else if (nestedStatus === 'incomplete') {
    isPass = false;
  } else if (typeof nestedScore === 'number' && Number.isFinite(nestedScore)) {
    isPass = nestedScore >= 60;
  } else {
    isPass = evaluateSpeechScore(speechEvaluation);
  }

  if (isPass) {
    if (onServerEvaluationSuccess) {
      await onServerEvaluationSuccess(resolvedResult);
    }
    playCelebrationFanfare();
    setOverlayState('flashcard_complete_menu');
  } else if (effectiveAttempts >= 5 && onAutoSkipAtMaxAttempts) {
    onServerEvaluationRetry?.(resolvedResult);
    playGentleRetrySound();
    try {
      await onAutoSkipAtMaxAttempts(effectiveAttempts);
    } catch {
      onSubmissionFailed?.();
    }
  } else {
    onServerEvaluationRetry?.(resolvedResult);
    playGentleRetrySound();
    setOverlayState('flashcard_retry');
  }
}

/**
 * Class-based singleton managing the active Voice Recognition delegate
 * (localVoiceProcessing vs serverVoiceProcessing).
 */
export class VoiceRecognitionConnector {
  private static instance: VoiceRecognitionConnector;

  public delegate: VoiceProcessingDelegate = serverVoiceProcessing;
  private connectorType: VoiceRecognitionConnectorType = 'localVoiceProcessing';

  private constructor() {}

  public static getInstance(): VoiceRecognitionConnector {
    if (!VoiceRecognitionConnector.instance) {
      VoiceRecognitionConnector.instance = new VoiceRecognitionConnector();
    }
    return VoiceRecognitionConnector.instance;
  }

  public setConnector(type: VoiceRecognitionConnectorType): void {
    this.connectorType = type;
    this.delegate =
      type === 'serverVoiceProcessing' ? serverVoiceProcessing : localVoiceProcessing;
  }

  public getConnectorType(): VoiceRecognitionConnectorType {
    return this.connectorType;
  }

  public setDelegate(customDelegate: VoiceProcessingDelegate): void {
    this.delegate = customDelegate;
  }

  public getDelegate(): VoiceProcessingDelegate {
    return this.delegate;
  }

  public async processVoice(params: VoiceEvaluationParams): Promise<void> {
    try {
      await this.delegate(params);
    } catch (error) {
      console.warn(
        '[VoiceRecognitionConnector] Active voice recognition delegate failed:',
        error
      );
      // Do not fallback automatically to localVoiceProcessing
    }
  }
}

export const voiceRecognitionConnector = VoiceRecognitionConnector.getInstance();

/**
 * Invokes the currently configured voice recognition delegate on the singleton connector.
 */
export async function processVoiceEvaluation(params: VoiceEvaluationParams): Promise<void> {
  await voiceRecognitionConnector.processVoice(params);
}
