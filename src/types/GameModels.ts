/* ========================================================================= */
/* FASTAPI REQUEST & RESPONSE SCHEMAS (/games/start & /resume & PATCH)   */
/* ========================================================================= */

import type { GeneratedGameContent } from "../services/activityApi";

export interface GameStartRequest {
  ref_game_id: number;
  child_id: number;
  ref_category: number;
  generated_content: GeneratedGameContent[];
}

export interface SodaErrorDetail {
  exists: boolean;
  target: string | null;
  recorded: string | null;
}

export interface WordEvaluationInput {
  word: string; // Max 30 chars; matched case-insensitively in order against the level's words
  substitution?: SodaErrorDetail | null;
  addition?: SodaErrorDetail | null;
  distortion?: SodaErrorDetail | null;
  omission?: SodaErrorDetail | null;
  pcc_score?: number | null; // 0 to 100 (Required as a number when status is "completed")
}

export type PatchableGameContentStatus = 'completed' | 'skipped';

export interface GameContentPatchRequest {
  game_content_id: number;
  status: PatchableGameContentStatus;
  tried_attempts: number; // >= 0
  words?: WordEvaluationInput[]; // Ignored when status === "skipped"; required to match all level words when status === "completed"
}

export interface ContentsWordPhonemeResponse {
  contents_word_id: number;
  phoneme_seq_order: number;
  phoneme_id: number;
}

export type ContentsWordPhoneme = ContentsWordPhonemeResponse;

export interface ContentsWordResponse {
  id: number;
  game_content_id: number;
  word: string;
  syllabus: string; // e.g., '["ap", "ple"]'
  audio_url: string | null; // S3 URL for normal word pronunciation
  syllable_audio_url: string[] | null; // Array of S3 URLs matching syllabus index
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  substitution?: any | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addition?: any | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  distortion?: any | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  omission?: any | null;
  pcc_score?: number | null;
  phonemes?: ContentsWordPhonemeResponse[];
}

export type ContentsWord = ContentsWordResponse;

export type GameContentStatus = 'incomplete' | 'completed' | 'skipped';

export interface GameContentResponse {
  id: number;
  game_progress_id: number;
  status: 'incomplete' | 'completed' | 'skipped';
  sentence: string;
  img_url: string;
  video_url?: string | null;
  sentence_audio_url: string | null; // S3 URL for sentence (null if single-word level)
  tried_attempts: number;
  sentence_pcc_score?: number | null;
  words: ContentsWordResponse[];
}

export type GameContentData = GameContentResponse;

export interface GameProgressResponse {
  id: number;
  game_id: number;
  status: string;
  game_at?: string | null;
  contents: GameContentResponse[];
}

export type GameProgress = GameProgressResponse;

export interface GameStartResponse {
  id: number;
  child_id: number;
  ref_game_id?: number | null;
  ref_category_id?: number | null;
  progress: GameProgressResponse;
  game_content_ids: number[];
}


/**
 * Final game session completion metrics recorded in `game_completions` table (`POST /api/games/{game_id}/completions`).
 */
export interface GameCompletionResponse {
  id: number;
  game_progress_id: number;
  ovr_substitution: number; // SODA substitution error rate (0.00 - 100.00)
  ovr_omission: number;     // SODA omission error rate (0.00 - 100.00)
  ovr_distortion: number;   // SODA distortion error rate (0.00 - 100.00)
  ovr_addition: number;     // SODA addition error rate (0.00 - 100.00)
  ovr_score: number;        // Overall percentage score (0.00 - 100.00)
  avg_tried_attempt : number;
  created_at: string | null; // ISO 8601 timestamp
  updated_at: string | null; // ISO 8601 timestamp
}

/**
 * Reference game template and default questions (`GET /api/ref-games/{game_id}`).
 */
export interface RefGameResponse {
  id: number;
  name: string;
  description: string | null;
  questions: any;
}

/* ========================================================================= */
/* SERVER VOICE RECOGNITION & SERVER TTS SCHEMAS                             */
/* ========================================================================= */

/**
 * TTS synthesis mode:
 * - `"normal"`: Pronounces the full word clearly.
 * - `"syllable"`: Pronounces each syllable chunk separated by pauses, then pronounces the whole word (e.g. "ap ... ple ... apple").
 */
export type TTSMode = 'normal' | 'syllable';

/**
 * TTS synthesis speaking speed:
 * - `"1"`: Slow (with distinct pauses).
 * - `"2"`: Medium (natural conversational pace).
 * - `"3"`: Fast (brisk, yet clear).
 */
export type TTSSpeed = '1' | '2' | '3';

/**
 * Request schema (`TTSRequest`) for Server TTS synthesis (`audio/wav` via Google Gemini API `gemini-3.8-flash-lite-tts` with `"Kore"` voice).
 */
export interface TTSRequest {
  word: string; // The English word to synthesize (letters only)
  mode?: TTSMode; // default: "normal"
  speed?: TTSSpeed; // default: "2"
}

/**
 * Response schema from `POST /api/v1/games/content/{id}/evaluate` when the backend
 * directly evaluates the recorded WAV audio and mutates `game_contents` & `contents_word`.
 * Supports both wrapped (`updated_content`) and direct (`GameContentData`) fields.
 */
export interface ServerVoiceEvaluationResponse {
  id?: number;
  game_content_id?: number;
  game_progress_id?: number;
  status?: GameContentStatus;
  is_pass?: boolean;
  sentence?: string;
  img_url?: string;
  video_url?: string | null;
  sentence_audio_url?: string | null;
  audio_url?: string | null;
  tried_attempts?: number;
  sentence_pcc_score?: number | null;
  earned_stars?: number;
  words?: ContentsWordResponse[];
  updated_content?: GameContentData;
}

/* ========================================================================= */
/* SYLLABUS & WORD EVALUATION BUILDER HELPERS                                */
/* ========================================================================= */

/**
 * Creates a default empty SODA error detail object (`{ exists: false, target: null, recorded: null }`).
 */
export function createEmptySodaErrorDetail(): SodaErrorDetail {
  return {
    exists: false,
    target: null,
    recorded: null
  };
}

/**
 * Builds a `WordEvaluationInput[]` payload matching all words in a `GameContent` level
 * (falling back to splitting `level.sentence` if `level.words` is empty).
 */
export function buildWordEvaluationInputsFromLevel(
  level: GameContent,
  defaultPccScore: number = 85
): WordEvaluationInput[] {
  const clampedScore = Math.max(0, Math.min(100, Math.round(defaultPccScore)));

  if (Array.isArray(level.words) && level.words.length > 0) {
    return level.words.map((wordItem) => ({
      word: wordItem.word.slice(0, 30),
      substitution: wordItem.substitution ?? createEmptySodaErrorDetail(),
      addition: wordItem.addition ?? createEmptySodaErrorDetail(),
      distortion: wordItem.distortion ?? createEmptySodaErrorDetail(),
      omission: wordItem.omission ?? createEmptySodaErrorDetail(),
      pcc_score:
        typeof wordItem.pcc_score === 'number' && Number.isFinite(wordItem.pcc_score)
          ? wordItem.pcc_score
          : clampedScore
    }));
  }

  const rawTokens = (level.sentence || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return rawTokens.map((token) => ({
    word: token.slice(0, 30),
    substitution: createEmptySodaErrorDetail(),
    addition: createEmptySodaErrorDetail(),
    distortion: createEmptySodaErrorDetail(),
    omission: createEmptySodaErrorDetail(),
    pcc_score: clampedScore
  }));
}

/**
 * Safely parses `word.syllabus` from a JSON-encoded string array (e.g. '["Ap", "ple"]')
 * into a `string[]` for UI components.
 */
export function parseWordSyllabus(syllabus: string | string[] | null | undefined): string[] {
  if (!syllabus) return [];
  if (Array.isArray(syllabus)) {
    return syllabus.map((item) => String(item).trim()).filter(Boolean);
  }

  const trimmed = String(syllabus).trim();
  if (!trimmed) return [];

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof parsed === 'string' && parsed.trim()) {
      return [parsed.trim()];
    }
  } catch {
    // Fallback if syllabus is plain text instead of a JSON array
    return trimmed
      .replace(/^\[|\]$/g, '')
      .split(',')
      .map((part) => part.replace(/^["']|["']$/g, '').trim())
      .filter(Boolean);
  }

  return [trimmed];
}

/**
 * Converts an array of `ContentsWord` from FastAPI into `SyllablesData[]` for the game boards.
 */
export function buildSyllablesFromWords(
  words: ContentsWord[] | null | undefined,
  fallbackSentence = ''
): SyllablesData[] {
  const result: SyllablesData[] = [];
  const safeWords = Array.isArray(words) ? words : [];

  for (const wordObj of safeWords) {
    if (!wordObj) continue;
    const parsedSyllables = parseWordSyllabus(wordObj.syllabus);
    if (parsedSyllables.length > 0) {
      for (const syl of parsedSyllables) {
        result.push(new SyllablesData(syl.toUpperCase(), `/${syl.toLowerCase()}/`));
      }
    } else if (wordObj.word) {
      result.push(new SyllablesData(wordObj.word.toUpperCase(), `/${wordObj.word.toLowerCase()}/`));
    }
  }

  if (result.length === 0 && fallbackSentence.trim()) {
    const rawTokens = fallbackSentence.trim().split(/\s+/);
    for (const token of rawTokens) {
      result.push(new SyllablesData(token.toUpperCase(), `/${token.toLowerCase()}/`));
    }
  }

  return result;
}

/* ========================================================================= */
/* GAME DOMAIN MODELS                                                        */
/* ========================================================================= */

export class SyllablesData {
  text: string;
  phoneme: string;

  constructor(text: string, phoneme: string) {
    this.text = text;
    this.phoneme = phoneme;
  }
}

export class GameContent implements GameContentData {
  // FastAPI schema fields
  id: number;
  game_progress_id: number;
  status: GameContentStatus;
  sentence: string;
  img_url: string;
  video_url: string | null;
  sentence_audio_url: string | null;
  tried_attempts: number;
  sentence_pcc_score: number | null;
  words: ContentsWordResponse[];

  // UI convenience fields used by ItemSplashCard, SyllablesBoard, SentenceBoard, and GamePage
  syllables: SyllablesData[];
  max_time_answer: number;

  constructor(
    id: number,
    sentence: string,
    syllables: SyllablesData[],
    img_url: string,
    video_url: string | null = null,
    max_time_answer: number = 6.0,
    game_progress_id: number = 0,
    status: GameContentStatus = 'incomplete',
    tried_attempts: number = 0,
    sentence_pcc_score: number | null = null,
    words: ContentsWordResponse[] = [],
    sentence_audio_url: string | null = null,
  ) {
    const safeSentence = sentence ?? '';
    const safeImgUrl = img_url ?? '';
    const safeWords = Array.isArray(words) ? words : [];
    const safeSyllables = Array.isArray(syllables) ? syllables : [];

    this.id = id ?? 0;
    this.game_progress_id = game_progress_id ?? 0;
    this.status = status ?? 'incomplete';
    this.sentence = safeSentence;
    this.img_url = safeImgUrl;
    this.video_url = video_url ?? null;
    this.sentence_audio_url = sentence_audio_url;
    this.tried_attempts = tried_attempts ?? 0;
    this.sentence_pcc_score = sentence_pcc_score ?? null;
    this.words = safeWords;

    // Synchronize UI properties
    this.syllables =
      safeSyllables.length > 0 ? safeSyllables : buildSyllablesFromWords(safeWords, safeSentence);
    this.max_time_answer = max_time_answer;
  }

  static fromApi(data: GameContentData): GameContent {
    const safeSentence = data?.sentence ?? '';
    const safeWords = Array.isArray(data?.words) ? data.words : [];
    const syllables = buildSyllablesFromWords(safeWords, safeSentence);
    const wordCount = safeSentence.trim().split(/\s+/).filter(Boolean).length;
    const defaultMaxTime = wordCount > 1 ? 8.0 : 6.0;
    const sentenceAudioUrl = data?.sentence_audio_url;

    return new GameContent(
      data?.id ?? 0,
      safeSentence,
      syllables,
      data?.img_url ?? '',
      data?.video_url ?? null,
      defaultMaxTime,
      data?.game_progress_id ?? 0,
      data?.status ?? 'incomplete',
      data?.tried_attempts ?? 0,
      data?.sentence_pcc_score ?? null,
      safeWords,
      sentenceAudioUrl
    );
  }
}

export class MascotData {
  icon_link: string;
  speak_lines: string[];

  constructor(icon_link: string, speak_lines: string[]) {
    this.icon_link = icon_link;
    this.speak_lines = speak_lines;
  }
}

export class CourseData {
  // FastAPI GameStartResponse fields
  id: number;
  child_id: number;
  ref_game_id: number | null;
  ref_category_id: number | null;
  progress: GameProgress | null;
  game_content_ids: number[];

  // Ordered levels queue & current index
  levels: GameContent[];
  current_progress: number;

  constructor(
    levels: GameContent[],
    current_progress: number = 0,
    id: number = 0,
    child_id: number = 1,
    ref_game_id: number | null = null,
    ref_category_id: number | null = null,
    progress: GameProgress | null = null,
    game_content_ids?: number[]
  ) {
    const safeLevels = Array.isArray(levels) ? levels : [];
    this.levels = safeLevels;
    this.current_progress = current_progress;
    this.id = id;
    this.child_id = child_id;
    this.ref_game_id = ref_game_id;
    this.ref_category_id = ref_category_id;
    this.progress = progress;
    this.game_content_ids =
      Array.isArray(game_content_ids) && game_content_ids.length > 0
        ? game_content_ids
        : safeLevels.map((lvl) => lvl.id);
  }

  /**
   * Builds a `CourseData` instance directly from FastAPI's `GameStartResponse` (from `/start` or `/resume`).
   * Safely handles responses where `game_content_ids` is omitted or `progress` is nested/direct.
   */
  static fromGameStartResponse(response: GameStartResponse): CourseData {
    const rawObj = (response ?? {}) as unknown as Record<string, unknown>;
    const unwrapped =
      rawObj.data && typeof rawObj.data === 'object' && !Array.isArray(rawObj.data)
        ? (rawObj.data as Record<string, unknown>)
        : rawObj;

    // Resolve progress object (supports response.progress, response.progress[0], or direct GameProgress)
    let progressObj: GameProgress | null = null;
    if (Array.isArray(unwrapped.progress)) {
      progressObj = (unwrapped.progress[0] as GameProgress | undefined) ?? null;
    } else if (unwrapped.progress && typeof unwrapped.progress === 'object') {
      progressObj = unwrapped.progress as GameProgress;
    } else if (Array.isArray(unwrapped.contents)) {
      progressObj = unwrapped as unknown as GameProgress;
    }

    const rawContents: GameContentData[] = Array.isArray(progressObj?.contents)
      ? progressObj.contents
      : Array.isArray(unwrapped.contents)
        ? (unwrapped.contents as GameContentData[])
        : [];

    const contentMap = new Map<number, GameContent>();
    for (const item of rawContents) {
      if (item && typeof item.id === 'number') {
        contentMap.set(item.id, GameContent.fromApi(item));
      }
    }

    // Resolve ordered queue of level IDs (incomplete first, then skipped, if not explicitly provided)
    const explicitQueueIds = Array.isArray(unwrapped.game_content_ids)
      ? (unwrapped.game_content_ids as number[])
      : [];

    const derivedQueueIds =
      explicitQueueIds.length > 0
        ? explicitQueueIds
        : [
            ...rawContents.filter((c) => c?.status === 'incomplete').map((c) => c.id),
            ...rawContents.filter((c) => c?.status === 'skipped').map((c) => c.id)
          ];

    const finalQueueIds =
      derivedQueueIds.length > 0 ? derivedQueueIds : rawContents.map((c) => c.id);

    // Order ALL levels in play-queue order:
    // 1. Completed levels first
    // 2. Active play queue (finalQueueIds: incomplete first, then skipped)
    // 3. Any remaining levels in rawContents
    const orderedLevels: GameContent[] = [];
    const addedIds = new Set<number>();

    for (const item of rawContents) {
      if (item && item.status === 'completed' && !addedIds.has(item.id)) {
        const matched = contentMap.get(item.id);
        if (matched) {
          orderedLevels.push(matched);
          addedIds.add(item.id);
        }
      }
    }

    for (const contentId of finalQueueIds) {
      if (!addedIds.has(contentId)) {
        const matched = contentMap.get(contentId);
        if (matched) {
          orderedLevels.push(matched);
          addedIds.add(contentId);
        }
      }
    }

    for (const item of rawContents) {
      if (item && !addedIds.has(item.id)) {
        const matched = contentMap.get(item.id);
        if (matched) {
          orderedLevels.push(matched);
          addedIds.add(item.id);
        }
      }
    }

    // Ensure the currently active playing level (finalQueueIds[0]) has status 'incomplete'
    const firstActiveId = finalQueueIds[0];
    if (firstActiveId !== undefined) {
      const activeLevel = contentMap.get(firstActiveId);
      if (activeLevel && activeLevel.status !== 'completed') {
        activeLevel.status = 'incomplete';
      }
    }

    return new CourseData(
      orderedLevels,
      0,
      typeof unwrapped.id === 'number' ? unwrapped.id : (progressObj?.game_id ?? 0),
      typeof unwrapped.child_id === 'number' ? unwrapped.child_id : 1,
      typeof unwrapped.ref_game_id === 'number' ? unwrapped.ref_game_id : null,
      typeof unwrapped.ref_category_id === 'number' ? unwrapped.ref_category_id : null,
      progressObj,
      finalQueueIds
    );
  }

  /**
   * Finds a specific level by its `game_content_id` (e.g., `response.game_content_ids?.[0]`).
   */
  getLevelById(contentId: number): GameContent | undefined {
    return this.levels.find((lvl) => lvl.id === contentId);
  }

  getCurrentLevel(): GameContent {
    const queueIds = Array.isArray(this.game_content_ids) ? this.game_content_ids : [];
    const targetId = queueIds[this.current_progress];
    if (targetId !== undefined) {
      const byId = this.getLevelById(targetId);
      if (byId) return byId;
    }
    return (
      this.levels?.[this.current_progress] ||
      this.levels?.[0] ||
      new GameContent(0, '', [], '')
    );
  }

  isLastLevel(): boolean {
    const queueLength =
      Array.isArray(this.game_content_ids) && this.game_content_ids.length > 0
        ? this.game_content_ids.length
        : Array.isArray(this.levels)
          ? this.levels.length
          : 0;
    if (queueLength === 0) return true;
    return this.current_progress >= queueLength - 1;
  }

  advance(): boolean {
    if (!this.isLastLevel()) {
      this.current_progress += 1;
      const activeLevel = this.getCurrentLevel();
      if (activeLevel && activeLevel.id !== 0 && activeLevel.status !== 'completed') {
        activeLevel.status = 'incomplete';
      }
      return true;
    }
    return false;
  }

  reset(): void {
    this.current_progress = 0;
  }
}

export class ChildUser {
  id: number;
  name: string;
  age_year: number;
  age_month: number;
  date_enrolled: Date;
  progress_star_count: number;
  icon_link: string;

  constructor(
    id: number,
    name: string,
    age_year: number,
    age_month: number,
    date_enrolled: Date,
    progress_star_count: number,
    icon_link: string
  ) {
    this.id = id;
    this.name = name;
    this.age_year = age_year;
    this.age_month = age_month;
    this.date_enrolled = date_enrolled;
    this.progress_star_count = progress_star_count;
    this.icon_link = icon_link;
  }
}
