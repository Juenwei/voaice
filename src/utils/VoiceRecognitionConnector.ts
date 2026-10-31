import type React from 'react';
import type { SpeechEvaluationOption } from '../components/ingame_components/sub_components/DeveloperFeature';
import { runUniversalLoading } from '../components/ingame_components/sub_components/UniversalLoadingPanel';
import { type OverlayState } from './CallbackHelper';
import { evaluateSpeechScore } from './EvaluationRules';
import { playCelebrationFanfare, playGentleRetrySound } from './SoundEffects';

export interface VoiceEvaluationParams {
  speechEvaluation: SpeechEvaluationOption;
  stopMicrophone: () => void;
  isFinishingRecordingRef: ReturnType<typeof React.useRef<boolean>>;
  recordingSessionIdRef: ReturnType<typeof React.useRef<number>>;
  recordedAudioBlobRef?: ReturnType<typeof React.useRef<Blob | null>>;
  onRecordingFinished: () => void;
  setOverlayState: (state: OverlayState) => void;
  onLevelCompleted?: () => Promise<void>;
  onSubmissionFailed?: () => void;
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
    onSubmissionFailed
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
  } else {
    // Low Score (Try Again): do not PATCH since backend only accepts "completed" | "skipped"
    playGentleRetrySound();
    setOverlayState('flashcard_retry');
  }
}

/**
 * Server-side voice recognition placeholder that throws a NotImplementedException.
 */
export async function serverVoiceProcessing(_params: VoiceEvaluationParams): Promise<void> {
  throw new NotImplementedException(
    'NotImplementedException: serverVoiceProcessing is not implemented.'
  );
}

/**
 * Class-based singleton managing the active Voice Recognition delegate
 * (localVoiceProcessing vs serverVoiceProcessing).
 */
export class VoiceRecognitionConnector {
  private static instance: VoiceRecognitionConnector;

  public delegate: VoiceProcessingDelegate = localVoiceProcessing;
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
