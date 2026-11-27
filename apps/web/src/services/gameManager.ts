/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useSyncExternalStore } from 'react';
import { initialMascotData } from '../data/game_mock/MockData';
import type { Child } from '../data/mock-data';
import {
  ChildUser,
  CourseData,
  GameContent,
  MascotData,
  buildWordEvaluationInputsFromLevel,
  hasAnySodaMistakeSelected,
  type GameCompletionResponse,
  type GameContentData,
  type GameContentResponse,
  type PatchableGameContentStatus,
  type ServerVoiceEvaluationResponse,
  type SodaMistakeSelection,
  type WordEvaluationInput
} from '../types/GameModels';
import type { StarCount } from '../components/ingame_components/overlays/LevelResultOverlay';
import {
  completeGameContentLevel,
  createGameCompletion,
  incompleteGameContentAttempt,
  skipGameContentLevel
} from './gameApi';
import { gameRulesConfig } from './gameRulesConfig';
import { addChildStars } from './childService';

/** Fired after `PATCH /children/{id}/stars` succeeds, with the server's new total. */
export type ChildStarsSyncedListener = (childId: number, accumulatedStars: number) => void;

export interface GameManagerState {
  courseData: CourseData;
  currentLevel: GameContent;
  childUser: ChildUser;
  mascotData: MascotData;
  attemptsCount: number;
  earnedStars: StarCount;
  completionData: GameCompletionResponse | null;
  isStartingSession: boolean;
  apiError: string | null;
  recordedLevelSodaMistakes: SodaMistakeSelection | null;
}

/**
 * Maps a Child profile from ChildContext into an in-game ChildUser model.
 */
export function createChildUserFromChild(child: Child | null | undefined): ChildUser {
  if (!child) {
    return new ChildUser(0, 'Child', 0, 0, new Date(), 0, '🧒');
  }

  const birthDate = child.dateOfBirth
    ? new Date(`${child.dateOfBirth.slice(0, 10)}T00:00:00`)
    : new Date();
  const today = new Date();
  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();
  if (today.getDate() < birthDate.getDate()) {
    months--;
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  const enrolledDate = child.createdAt ? new Date(child.createdAt) : new Date();

  return new ChildUser(
    Number(child.id) || 0,
    child.name || 'Child',
    Math.max(0, years),
    Math.max(0, months),
    enrolledDate,
    child.starsEarned ?? 0,
    child.avatarUrl || child.img || '🧒'
  );
}

/**
 * Singleton Game Manager holding game and active child data, progress,
 * and backend mutation logic.
 */
export class GameManager {
  private static instance: GameManager;

  private state: GameManagerState;
  private listeners: Set<() => void> = new Set();
  private snapshot: GameManagerState;
  private pendingOperations: Set<Promise<unknown>> = new Set();
  private activeChildId: string | null = null;
  private starsSyncedListeners: Set<ChildStarsSyncedListener> = new Set();

  private constructor() {
    const initialCourse = new CourseData([], 0);
    this.state = {
      courseData: initialCourse,
      currentLevel: initialCourse.getCurrentLevel(),
      childUser: createChildUserFromChild(null),
      mascotData: initialMascotData,
      attemptsCount: 0,
      earnedStars: 4,
      completionData: null,
      isStartingSession: true,
      apiError: null,
      recordedLevelSodaMistakes: null
    };

    this.snapshot = { ...this.state };

    // Listen to star arrival anywhere in the application window to increment stars
    if (typeof window !== 'undefined') {
      window.addEventListener('star-arrived', this.handleStarArrived);
    }
  }

  public static getInstance(): GameManager {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }

  private handleStarArrived = (): void => {
    this.incrementChildStars();
  };

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): GameManagerState => {
    return this.snapshot;
  };

  private notify(): void {
    this.snapshot = {
      ...this.state,
      currentLevel: this.state.courseData.getCurrentLevel()
    };
    for (const listener of this.listeners) {
      listener();
    }
  }

  // =========================================================================
  // Undone / In-flight Async Process Tracking
  // =========================================================================

  public trackOperation<T>(promise: Promise<T>): Promise<T> {
    this.pendingOperations.add(promise);
    promise.finally(() => {
      this.pendingOperations.delete(promise);
    });
    return promise;
  }

  public async awaitPendingOperations(timeoutMs = 8000): Promise<void> {
    if (this.pendingOperations.size === 0) return;
    const allPending = Array.from(this.pendingOperations);
    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, timeoutMs));
    await Promise.race([Promise.allSettled(allPending), timeoutPromise]);
  }

  // =========================================================================
  // Getters & Synchronous Setters
  // =========================================================================

  public getCourseData(): CourseData {
    return this.state.courseData;
  }

  public setCourseData(courseData: CourseData): void {
    this.state.courseData = courseData;
    this.state.currentLevel = courseData.getCurrentLevel();
    this.notify();
  }

  public getCurrentLevel(): GameContent {
    return this.state.courseData.getCurrentLevel();
  }

  public getChildUser(): ChildUser {
    return this.state.childUser;
  }

  public setChildUser(childUser: ChildUser): void {
    this.state.childUser = childUser;
    this.notify();
  }

  public syncActiveChild(activeChild: Child | null): void {
    const currentId = activeChild ? String(activeChild.id) : null;
    if (currentId !== this.activeChildId) {
      this.activeChildId = currentId;
      this.state.childUser = createChildUserFromChild(activeChild);
      this.notify();
    }
  }

  public incrementChildStars(): void {
    const prev = this.state.childUser;
    this.state.childUser = new ChildUser(
      prev.id,
      prev.name,
      prev.age_year,
      prev.age_month,
      prev.date_enrolled,
      prev.progress_star_count + 1,
      prev.icon_link
    );
    this.notify();
  }

  public getAttemptsCount(): number {
    return this.state.attemptsCount;
  }

  // =========================================================================
  // Accumulated Stars Persistence (PATCH /children/{child_id}/stars)
  // =========================================================================

  public onChildStarsSynced = (listener: ChildStarsSyncedListener): (() => void) => {
    this.starsSyncedListeners.add(listener);
    return () => {
      this.starsSyncedListeners.delete(listener);
    };
  };

  /**
   * Adds the stars earned on a completed level to the child's `accumulated_stars` on the server.
   * Non-blocking: failures are logged and surfaced via `apiError`, never thrown, so level
   * progression continues (the level result itself is already persisted).
   * The local header count is still driven by the flying-star animation (`star-arrived`).
   */
  public awardLevelStars(amount: number): Promise<void> {
    const stars = Math.max(0, Math.floor(amount));
    const childId = this.state.courseData.child_id || this.state.childUser.id;

    if (stars <= 0 || !childId || childId <= 0) {
      return Promise.resolve();
    }

    const opPromise = (async () => {
      try {
        const updatedChild = await addChildStars(childId, stars);
        console.log(
          `[GameManager] Added ${stars} star(s) to child ${childId}; accumulated_stars=${updatedChild.starsEarned}`
        );
        for (const listener of this.starsSyncedListeners) {
          listener(childId, updatedChild.starsEarned);
        }
      } catch (err: unknown) {
        console.error(`[GameManager] Failed to add ${stars} star(s) to child ${childId}:`, err);
        this.setApiError(
          err instanceof Error
            ? `Stars could not be saved: ${err.message}`
            : 'Stars could not be saved to the server.'
        );
      }
    })();

    return this.trackOperation(opPromise);
  }

  public setAttemptsCount(updater: number | ((prev: number) => number)): void {
    const next = typeof updater === 'function' ? updater(this.state.attemptsCount) : updater;
    if (this.state.attemptsCount === next) return;
    this.state.attemptsCount = next;
    this.notify();
  }

  public getEarnedStars(): StarCount {
    return this.state.earnedStars;
  }

  public setEarnedStars(stars: StarCount): void {
    if (this.state.earnedStars === stars) return;
    this.state.earnedStars = stars;
    this.notify();
  }

  public getCompletionData(): GameCompletionResponse | null {
    return this.state.completionData;
  }

  public setCompletionData(data: GameCompletionResponse | null): void {
    this.state.completionData = data;
    this.notify();
  }

  public isStartingSession(): boolean {
    return this.state.isStartingSession;
  }

  public setIsStartingSession(starting: boolean): void {
    if (this.state.isStartingSession === starting) return;
    this.state.isStartingSession = starting;
    this.notify();
  }

  public getApiError(): string | null {
    return this.state.apiError;
  }

  public setApiError(error: string | null): void {
    if (this.state.apiError === error) return;
    this.state.apiError = error;
    this.notify();
  }

  public getRecordedLevelSodaMistakes(): SodaMistakeSelection | null {
    return this.state.recordedLevelSodaMistakes;
  }

  public recordLevelSodaMistake(selection: SodaMistakeSelection): void {
    const prev = this.state.recordedLevelSodaMistakes;
    if (!prev) {
      this.state.recordedLevelSodaMistakes = { ...selection };
    } else {
      this.state.recordedLevelSodaMistakes = {
        substitution: prev.substitution || selection.substitution,
        omission: prev.omission || selection.omission,
        distortion: prev.distortion || selection.distortion,
        addition: prev.addition || selection.addition
      };
    }
    this.notify();
  }

  public clearLevelSodaMistakes(): void {
    if (this.state.recordedLevelSodaMistakes !== null) {
      this.state.recordedLevelSodaMistakes = null;
      this.notify();
    }
  }

  // =========================================================================
  // Level Progression & Mutation Actions
  // =========================================================================

  public requeueCurrentLevel(): boolean {
    const currentLevel = this.getCurrentLevel();
    if (!currentLevel || currentLevel.id === 0) return false;
    const requeued = this.state.courseData.requeueLevel(currentLevel.id);
    if (requeued) {
      this.setCourseData(
        new CourseData(
          this.state.courseData.levels,
          this.state.courseData.current_progress,
          this.state.courseData.id,
          this.state.courseData.child_id,
          this.state.courseData.ref_game_id,
          this.state.courseData.ref_category_id,
          this.state.courseData.progress,
          this.state.courseData.game_content_ids,
          this.state.courseData.retriedLevelIds
        )
      );
    }
    return requeued;
  }

  public async submitLevelResult(params: {
    status: PatchableGameContentStatus;
    effectiveAttempts: number;
    customWords?: WordEvaluationInput[];
    voiceConnectorType?: string;
    requeueOnSkip?: boolean;
  }): Promise<GameContentResponse | null> {
    const currentLevel = this.getCurrentLevel();
    if (!currentLevel || currentLevel.id === 0) return null;

    this.setApiError(null);
    const clampedAttempts = Math.max(1, Math.min(5, Math.floor(params.effectiveAttempts || 1)));

    const activeLevelSoda =
      params.voiceConnectorType === 'localVoiceProcessing'
        ? (this.state.recordedLevelSodaMistakes ??
          (hasAnySodaMistakeSelected(gameRulesConfig.getSodaMistakes())
            ? gameRulesConfig.getSodaMistakes()
            : null))
        : null;

    const wordsPayload =
      params.customWords ??
      (params.status === 'completed'
        ? buildWordEvaluationInputsFromLevel(currentLevel, 85, null, {
            status: 'completed',
            attempt: clampedAttempts
          })
        : params.status === 'incomplete'
        ? buildWordEvaluationInputsFromLevel(currentLevel, 40, activeLevelSoda, {
            status: 'incomplete',
            attempt: clampedAttempts
          })
        : activeLevelSoda
        ? buildWordEvaluationInputsFromLevel(currentLevel, 0, activeLevelSoda, {
            status: 'skipped',
            attempt: clampedAttempts
          })
        : []);

    const opPromise = (async () => {
      let updatedContent: GameContentResponse;
      if (params.status === 'completed') {
        updatedContent = await completeGameContentLevel(
          currentLevel.id,
          clampedAttempts,
          wordsPayload
        );
      } else if (params.status === 'incomplete') {
        updatedContent = await incompleteGameContentAttempt(
          currentLevel.id,
          clampedAttempts,
          wordsPayload
        );
      } else {
        updatedContent = await skipGameContentLevel(
          currentLevel.id,
          Math.max(3, clampedAttempts),
          wordsPayload
        );
      }

      this.state.recordedLevelSodaMistakes = null;

      if (params.status === 'completed') {
        // Non-blocking: add the stars shown in LevelResultOverlay to accumulated_stars
        void this.awardLevelStars(this.state.earnedStars);
      }

      if (params.status === 'skipped' && params.requeueOnSkip !== false) {
        this.state.courseData.requeueLevel(currentLevel.id);
      }

      if (updatedContent) {
        const syncedLevel = GameContent.fromApi(updatedContent);
        this.setCourseData(
          new CourseData(
            this.state.courseData.levels.map((lvl) =>
              lvl.id === syncedLevel.id ? syncedLevel : lvl
            ),
            this.state.courseData.current_progress,
            this.state.courseData.id,
            this.state.courseData.child_id,
            this.state.courseData.ref_game_id,
            this.state.courseData.ref_category_id,
            this.state.courseData.progress,
            this.state.courseData.game_content_ids,
            this.state.courseData.retriedLevelIds
          )
        );
      }

      return updatedContent;
    })();

    return this.trackOperation(opPromise);
  }

  public async recordGameCompletion(gameId: number): Promise<GameCompletionResponse | null> {
    const opPromise = (async () => {
      const record = await createGameCompletion(gameId);
      this.setCompletionData(record);
      return record;
    })();

    return this.trackOperation(opPromise);
  }

  public syncLevelFromServerEvaluation(
    evalResult: ServerVoiceEvaluationResponse,
    fallbackStatus: 'completed' | 'incomplete'
  ): void {
    const currentLevel = this.getCurrentLevel();
    if (!currentLevel || currentLevel.id === 0) return;

    const rawUpdated: GameContentData =
      evalResult.modified_content ??
      evalResult.updated_content ?? {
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
        tried_attempts: evalResult.tried_attempts ?? Math.max(1, this.state.attemptsCount),
        sentence_pcc_score:
          evalResult.sentence_pcc_score !== undefined
            ? evalResult.sentence_pcc_score
            : typeof evalResult.word_accuracy_score === 'number'
            ? evalResult.word_accuracy_score
            : currentLevel.sentence_pcc_score,
        words: Array.isArray(evalResult.words) ? evalResult.words : currentLevel.words
      };

    const syncedLevel = GameContent.fromApi(rawUpdated);
    this.setCourseData(this.state.courseData.upsertLevel(syncedLevel));

    const rawStars =
      typeof evalResult.star_received === 'number'
        ? evalResult.star_received
        : evalResult.earned_stars;

    if (typeof rawStars === 'number' && Number.isFinite(rawStars) && rawStars >= 0) {
      const clamped = Math.max(1, Math.min(4, Math.round(rawStars))) as StarCount;
      this.setEarnedStars(clamped);
    } else {
      this.setEarnedStars(fallbackStatus === 'completed' ? 4 : 1);
    }

    // Server evaluation already marked the level 'completed' (no separate PATCH), so award stars here
    if (fallbackStatus === 'completed') {
      const starsToAward =
        typeof rawStars === 'number' && Number.isFinite(rawStars) && rawStars >= 0
          ? Math.max(0, Math.min(4, Math.round(rawStars)))
          : this.state.earnedStars;
      void this.awardLevelStars(starsToAward);
    }
  }

  // =========================================================================
  // Cleaning & Tear-Down (Awaits Undone Processes Before Clean Up)
  // =========================================================================

  public async cleanUpAndReset(): Promise<void> {
    console.log('[GameManager] Starting clean up: awaiting any in-flight processes...');
    await this.awaitPendingOperations();

    console.log('[GameManager] Undone processes resolved. Resetting game data...');
    this.reset();
  }

  public reset(): void {
    const emptyCourse = new CourseData([], 0);
    this.state = {
      courseData: emptyCourse,
      currentLevel: emptyCourse.getCurrentLevel(),
      childUser: createChildUserFromChild(null),
      mascotData: initialMascotData,
      attemptsCount: 0,
      earnedStars: 4,
      completionData: null,
      isStartingSession: false,
      apiError: null,
      recordedLevelSodaMistakes: null
    };
    this.activeChildId = null;
    this.notify();
  }
}

export const gameManager = GameManager.getInstance();

const GAME_MANAGER_ACTIONS = {
  setCourseData: (courseData: CourseData) => gameManager.setCourseData(courseData),
  setChildUser: (childUser: ChildUser) => gameManager.setChildUser(childUser),
  syncActiveChild: (child: Child | null) => gameManager.syncActiveChild(child),
  incrementChildStars: () => gameManager.incrementChildStars(),
  setAttemptsCount: (updater: number | ((prev: number) => number)) =>
    gameManager.setAttemptsCount(updater),
  setEarnedStars: (stars: StarCount) => gameManager.setEarnedStars(stars),
  setCompletionData: (data: GameCompletionResponse | null) => gameManager.setCompletionData(data),
  setIsStartingSession: (starting: boolean) => gameManager.setIsStartingSession(starting),
  setApiError: (error: string | null) => gameManager.setApiError(error),
  recordLevelSodaMistake: (selection: SodaMistakeSelection) =>
    gameManager.recordLevelSodaMistake(selection),
  clearLevelSodaMistakes: () => gameManager.clearLevelSodaMistakes(),
  requeueCurrentLevel: () => gameManager.requeueCurrentLevel(),
  submitLevelResult: gameManager.submitLevelResult.bind(gameManager),
  recordGameCompletion: gameManager.recordGameCompletion.bind(gameManager),
  syncLevelFromServerEvaluation: gameManager.syncLevelFromServerEvaluation.bind(gameManager),
  cleanUpAndReset: gameManager.cleanUpAndReset.bind(gameManager),
  resetGame: gameManager.reset.bind(gameManager)
} as const;

/**
 * React hook to reactively subscribe to `gameManager` singleton state and actions.
 */
export function useGameManager(): GameManagerState & typeof GAME_MANAGER_ACTIONS {
  const snapshot = useSyncExternalStore(gameManager.subscribe, gameManager.getSnapshot);

  return {
    ...snapshot,
    ...GAME_MANAGER_ACTIONS
  };
}
