/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios from 'axios';
import type { GeneratedGameContent, GeneratedGameWord } from './activityApi';
import {
  buildWordEvaluationInputsFromLevel,
  createEmptySodaErrorDetail,
  doesLevelNeedAudioGeneration,
  parseWordSyllabus,
  selectHighestImpactSodaError,
  type ContentsWord,
  type ContentsWordPhoneme,
  type ContentsWordResponse,
  type ContentsWordPhonemeResponse,
  type GameContentData,
  type GameContentPatchItem,
  type GameContentPatchRequest,
  type GameContentResponse,
  type GameContentStatus,
  type GameProgress,
  type GameProgressResponse,
  type GameStartRequest,
  type GameStartResponse,
  type GameCompletionResponse,
  type RefGameResponse,
  type PatchableGameContentStatus,
  type SodaErrorDetail,
  type SodaErrorEntry,
  type SodaErrorType,
  type WordEvaluationInput,
  type TTSMode,
  type TTSSpeed,
  type TTSRequest,
  type VTTResponse,
  type ServerVoiceEvaluationResponse
} from '../types/GameModels';

export type {
  GameStartRequest,
  GameStartResponse,
  GameCompletionResponse,
  RefGameResponse,
  GameProgress,
  GameProgressResponse,
  GameContentData,
  GameContentResponse,
  GameContentStatus,
  PatchableGameContentStatus,
  GameContentPatchItem,
  GameContentPatchRequest,
  WordEvaluationInput,
  ContentsWord,
  ContentsWordResponse,
  ContentsWordPhoneme,
  ContentsWordPhonemeResponse,
  SodaErrorDetail,
  SodaErrorEntry,
  SodaErrorType,
  TTSMode,
  TTSSpeed,
  TTSRequest,
  VTTResponse,
  ServerVoiceEvaluationResponse
};
export {
  parseWordSyllabus,
  doesLevelNeedAudioGeneration,
  createEmptySodaErrorDetail,
  selectHighestImpactSodaError,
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

// Interceptor to prevent duplicate '/api/v1' if baseURL already ends with '/api/v1' and request path starts with '/api/v1'
apiClient.interceptors.request.use((config) => {
  if (config.url) {
    const base = config.baseURL || '';
    if (base.endsWith('/api/v1') && config.url.startsWith('/api/v1')) {
      config.url = config.url.replace(/^\/?api\/v1/, '');
    }
  }
  return config;
});

export const axiosInstance = apiClient;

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
 * Sanitizes level items in generated_content to ensure words array does not contain
 * duplicate GeneratedGameWord entries beyond what the sentence specifies.
 * - Single-word questions (e.g. "Apple"): guarantees words contains at most 1 item.
 * - Multi-word sentences (e.g. "Eat red apple"): limits duplicates to actual word occurrences in sentence.
 */
export function sanitizeGeneratedContent<T = GeneratedGameContent>(
  generatedContent: T[] | unknown[]
): T[] {
  if (!Array.isArray(generatedContent)) {
    return [];
  }

  return generatedContent.map((rawLevel) => {
    if (!rawLevel || typeof rawLevel !== 'object') {
      return rawLevel as T;
    }

    const level = rawLevel as Partial<GeneratedGameContent>;
    const sentence = typeof level.sentence === 'string' ? level.sentence.trim() : '';
    const rawWords = Array.isArray(level.words) ? (level.words as GeneratedGameWord[]) : [];

    if (rawWords.length <= 1) {
      return {
        ...level,
        sentence,
        words: rawWords
      } as unknown as T;
    }

    // Split sentence into word tokens (removing punctuation)
    const sentenceTokens = sentence
      .split(/\s+/)
      .map((token: string) => token.replace(/^[^\w]+|[^\w]+$/g, '').toLowerCase())
      .filter(Boolean);

    // If the sentence is a single word, words must have at most 1 item
    if (sentenceTokens.length <= 1) {
      const targetToken = sentenceTokens[0] ?? '';
      const matchedWord =
        rawWords.find((w) => {
          const wStr = typeof w?.word === 'string' ? w.word.trim().toLowerCase() : '';
          return wStr === targetToken;
        }) ?? rawWords[0];

      return {
        ...level,
        sentence,
        words: matchedWord ? [matchedWord] : []
      } as unknown as T;
    }

    // Multi-word sentence: allow at most the count of times each word appears in the sentence
    const tokenCounts = new Map<string, number>();
    sentenceTokens.forEach((tok: string) => {
      tokenCounts.set(tok, (tokenCounts.get(tok) || 0) + 1);
    });

    const seenCounts = new Map<string, number>();
    const deduplicatedWords: GeneratedGameWord[] = [];

    for (const w of rawWords) {
      const cleanWord = typeof w?.word === 'string' ? w.word.trim().toLowerCase() : '';
      const maxAllowed = tokenCounts.get(cleanWord) ?? 1;
      const currentSeen = seenCounts.get(cleanWord) || 0;

      if (currentSeen < maxAllowed) {
        seenCounts.set(cleanWord, currentSeen + 1);
        deduplicatedWords.push(w);
      }
    }

    return {
      ...level,
      sentence,
      words: deduplicatedWords.length > 0 ? deduplicatedWords : rawWords.slice(0, sentenceTokens.length)
    } as unknown as T;
  });
}

/**
 * 1. Start a new game and retrieve initial contents with audio URLs.
 */
export const startNewGame = async (payload: {
  child_id: number;
  ref_game_id: number;
  ref_category: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  generated_content: any[];
} | GameStartRequest): Promise<GameStartResponse> => {
  const endpoint = '/api/v1/games/start';
  try {
    const sanitizedContent = sanitizeGeneratedContent(payload.generated_content ?? []);
    const sanitizedPayload = {
      ...payload,
      generated_content: sanitizedContent
    };

    console.log(`Sending New game Request (payload:`, sanitizedPayload, `)`);

    const response = await axiosInstance.post<GameStartResponse>(endpoint, sanitizedPayload, {
      headers: {
        'Content-Type': 'application/json'
      },
      validateStatus: (status) => status === 201 || (status >= 200 && status < 300)
    });

    console.log(`New Game Created , game_id : ${response.data.id}`);

    return response.data;
  } catch (error: unknown) {
    logServerException(`POST ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
};

/**
 * 2. Resume an existing game session by game_id.
 */
export const getResumeGameSession = async (gameId: number): Promise<GameStartResponse> => {
  const endpoint = `/api/v1/games/${encodeURIComponent(gameId)}/resume`;
  console.log(`Sending Resume game Request (id: ${gameId})`);
  try {
    const response = await axiosInstance.get<GameStartResponse>(endpoint, {
      validateStatus: (status) => status >= 200 && status < 300
    });

    console.log(
      `Loaded Game, game_id : ${response.data.id}, Progress Id : ${response.data.progress?.id ?? response.data.progress}`
    );
    return response.data;
  } catch (error: unknown) {
    logServerException(`GET ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
};

/**
 * Backward compatibility alias for getResumeGameSession.
 */
export const resumeGame = getResumeGameSession;

/**
 * 3. Fetch a single game content level by game_content_id (`GET /api/v1/games/content/{game_content_id}`).
 */
export async function getGameContentById(gameContentId: number): Promise<GameContentResponse> {
  const endpoint = `/api/v1/games/content/${encodeURIComponent(gameContentId)}`;
  console.log(`Sending Get Game Content Request (id: ${gameContentId})`);
  try {
    const response = await apiClient.get<GameContentResponse>(endpoint, {
      validateStatus: (status) => status >= 200 && status < 300
    });
    return response.data;
  } catch (error: unknown) {
    logServerException(`GET ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
}

/**
 * 4. Generate and upload missing 3-tier Gemini LLM TTS audio to Cloud Storage for a single game_content_id
 * (`POST /api/v1/tts/content/{game_content_id}`).
 */
export async function generateGameContentAudio(
  gameContentId: number,
  speed: 'slow' | 'normal' = 'normal'
): Promise<GameContentResponse> {
  const endpoint = `/api/v1/tts/content/${encodeURIComponent(gameContentId)}?speed=${encodeURIComponent(speed)}`;
  console.log(`Sending Generate Game Content Audio Request (id: ${gameContentId}, speed: ${speed})`);
  try {
    const response = await apiClient.post<GameContentResponse>(endpoint, undefined, {
      headers: {
        'Content-Type': 'application/json'
      },
      validateStatus: (status) => status >= 200 && status < 300
    });
    return response.data;
  } catch (error: unknown) {
    logServerException(`POST ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
}



/**
 * Calls `PATCH /api/v1/games/content/{game_content_id}` on the FastAPI backend to update a single level's
 * (`game_contents`) status, tried_attempts, and word-level SODA evaluation results.
 * Expects `200 OK` (or 2xx) and returns `GameContentResponse`.
 */
export async function patchGameContent(
  payload: GameContentPatchRequest
): Promise<GameContentResponse> {
  const endpoint = `/api/v1/games/content/${encodeURIComponent(payload.game_content_id)}`;
  const body: GameContentPatchItem = {
    status: payload.status,
    tried_attempts: Math.max(1, Math.min(5, Math.floor(payload.tried_attempts || 1))),
    words: payload.words ?? []
  };
  console.log(
    `Sending Game Content Patching (id: ${payload.game_content_id}), Status: ${body.status}, Attempt: ${body.tried_attempts}`
  );
  try {
    const response = await apiClient.patch<GameContentResponse>(endpoint, body, {
      headers: {
        'Content-Type': 'application/json'
      },
      validateStatus: (status) => status === 200 || (status >= 200 && status < 300)
    });

    console.log(
      `Modified Content (id: ${response.data.id}), New Status: ${response.data.status}, Tried Attempts: ${response.data.tried_attempts}`
    );
    return response.data;
  } catch (error: unknown) {
    logServerException(`PATCH ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
}

/**
 * Alias for `patchGameContent`.
 */
export const patchLevelResult = patchGameContent;

/**
 * Convenience wrapper for persisting a failed attempt (`status: "incomplete"`) with the attempt's SODA error.
 */
export async function incompleteGameContentAttempt(
  gameContentId: number,
  triedAttempts: number,
  words: WordEvaluationInput[] = []
): Promise<GameContentResponse> {
  return patchGameContent({
    game_content_id: gameContentId,
    status: 'incomplete',
    tried_attempts: Math.max(1, Math.min(5, Math.floor(triedAttempts))),
    words
  });
}

/**
 * Convenience wrapper for completing a level (`status: "completed"`) with word-level SODA & PCC scores.
 */
export async function completeGameContentLevel(
  gameContentId: number,
  triedAttempts: number,
  words: WordEvaluationInput[]
): Promise<GameContentResponse> {
  console.log(`Complete Game Content Level (id: ${gameContentId})`);
  return patchGameContent({
    game_content_id: gameContentId,
    status: 'completed',
    tried_attempts: Math.max(1, Math.min(5, Math.floor(triedAttempts))),
    words
  });
}

/**
 * Convenience wrapper for skipping a level (`status: "skipped"`).
 */
export async function skipGameContentLevel(
  gameContentId: number,
  triedAttempts: number,
  words: WordEvaluationInput[] = []
): Promise<GameContentResponse> {
  return patchGameContent({
    game_content_id: gameContentId,
    status: 'skipped',
    tried_attempts: Math.max(3, Math.min(5, Math.floor(triedAttempts))),
    words
  });
}


/**
 * Error thrown when game completion calculation/recording fails.
 * Provides structured flags for 409 Conflict, 404 Not Found, and 422 Unprocessable Entity.
 */
export class GameCompletionError extends Error {
  public statusCode?: number;
  public isConflict: boolean;
  public isNotFound: boolean;
  public isUnprocessable: boolean;
  public rawDetail: string | FastApiValidationErrorItem[] | unknown;

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      isConflict?: boolean;
      isNotFound?: boolean;
      isUnprocessable?: boolean;
      rawDetail?: unknown;
    }
  ) {
    super(message);
    this.name = 'GameCompletionError';
    this.statusCode = options?.statusCode;
    this.isConflict = options?.isConflict ?? false;
    this.isNotFound = options?.isNotFound ?? false;
    this.isUnprocessable = options?.isUnprocessable ?? false;
    this.rawDetail = options?.rawDetail;
  }
}

/**
 * Calls `POST /api/v1/games/{game_id}/completions` on the FastAPI backend to calculate
 * and record final completion metrics (SODA averages & overall score).
 *
 * @param gameId Primary key ID of the row in the `game` table (> 0).
 * @returns Final game completion response with average SODA and overall percentage scores.
 * @throws {GameCompletionError} on HTTP 404, 409, 422, or network failure.
 */
export async function createGameCompletion(gameId: number): Promise<GameCompletionResponse> {
  if (!gameId || gameId <= 0) {
    throw new GameCompletionError(`Invalid gameId: ${gameId}. gameId must be a positive number (> 0).`, {
      statusCode: 422,
      isUnprocessable: true
    });
  }

  const endpoint = `/api/v1/games/${encodeURIComponent(gameId)}/completions`;
  console.log(`[GameAPI] Sending Game Completion Request (POST ${endpoint})`);

  try {
    const response = await apiClient.post<GameCompletionResponse>(
      endpoint,
      undefined,
      {
        headers: {
          'Content-Type': 'application/json'
        },
        validateStatus: (status) => status === 201 || (status >= 200 && status < 300)
      }
    );

    console.log(`[GameAPI] Game Completion Recorded successfully:`, response.data);
    return response.data;
  } catch (error: unknown) {
    logServerException(`POST ${endpoint}`, error);

    if (axios.isAxiosError<FastApiErrorResponse>(error)) {
      const status = error.response?.status;
      const detail = error.response?.data?.detail;
      const formattedMessage = extractFastApiErrorMessage(error);

      if (status === 409) {
        const isAlreadyRecorded =
          typeof detail === 'string' && detail.toLowerCase().includes('already exists');
        const isIncompleteLevels =
          typeof detail === 'string' && detail.toLowerCase().includes('incomplete');

        throw new GameCompletionError(
          isAlreadyRecorded
            ? `Game completion already exists for game_id=${gameId}.`
            : isIncompleteLevels
              ? `Cannot complete game_id=${gameId}: some levels are still incomplete.`
              : formattedMessage,
          {
            statusCode: 409,
            isConflict: true,
            rawDetail: detail
          }
        );
      }

      if (status === 404) {
        throw new GameCompletionError(
          typeof detail === 'string' && detail
            ? detail
            : `Game with id=${gameId} (or its game_progresses row) not found.`,
          {
            statusCode: 404,
            isNotFound: true,
            rawDetail: detail
          }
        );
      }

      if (status === 422) {
        throw new GameCompletionError(
          typeof detail === 'string' && detail
            ? detail
            : `Cannot complete game: No game_contents or contents_word rows exist for game_id=${gameId}.`,
          {
            statusCode: 422,
            isUnprocessable: true,
            rawDetail: detail
          }
        );
      }

      throw new GameCompletionError(formattedMessage, {
        statusCode: status,
        rawDetail: detail
      });
    }

    if (error instanceof GameCompletionError) {
      throw error;
    }

    const fallbackMessage =
      error instanceof Error ? error.message : 'Failed to create game completion record.';
    throw new GameCompletionError(fallbackMessage);
  }
}

/**
 * Calls `GET /ref-games/{game_id}` on the FastAPI backend to retrieve template details and questions.
 * Handles 404 Not Found explicitly.
 */
export async function getRefGameById(gameId: number): Promise<RefGameResponse> {
  const endpoint = `/ref-games/${encodeURIComponent(gameId)}`;
  console.log(`Sending RefGame Request (id: ${gameId})`);
  try {
    const response = await apiClient.get<RefGameResponse>(endpoint, {
      validateStatus: (status) => status >= 200 && status < 300
    });

    console.log(`Loaded RefGame, id: ${response.data.id}, name: ${response.data.name}`);
    return response.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      logServerException(`GET ${endpoint}`, error);
      throw new Error(`RefGame with id=${gameId} not found.`, { cause: error });
    }

    logServerException(`GET ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
}

/**
 * Calls `POST /api/v1/games/content/{game_content_id}/evaluate` (`evaluate_game_content_speech` in `speechController.py`)
 * to evaluate recorded child speech (`audio/wav`) and return `VTTResponse`.
 * - When `isPass` is `true`, the backend persists `status='completed'` and returns `modified_content` & `star_received`.
 * - When `isPass` is `false` (or HTTP 422 when no phonemes / hesitation sound is detected), returns `isPass: false`.
 *
 * @param gameContentId Primary key ID of the `game_contents` row (`{game_content_id}`).
 * @param wavAudioBlob 16-bit PCM `audio/wav` recording Blob.
 * @param triedAttempts Current attempt count for this level (1 to 5).
 */
export async function evaluateGameContentSpeech(
  gameContentId: number,
  wavAudioBlob: Blob,
  triedAttempts: number
): Promise<ServerVoiceEvaluationResponse> {
  const endpoint = `/api/v1/games/content/${encodeURIComponent(gameContentId)}/evaluate`;
  const clampedAttempts = Math.max(1, Math.min(5, Math.floor(triedAttempts || 1)));
  const formData = new FormData();
  formData.append('file', wavAudioBlob, `recording_${gameContentId}.wav`);
  formData.append('tried_attempts', String(clampedAttempts));

  console.log(
    `[GameAPI] Sending Voice Evaluation Request (POST ${endpoint}, attempts: ${clampedAttempts}, size: ${wavAudioBlob.size} bytes)`
  );

  try {
    const response = await apiClient.post<ServerVoiceEvaluationResponse>(endpoint, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      validateStatus: (status) => status >= 200 && status < 300
    });

    console.log(`[GameAPI] Voice Evaluation Response (id: ${gameContentId}):`, {
      word_accuracy_score: response.data.word_accuracy_score,
      feedback: response.data.feedback,
      isPass: response.data.isPass,
      star_received: response.data.star_received,
      raw: response.data
    });
    return response.data;
  } catch (error: unknown) {
    // Treat HTTP 422 speech detection rejections (e.g. "No phonemes could be detected" or hesitation sound)
    // as a failed attempt (`isPass: false`) so the UI displays the Try Again overlay instead of an error banner
    if (axios.isAxiosError<FastApiErrorResponse>(error) && error.response?.status === 422) {
      const detail = error.response.data?.detail;
      const feedbackMsg =
        typeof detail === 'string' && detail.trim()
          ? detail.trim()
          : 'Could not detect clear speech. Please try recording again.';
      console.warn(
        `[GameAPI] Voice Evaluation returned 422 for game_content_id=${gameContentId} (treating as failed attempt):`,
        feedbackMsg
      );
      return {
        word_accuracy_score: 0,
        star_received: 0,
        feedback: feedbackMsg,
        isPass: false,
        modified_content: null
      };
    }

    logServerException(`POST ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
}

/**
 * Calls `POST /tts` on the FastAPI backend (`gemini-3.8-flash-lite-tts` with `"Kore"` voice)
 * and returns the raw binary `audio/wav` bytes as a `Blob`.
 */
export async function synthesizeServerSpeech(payload: TTSRequest): Promise<Blob> {
  const endpoint = '/tts';
  const lettersOnly = payload.word.replace(/[^a-zA-Z\s]/g, '').trim() || 'word';
  const requestBody: TTSRequest = {
    word: lettersOnly,
    mode: payload.mode ?? 'normal',
    speed: payload.speed ?? '2'
  };

  try {
    const response = await apiClient.post<Blob>(endpoint, requestBody, {
      responseType: 'blob',
      headers: {
        'Content-Type': 'application/json'
      },
      validateStatus: (status) => status >= 200 && status < 300
    });

    return new Blob([response.data], { type: 'audio/wav' });
  } catch (error: unknown) {
    logServerException(`POST ${endpoint}`, error);
    const message = extractFastApiErrorMessage(error);
    throw new Error(message, { cause: error });
  }
}
