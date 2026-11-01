/* ========================================================================= */
/* GROUP 1: EVALUATION & TIMING HELPERS                                      */
/* ========================================================================= */

import type { RecordingPeriodOption, SpeechEvaluationOption } from "../components/ingame_components/sub_components/DeveloperFeature";

/**
 * Calculates effective recording duration in seconds based on Developer Feature setting.
 */
export function calculateEffectiveRecordingTime(
  recordingPeriod: RecordingPeriodOption,
  defaultMaxTime: number
): number {
  if (recordingPeriod === '1s') return 1;
  if (recordingPeriod === '3s') return 3;
  return defaultMaxTime;
}

/**
 * Computes pass/fail speech assessment based on Developer Feature speech evaluation settings.
 */
export function evaluateSpeechScore(speechEvaluation: SpeechEvaluationOption): boolean {
  if (speechEvaluation === 'always_right') return true;
  if (speechEvaluation === 'always_wrong') return false;
  // Default: Alternates or evaluates simulated score >= 60%
  const simulatedScore = Math.random() > 0.35 ? 85 : 45;
  return simulatedScore >= 60;
}