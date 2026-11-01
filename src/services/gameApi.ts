/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios from 'axios';
import {
  CourseData,
  buildWordEvaluationInputsFromLevel,
  createEmptySodaErrorDetail,
  parseWordSyllabus,
  type ContentsWord,
  type ContentsWordPhoneme,
  type ContentsWordResponse,
  type GameContentData,
  type GameContentPatchRequest,
  type GameContentResponse,
  type GameContentStatus,
  type GameProgress,
  type GameStartRequest,
  type GameStartResponse,
  type PatchableGameContentStatus,
  type SodaErrorDetail,
  type WordEvaluationInput
} from '../types/GameModels';

export type {
  GameStartRequest,
  GameStartResponse,
  GameProgress,
  GameContentData,
  GameContentResponse,
  GameContentStatus,
  PatchableGameContentStatus,
  GameContentPatchRequest,
  WordEvaluationInput,
  ContentsWord,
  ContentsWordResponse,
  ContentsWordPhoneme,
  SodaErrorDetail
};
export {
  parseWordSyllabus,
  createEmptySodaErrorDetail,
  buildWordEvaluationInputsFromLevel
};

export interface FastApiValidationErrorItem {
  loc?: Array<string | number>;
  msg: string;
  type?: string;
}

export interface FastApiErrorResponse {
  detail?: string | FastApiValidationErrorItem[];
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://127.0.0.1:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL.replace(/\/+$/, ''),
  headers: {
    'Content-Type': 'application/json'
  }
});

/**
 * Logs non-2xx server exceptions and network errors to the browser console for debugging.
 */
export function logServerException(endpointContext: string, error: unknown): void {
  if (axios.isAxiosError<FastApiErrorResponse>(error)) {
    const status = error.response?.status;
    const statusText = error.response?.statusText ?? '';
    const responseData = error.response?.data;
    const method = error.config?.method?.toUpperCase() ?? 'REQUEST';
    const url = error.config?.url ?? endpointContext;

    console.error(
      `[GameAPI Exception] ${method} ${url} returned status ${status ?? 'NO_RESPONSE'} ${statusText}:`,
      {
        status,
        detail: responseData?.detail ?? responseData,
        responseData,
        error
      }
    );
    return;
  }

  console.error(`[GameAPI Exception] ${endpointContext}:`, error);
}

/**
 * Extracts a human-readable error message from a FastAPI error response (`400`, `404`, `409`, `422`, etc.).
 * Handles both string details (`404`/`409`/`422`) and array details (Pydantic validation errors).
 */
export function extractFastApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<FastApiErrorResponse>(error)) {
    const status = error.response?.status;
    const detail = error.response?.data?.detail;

    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }

    if (Array.isArray(detail) && detail.length > 0) {
      const messages = detail.map((item) => {
        const location = item.loc ? item.loc.join('.') : '';
        return location ? `${location}: ${item.msg}` : item.msg;
      });
      return `Validation Error (${status ?? 422}): ${messages.join('; ')}`;
    }

    if (status) {
      return `Request failed with status ${status}: ${error.message}`;
    }

    return error.message || 'Network error while communicating with the game server.';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred while communicating with the game server.';
}

/**
 * Calls `POST /api/games/start` on the FastAPI backend to start a new game session.
 * Expects `201 Created` (or 2xx) and returns `GameStartResponse`.
 */
export async function startNewGame(payload: GameStartRequest): Promise<GameStartResponse> {
  const endpoint = '/api/games/start';
  try {
    console.log(`Sending New game Request (payload: ${payload})`)

    const response = await apiClient.post<GameStartResponse>(endpoint, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      validateStatus: (status) => status === 201 || (status >= 200 && status < 300)
    });

    console.log(`New Game Created , game_id : ${response.data.id}`)

    return response.data;
  } catch (error: unknown) {
    logServerException(`POST ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message);
  }
}

/**
 * Calls `GET /api/games/{game_id}/resume` on the FastAPI backend to resume an existing game session.
 * Returns `GameStartResponse`.
 */
export async function resumeGame(gameId: number): Promise<GameStartResponse> {
  const endpoint = `/api/games/${encodeURIComponent(gameId)}/resume`;
  console.log(`Sending Resume game Request (id: ${gameId})`)
  try {
    const response = await apiClient.get<GameStartResponse>(endpoint, {
      validateStatus: (status) => status >= 200 && status < 300
    });

    console.log(`Loaded Game, game_id : ${response.data.id}, Progress Id : ${response.data.progress.id}`)
    return response.data;
  } catch (error: unknown) {
    logServerException(`GET ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message);
  }
}

/**
 * Calls `PATCH /api/games/metadata/content` on the FastAPI backend to update a single level's
 * (`game_contents`) status, tried_attempts, and word-level SODA evaluation results.
 * Expects `200 OK` (or 2xx) and returns `GameContentResponse`.
 */
export async function patchGameContent(
  payload: GameContentPatchRequest
): Promise<GameContentResponse> {
  const endpoint = '/api/games/metadata/content';
  console.log(`Sending Game Content Patching , (id: ${payload.game_content_id}), to Status : ${payload.status}`)
  try {
    const response = await apiClient.patch<GameContentResponse>(endpoint, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      validateStatus: (status) => status === 200 || (status >= 200 && status < 300)
    });

    console.log(`Modified Content , (id: ${response.data.id}), New Status : ${response.data.status}`)
    return response.data;
  } catch (error: unknown) {
    logServerException(`PATCH ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message);
  }
}

/**
 * Convenience wrapper for completing a level (`status: "completed"`) with word-level SODA & PCC scores.
 */
export async function completeGameContentLevel(
  gameContentId: number,
  triedAttempts: number,
  words: WordEvaluationInput[]
): Promise<GameContentResponse> {
  console.log(`Create Game Completion, (id: ${gameContentId})`)
  return patchGameContent({
    game_content_id: gameContentId,
    status: 'completed',
    tried_attempts: Math.max(0, Math.floor(triedAttempts)),
    words
  });
}

/**
 * Convenience wrapper for skipping a level (`status: "skipped"`).
 */
export async function skipGameContentLevel(
  gameContentId: number,
  triedAttempts: number
): Promise<GameContentResponse> {
  return patchGameContent({
    game_content_id: gameContentId,
    status: 'skipped',
    tried_attempts: Math.max(0, Math.floor(triedAttempts)),
    words: []
  });
}

/**
 * Convenience helper that calls `startNewGame` and converts the response into a `CourseData` instance
 * with levels ordered by `response.game_content_ids` (so `response.game_content_ids[0]` is loaded first).
 */
export async function startNewGameCourse(payload: GameStartRequest): Promise<{
  response: GameStartResponse;
  courseData: CourseData;
}> {
  const response = await startNewGame(payload);
  const courseData = CourseData.fromGameStartResponse(response);
  return { response, courseData };
}

/**
 * Convenience helper that calls `resumeGame` (`GET /api/games/{game_id}/resume`) and converts the response into a `CourseData` instance.
 */
export async function resumeGameCourse(gameId: number): Promise<{
  response: GameStartResponse;
  courseData: CourseData;
}> {
  const response = await resumeGame(gameId);
  const courseData = CourseData.fromGameStartResponse(response);
  return { response, courseData };
}
