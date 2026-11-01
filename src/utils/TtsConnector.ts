/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TTSDelegate = (word: string, onEnd?: () => void) => void;
export type TTSConnectorType = 'localTTS' | 'serverTTS';

/**
 * Local browser Web Speech API TTS implementation (toddler-friendly clear pronunciation)
 */
export function localTTS(word: string, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) setTimeout(onEnd, 1200);
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.rate = 0.85; // slightly slower for pediatric clarity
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
 * Server-side TTS placeholder that throws a not-implemented exception
 */
export function serverTTS(_word: string, _onEnd?: () => void): void {
  throw new Error('NotImplementedException: serverTTS is not implemented.');
}

/**
 * Class-based singleton managing the active TTS delegate (localTTS vs serverTTS)
 */
export class TTSConnector {
  private static instance: TTSConnector;

  public delegate: TTSDelegate = localTTS;
  private connectorType: TTSConnectorType = 'localTTS';

  private constructor() {}

  public static getInstance(): TTSConnector {
    if (!TTSConnector.instance) {
      TTSConnector.instance = new TTSConnector();
    }
    return TTSConnector.instance;
  }

  public setConnector(type: TTSConnectorType): void {
    this.connectorType = type;
    this.delegate = type === 'serverTTS' ? serverTTS : localTTS;
  }

  public getConnectorType(): TTSConnectorType {
    return this.connectorType;
  }

  public speak(word: string, onEnd?: () => void): void {
    try {
      this.delegate(word, onEnd);
    } catch (error) {
      console.warn('[TTSConnector] Active TTS delegate failed, falling back to localTTS:', error);
      try {
        localTTS(word, onEnd);
      } catch {
        if (onEnd) onEnd();
      }
    }
  }
}

export const ttsConnector = TTSConnector.getInstance();

/**
 * Invokes the currently configured TTS delegate on the singleton connector
 */
export function speakTherapyWord(word: string, onEnd?: () => void): void {
  ttsConnector.speak(word, onEnd);
}
