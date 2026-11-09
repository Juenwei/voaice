/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TTSMode, TTSSpeed } from '../services/gameApi';
import { audioPreloadManager } from './AudioPreloadManager';

export type TTSConnectorType = 'localTTS' | 'serverTTS';

/**
 * Local browser Web Speech API TTS implementation (toddler-friendly clear pronunciation).
 * Used as the fallback whenever S3 audio is null, missing, or fails to play.
 */
export function localTTS(
  word: string,
  onEnd?: () => void,
  options?: { mode?: TTSMode; speed?: TTSSpeed }
): void {
  audioPreloadManager.stop();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) setTimeout(onEnd, 1200);
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    const speedMap: Record<TTSSpeed, number> = {
      '1': 0.65,
      '2': 0.85,
      '3': 1.0
    };
    utterance.rate = options?.speed ? speedMap[options.speed] : 0.85; // slightly slower for pediatric clarity
    utterance.pitch = 1.25; // warmer, friendly pediatric pitch
    utterance.lang = 'en-US';

    const voices = window.speechSynthesis.getVoices();
    const friendlyVoice = voices.find(
      (v) =>
        v.lang.startsWith('en') &&
        (v.name.includes('Natural') ||
          v.name.includes('Samantha') ||
          v.name.includes('Google') ||
          v.name.includes('Zira'))
    );
    if (friendlyVoice) {
      utterance.voice = friendlyVoice;
    }

    let endCallbackFired = false;
    const triggerEnd = () => {
      if (!endCallbackFired) {
        endCallbackFired = true;
        if (onEnd) onEnd();
      }
    };

    utterance.onend = () => {
      triggerEnd();
    };

    utterance.onerror = (e) => {
      // Do not trigger onEnd if canceled or interrupted by another utterance to avoid re-entrancy loops
      if (e.error === 'interrupted' || e.error === 'canceled') {
        return;
      }
      triggerEnd();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    if (onEnd) setTimeout(onEnd, 1200);
  }
}

/**
 * Singleton managing TTS playback:
 * Primary: Preloaded S3 audio from `audioPreloadManager`
 * Fallback: Browser `localTTS` using the word text
 */
export class TTSConnector {
  private static instance: TTSConnector;
  private connectorType: TTSConnectorType = 'serverTTS';

  private constructor() {}

  public static getInstance(): TTSConnector {
    if (!TTSConnector.instance) {
      TTSConnector.instance = new TTSConnector();
    }
    return TTSConnector.instance;
  }

  public setConnector(type: TTSConnectorType): void {
    this.connectorType = type;
  }

  public getConnectorType(): TTSConnectorType {
    return this.connectorType;
  }

  public speak(
    word: string,
    audioUrl?: string | null,
    onEnd?: () => void,
    options?: { mode?: TTSMode; speed?: TTSSpeed }
  ): void {
    const trimmedUrl = typeof audioUrl === 'string' ? audioUrl.trim() : '';

    // 1. Primary: Play preloaded S3 audio if URL is valid (unless explicitly forced to localTTS in dev panel)
    if (this.connectorType !== 'localTTS' && trimmedUrl.length > 0) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }

      const played = audioPreloadManager.play(trimmedUrl, onEnd, () => {
        localTTS(word, onEnd, options);
      });
      if (played) return;
    }

    // 2. Fallback: Browser Web Speech API (localTTS) using the word text
    localTTS(word, onEnd, options);
  }
}

export const ttsConnector = TTSConnector.getInstance();

/**
 * Plays the preloaded S3 audio (`audioUrl`) if available, falling back to `localTTS(word)`.
 */
export function speakTherapyWord(
  word: string,
  audioUrl?: string | null,
  onEnd?: () => void,
  options?: { mode?: TTSMode; speed?: TTSSpeed }
): void {
  ttsConnector.speak(word, audioUrl, onEnd, options);
}
