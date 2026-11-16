/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useSyncExternalStore } from 'react';
import type { TTSConnectorType } from '../utils/TtsConnector';
import type { VoiceRecognitionConnectorType } from '../utils/VoiceRecognitionConnector';
import {
  DEFAULT_SODA_MISTAKE_SELECTION,
  type SodaMistakeSelection
} from '../types/GameModels';

export type SpeechEvaluationOption = 'default' | 'always_right' | 'always_wrong';
export type RecordingPeriodOption = 'default' | '1s' | '3s';
export type BoardModeOption = 'auto' | 'syllables' | 'sentence';
export type HintModeOption = 'default' | 'skip';

export interface GameRulesConfigState {
  speechEvaluation: SpeechEvaluationOption;
  sodaMistakes: SodaMistakeSelection;
  recordingPeriod: RecordingPeriodOption;
  boardMode: BoardModeOption;
  hintMode: HintModeOption;
  ttsConnectorType: TTSConnectorType;
  voiceConnectorType: VoiceRecognitionConnectorType;
}

/**
 * Singleton configuration manager for in-game developer features and rules.
 */
export class GameRulesConfig {
  private static instance: GameRulesConfig;

  private state: GameRulesConfigState;
  private listeners: Set<() => void> = new Set();
  private snapshot: GameRulesConfigState;

  private constructor() {
    this.state = {
      speechEvaluation: 'default',
      sodaMistakes: { ...DEFAULT_SODA_MISTAKE_SELECTION },
      recordingPeriod: 'default',
      boardMode: 'auto',
      hintMode: 'default',
      ttsConnectorType: 'localTTS',
      voiceConnectorType: 'localVoiceProcessing'
    };
    this.snapshot = {
      ...this.state,
      sodaMistakes: { ...this.state.sodaMistakes }
    };
  }

  public static getInstance(): GameRulesConfig {
    if (!GameRulesConfig.instance) {
      GameRulesConfig.instance = new GameRulesConfig();
    }
    return GameRulesConfig.instance;
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): GameRulesConfigState => {
    return this.snapshot;
  };

  private notify(): void {
    this.snapshot = {
      ...this.state,
      sodaMistakes: { ...this.state.sodaMistakes }
    };
    for (const listener of this.listeners) {
      listener();
    }
  }

  public getSpeechEvaluation(): SpeechEvaluationOption {
    return this.state.speechEvaluation;
  }

  public setSpeechEvaluation(option: SpeechEvaluationOption): void {
    if (this.state.speechEvaluation === option) return;
    this.state.speechEvaluation = option;
    this.notify();
  }

  public getSodaMistakes(): SodaMistakeSelection {
    return this.state.sodaMistakes;
  }

  public setSodaMistakes(selection: SodaMistakeSelection): void {
    this.state.sodaMistakes = { ...selection };
    this.notify();
  }

  public getRecordingPeriod(): RecordingPeriodOption {
    return this.state.recordingPeriod;
  }

  public setRecordingPeriod(period: RecordingPeriodOption): void {
    if (this.state.recordingPeriod === period) return;
    this.state.recordingPeriod = period;
    this.notify();
  }

  public getBoardMode(): BoardModeOption {
    return this.state.boardMode;
  }

  public setBoardMode(mode: BoardModeOption): void {
    if (this.state.boardMode === mode) return;
    this.state.boardMode = mode;
    this.notify();
  }

  public getHintMode(): HintModeOption {
    return this.state.hintMode;
  }

  public setHintMode(mode: HintModeOption): void {
    if (this.state.hintMode === mode) return;
    this.state.hintMode = mode;
    this.notify();
  }

  public getTtsConnectorType(): TTSConnectorType {
    return this.state.ttsConnectorType;
  }

  public setTtsConnectorType(type: TTSConnectorType): void {
    if (this.state.ttsConnectorType === type) return;
    this.state.ttsConnectorType = type;
    this.notify();
  }

  public getVoiceConnectorType(): VoiceRecognitionConnectorType {
    return this.state.voiceConnectorType;
  }

  public setVoiceConnectorType(type: VoiceRecognitionConnectorType): void {
    if (this.state.voiceConnectorType === type) return;
    this.state.voiceConnectorType = type;
    this.notify();
  }

  public reset(): void {
    this.state = {
      speechEvaluation: 'default',
      sodaMistakes: { ...DEFAULT_SODA_MISTAKE_SELECTION },
      recordingPeriod: 'default',
      boardMode: 'auto',
      hintMode: 'default',
      ttsConnectorType: 'localTTS',
      voiceConnectorType: 'localVoiceProcessing'
    };
    this.notify();
  }
}

export const gameRulesConfig = GameRulesConfig.getInstance();

const GAME_RULES_ACTIONS = {
  setSpeechEvaluation: (opt: SpeechEvaluationOption) => gameRulesConfig.setSpeechEvaluation(opt),
  setSodaMistakes: (sel: SodaMistakeSelection) => gameRulesConfig.setSodaMistakes(sel),
  setRecordingPeriod: (opt: RecordingPeriodOption) => gameRulesConfig.setRecordingPeriod(opt),
  setBoardMode: (opt: BoardModeOption) => gameRulesConfig.setBoardMode(opt),
  setHintMode: (opt: HintModeOption) => gameRulesConfig.setHintMode(opt),
  setTtsConnectorType: (opt: TTSConnectorType) => gameRulesConfig.setTtsConnectorType(opt),
  setVoiceConnectorType: (opt: VoiceRecognitionConnectorType) =>
    gameRulesConfig.setVoiceConnectorType(opt),
  resetRules: () => gameRulesConfig.reset()
} as const;

/**
 * React hook to reactively subscribe to `gameRulesConfig` singleton state and actions.
 */
export function useGameRulesConfig(): GameRulesConfigState & typeof GAME_RULES_ACTIONS {
  const snapshot = useSyncExternalStore(gameRulesConfig.subscribe, gameRulesConfig.getSnapshot);

  return {
    ...snapshot,
    ...GAME_RULES_ACTIONS
  };
}
