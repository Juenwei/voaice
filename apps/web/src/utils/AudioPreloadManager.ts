/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { GameContent, GameContentResponse } from '../types/GameModels';

const PRELOAD_TIMEOUT_MS = 4000;

/**
 * Singleton manager responsible for lazy-preloading and caching S3 audio files
 * (`sentence_audio_url`, `word.audio_url`, `word.syllable_audio_url[]`) per game level.
 */
export class AudioPreloadManager {
  private static instance: AudioPreloadManager;
  private cache = new Map<string, HTMLAudioElement>();
  private activeAudio: HTMLAudioElement | null = null;

  private constructor() {}

  public static getInstance(): AudioPreloadManager {
    if (!AudioPreloadManager.instance) {
      AudioPreloadManager.instance = new AudioPreloadManager();
    }
    return AudioPreloadManager.instance;
  }

  /**
   * Collects and preloads all non-null audio URLs for a given level from CLOUD storage.
   * Performs null/empty checks on `sentence_audio_url`, `word.audio_url`, and `word.syllable_audio_url`.
   */
  public async preloadLevelAudio(
    level: GameContent | GameContentResponse | null | undefined
  ): Promise<void> {
    if (!level) return;

    const urlsToPreload: string[] = [];

    // 1. Sentence audio URL (with null check)
    const sentenceUrl = level.sentence_audio_url ?? ('audio_url' in level ? level.audio_url : undefined);
    if (typeof sentenceUrl === 'string' && sentenceUrl.trim().length > 0) {
      urlsToPreload.push(sentenceUrl.trim());
    }

    // 2. Word & Syllable audio URLs (with null checks)
    if (Array.isArray(level.words)) {
      for (const wordObj of level.words) {
        if (!wordObj) continue;

        if (typeof wordObj.audio_url === 'string' && wordObj.audio_url.trim().length > 0) {
          urlsToPreload.push(wordObj.audio_url.trim());
        }

        if (Array.isArray(wordObj.syllable_audio_url)) {
          for (const sylUrl of wordObj.syllable_audio_url) {
            if (typeof sylUrl === 'string' && sylUrl.trim().length > 0) {
              urlsToPreload.push(sylUrl.trim());
            }
          }
        }
      }
    }

    // Deduplicate and filter out URLs that are already cached
    const uniqueNewUrls = Array.from(new Set(urlsToPreload)).filter(
      (url) => !this.cache.has(url)
    );

    if (uniqueNewUrls.length === 0) return;

    await Promise.allSettled(
      uniqueNewUrls.map(
        (url) =>
          new Promise<void>((resolve) => {
            const audio = new Audio();
            audio.preload = 'auto';

            let isSettled = false;
            const finalize = (shouldCache: boolean) => {
              if (isSettled) return;
              isSettled = true;
              clearTimeout(timer);
              audio.oncanplaythrough = null;
              audio.onloadeddata = null;
              audio.onerror = null;

              if (shouldCache) {
                this.cache.set(url, audio);
              }
              resolve();
            };

            const timer = setTimeout(() => {
              console.warn(`[AudioPreloadManager] Preload timeout (${PRELOAD_TIMEOUT_MS}ms): ${url}`);
              finalize(false);
            }, PRELOAD_TIMEOUT_MS);

            audio.oncanplaythrough = () => finalize(true);
            audio.onloadeddata = () => finalize(true);
            audio.onerror = () => {
              console.warn(`[AudioPreloadManager] Failed to preload audio from Cloud: ${url}`);
              finalize(false);
            };

            audio.src = url;
            audio.load();
          })
      )
    );
  }

  /**
   * Stops any currently playing audio.
   */
  public stop(): void {
    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
      this.activeAudio = null;
    }
  }

  /**
   * Plays an audio URL from the preload cache (or streams it if not yet cached).
   * Invokes `onFallback` if playback fails so callers can gracefully fall back to `localTTS`.
   */
  public play(
    url: string,
    onEnd?: () => void,
    onFallback?: () => void
  ): boolean {
    const trimmedUrl = url?.trim();
    if (!trimmedUrl) return false;

    this.stop();

    const audio = this.cache.get(trimmedUrl) ?? new Audio(trimmedUrl);
    this.activeAudio = audio;

    try {
      audio.currentTime = 0;
    } catch {
      // Ignore if metadata is not yet initialized
    }

    let settled = false;
    const handleSuccessEnd = () => {
      if (settled) return;
      settled = true;
      if (this.activeAudio === audio) {
        this.activeAudio = null;
      }
      if (onEnd) onEnd();
    };

    const handleFailure = (err?: unknown) => {
      if (settled) return;
      settled = true;
      if (this.activeAudio === audio) {
        this.activeAudio = null;
      }
      console.warn(
        `[AudioPreloadManager] audio playback error for "${trimmedUrl}", falling back to localTTS:`,
        err
      );
      if (onFallback) {
        onFallback();
      } else if (onEnd) {
        onEnd();
      }
    };

    audio.onended = handleSuccessEnd;
    audio.onerror = (e) => handleFailure(e);

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        handleFailure(err);
      });
    }

    return true;
  }

  public has(url: string): boolean {
    return this.cache.has(url.trim());
  }

  public clear(): void {
    this.stop();
    this.cache.clear();
  }
}

export const audioPreloadManager = AudioPreloadManager.getInstance();
