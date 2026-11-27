/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useReducer, useCallback } from 'react';

/**
 * GameState - Replaces legacy ViewState with 5 deterministic pediatric speech therapy game states
 */
export type GameState = 'Preparing' | 'Hinting' | 'Idle' | 'Recording' | 'Evaluating';

/**
 * GameEvent - Supported transition events
 */
export type GameEvent =
  | { type: 'TRIGGER_PREPARE' }
  | { type: 'DATA_RECEIVED' }
  | { type: 'HINT_FINISHED' }
  | { type: 'TRIGGER_RECORD' }
  | { type: 'TRIGGER_HINT' }
  | { type: 'TRIGGER_SKIP' }
  | { type: 'RECORDING_FINISHED' }
  | { type: 'TRIGGER_TRY_AGAIN' }
  | { type: 'TRIGGER_NEXT_LEVEL' };

/**
 * Pure state machine transition reducer
 * - Preparing is entered on game start and when loading the next/skipped level (`TRIGGER_NEXT_LEVEL` or `TRIGGER_SKIP`).
 * - From Preparing, `DATA_RECEIVED` transitions to `Hinting` once the level's content and Cloud Storage audio are ready.
 */
export function gameStateMachineReducer(state: GameState, event: GameEvent): GameState {
  if (event.type === 'TRIGGER_PREPARE') {
    return 'Preparing';
  }

  switch (state) {
    case 'Preparing':
      // From Preparing: Auto change to Hinting when level data & audio are ready
      if (event.type === 'DATA_RECEIVED') {
        return 'Hinting';
      }
      return state;

    case 'Hinting':
      // From Hinting: Auto change to Idle when the hint is done (e.g. audio/timer finishes)
      if (event.type === 'HINT_FINISHED') {
        return 'Idle';
      }
      return state;

    case 'Idle':
      // From Idle:
      // User Trigger "Record" -> transitions to Recording
      if (event.type === 'TRIGGER_RECORD') {
        return 'Recording';
      }
      // User Trigger "Skip" -> transitions to Preparing to load the next level
      if (event.type === 'TRIGGER_SKIP') {
        return 'Preparing';
      }
      // User Trigger "Hinting" -> transitions to Hinting
      if (event.type === 'TRIGGER_HINT') {
        return 'Hinting';
      }
      return state;

    case 'Recording':
      // From Recording: Auto change to Evaluating when recording is done (async process)
      if (event.type === 'RECORDING_FINISHED') {
        return 'Evaluating';
      }
      return state;

    case 'Evaluating':
      // From Evaluating:
      // User Trigger "Try Again" -> transitions to Idle
      if (event.type === 'TRIGGER_TRY_AGAIN') {
        return 'Idle';
      }
      // User Trigger "Next level" or Auto-Skip at Attempt 5 -> transitions to Preparing to load the next level
      if (event.type === 'TRIGGER_NEXT_LEVEL' || event.type === 'TRIGGER_SKIP') {
        return 'Preparing';
      }
      return state;

    default:
      return state;
  }
}

/**
 * Custom React Hook for GameStateMachine
 */
export function useGameStateMachine(initialState: GameState = 'Preparing') {
  const [gameState, dispatch] = useReducer(gameStateMachineReducer, initialState);

  // Transition trigger callbacks
  const triggerPrepare = useCallback(() => {
    dispatch({ type: 'TRIGGER_PREPARE' });
  }, []);

  const onDataReceived = useCallback(() => {
    dispatch({ type: 'DATA_RECEIVED' });
  }, []);

  const onHintFinished = useCallback(() => {
    dispatch({ type: 'HINT_FINISHED' });
  }, []);

  const triggerRecord = useCallback(() => {
    dispatch({ type: 'TRIGGER_RECORD' });
  }, []);

  const triggerHint = useCallback(() => {
    dispatch({ type: 'TRIGGER_HINT' });
  }, []);

  const triggerSkip = useCallback(() => {
    dispatch({ type: 'TRIGGER_SKIP' });
  }, []);

  const onRecordingFinished = useCallback(() => {
    dispatch({ type: 'RECORDING_FINISHED' });
  }, []);

  const triggerTryAgain = useCallback(() => {
    dispatch({ type: 'TRIGGER_TRY_AGAIN' });
  }, []);

  const triggerNextLevel = useCallback(() => {
    dispatch({ type: 'TRIGGER_NEXT_LEVEL' });
  }, []);

  return {
    gameState,
    dispatch,
    // Status booleans
    isPreparing: gameState === 'Preparing',
    isHinting: gameState === 'Hinting',
    isIdle: gameState === 'Idle',
    isRecording: gameState === 'Recording',
    isEvaluating: gameState === 'Evaluating',
    // Triggers
    triggerPrepare,
    onDataReceived,
    onHintFinished,
    triggerRecord,
    triggerHint,
    triggerSkip,
    onRecordingFinished,
    triggerTryAgain,
    triggerNextLevel
  };
}
