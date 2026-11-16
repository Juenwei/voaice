/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type React from 'react';

/* ========================================================================= */
/* GROUP 3: MICROPHONE PERMISSION, RECORDED VOICE DATA & AUDIO LIFECYCLE     */
/* ========================================================================= */

export type TimerHandle = ReturnType<typeof setInterval>;

export interface MicrophoneTeardownParams {
  animFrameRef: ReturnType<typeof React.useRef<number | null>>;
  mediaStreamRef: ReturnType<typeof React.useRef<MediaStream | null>>;
  mediaRecorderRef?: ReturnType<typeof React.useRef<MediaRecorder | null>>;
  audioContextRef: ReturnType<typeof React.useRef<AudioContext | null>>;
  recordingTimerRef: ReturnType<typeof React.useRef<TimerHandle | null>>;
  simIntervalRef: ReturnType<typeof React.useRef<TimerHandle | null>>;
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
  simIntervalRef: ReturnType<typeof React.useRef<TimerHandle | null>>;
  setMicAudioLevel: (level: number) => void;
}

export interface StartVoiceRecorderParams {
  stream: MediaStream;
  mediaRecorderRef?: ReturnType<typeof React.useRef<MediaRecorder | null>>;
  recordedChunksRef?: ReturnType<typeof React.useRef<BlobPart[]>>;
  recordedAudioBlobRef?: ReturnType<typeof React.useRef<Blob | null>>;
}

export interface StartMicrophoneRecordingParams {
  effectiveDuration: number;
  clearHintTimer: () => void;
  stopMicrophone: () => void;
  setTimeRemaining: (seconds: number) => void;
  setAttemptsCount: React.Dispatch<React.SetStateAction<number>>;
  setMicAudioLevel: (level: number) => void;
  onFinishRecording: () => void;
  recordingSessionIdRef: ReturnType<typeof React.useRef<number>>;
  isFinishingRecordingRef: ReturnType<typeof React.useRef<boolean>>;
  silenceTimerRef: ReturnType<typeof React.useRef<number>>;
  recordingTimerRef: ReturnType<typeof React.useRef<TimerHandle | null>>;
  simIntervalRef: ReturnType<typeof React.useRef<TimerHandle | null>>;
  mediaStreamRef: ReturnType<typeof React.useRef<MediaStream | null>>;
  mediaRecorderRef?: ReturnType<typeof React.useRef<MediaRecorder | null>>;
  recordedChunksRef?: ReturnType<typeof React.useRef<BlobPart[]>>;
  recordedAudioBlobRef?: ReturnType<typeof React.useRef<Blob | null>>;
  audioContextRef: ReturnType<typeof React.useRef<AudioContext | null>>;
  analyserRef: ReturnType<typeof React.useRef<AnalyserNode | null>>;
  animFrameRef: ReturnType<typeof React.useRef<number | null>>;
}

/**
 * Requests browser microphone permission and returns the active `MediaStream`.
 */
export async function requestMicrophonePermission(): Promise<MediaStream> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Microphone not supported in this browser environment.');
  }
  return navigator.mediaDevices.getUserMedia({ audio: true });
}

/**
 * Starts a `MediaRecorder` on the provided `MediaStream` to capture recorded voice data chunks
 * and assemble them into a `Blob` when recording stops.
 */
export function startVoiceDataRecorder(params: StartVoiceRecorderParams): MediaRecorder | null {
  const { stream, mediaRecorderRef, recordedChunksRef, recordedAudioBlobRef } = params;

  if (typeof MediaRecorder === 'undefined') {
    return null;
  }

  try {
    if (recordedChunksRef) {
      recordedChunksRef.current = [];
    }
    if (recordedAudioBlobRef) {
      recordedAudioBlobRef.current = null;
    }

    const recorder = new MediaRecorder(stream);

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0 && recordedChunksRef?.current) {
        recordedChunksRef.current.push(event.data);
        if (recordedAudioBlobRef) {
          const mimeType = recorder.mimeType || 'audio/webm';
          recordedAudioBlobRef.current = new Blob(recordedChunksRef.current, { type: mimeType });
        }
      }
    };

    recorder.onstop = () => {
      if (recordedChunksRef?.current && recordedChunksRef.current.length > 0 && recordedAudioBlobRef) {
        const mimeType = recorder.mimeType || 'audio/webm';
        recordedAudioBlobRef.current = new Blob(recordedChunksRef.current, { type: mimeType });
      }
    };

    // Collect audio chunks every 100ms so the recorded Blob is immediately ready on stop
    recorder.start(100);
    if (mediaRecorderRef) {
      mediaRecorderRef.current = recorder;
    }
    return recorder;
  } catch {
    return null;
  }
}

/**
 * Stops and tears down active Web Audio analyzers, `MediaRecorder`, media streams, and timers.
 */
export function stopMicrophoneHelper(params: MicrophoneTeardownParams): void {
  const {
    animFrameRef,
    mediaStreamRef,
    mediaRecorderRef,
    audioContextRef,
    recordingTimerRef,
    simIntervalRef,
    setMicAudioLevel
  } = params;

  if (animFrameRef.current) {
    cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = null;
  }
  if (mediaRecorderRef?.current) {
    try {
      if (mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // Ignore recorder stop errors if already inactive
    }
    mediaRecorderRef.current = null;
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

/**
 * Orchestrates the complete microphone recording flow:
 * 1. Resets timers & starts the countdown timer
 * 2. Requests microphone permission (`getUserMedia`)
 * 3. Starts `MediaRecorder` to capture recorded voice data (`Blob`)
 * 4. Starts Web Audio API live volume + VAD silence detection (or simulation fallback if permission denied)
 */
export async function startMicrophoneRecordingHelper(
  params: StartMicrophoneRecordingParams
): Promise<void> {
  const {
    effectiveDuration,
    clearHintTimer,
    stopMicrophone,
    setTimeRemaining,
    setAttemptsCount,
    setMicAudioLevel,
    onFinishRecording,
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
  } = params;

  clearHintTimer();
  stopMicrophone();

  const sessionId = (recordingSessionIdRef.current ?? 0) + 1;
  recordingSessionIdRef.current = sessionId;
  isFinishingRecordingRef.current = false;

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
      onFinishRecording();
    }
  }, 100);

  // Request microphone permission & handle recorded voice data
  try {
    const stream = await requestMicrophonePermission();

    // If recording was stopped or cancelled while waiting for mic permission, release immediately
    if (recordingSessionIdRef.current !== sessionId || isFinishingRecordingRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    mediaStreamRef.current = stream;

    // Capture raw voice audio data into Blob via MediaRecorder
    startVoiceDataRecorder({
      stream,
      mediaRecorderRef,
      recordedChunksRef,
      recordedAudioBlobRef
    });

    // Analyze live audio levels and VAD silence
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
      onFinishRecording
    });
  } catch {
    startMicrophoneSimulationFallback({
      sessionId,
      recordingSessionIdRef,
      isFinishingRecordingRef,
      simIntervalRef,
      setMicAudioLevel
    });
  }
}

