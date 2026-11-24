/* ========================================================================= */
/* FASTAPI REQUEST & RESPONSE SCHEMAS (/games/start & /resume & PATCH)   */
/* ========================================================================= */

import type { GeneratedGameContent } from "../services/activityApi";
import { groupWordPhonemesToSyllables } from "../utils/PhonemeGrouper";

export interface GameStartRequest {
  ref_game_id: number;
  child_id: number;
  ref_category: number;
  generated_content: GeneratedGameContent[];
}

export type SodaErrorType = 'O' | 'S' | 'A' | 'D';

export interface SodaErrorDetail {
  exists: boolean;
  target: string | null;
  recorded: string | null;
}

export interface SodaErrorEntry {
  type: SodaErrorType;
  target: string | null;
  recorded: string | null;
  attempt: number; // 1 to 5
  recovered: boolean;
}

export interface WordEvaluationInput {
  word: string; // Max 30 chars; matched case-insensitively in order against the level's words
  soda_errors?: SodaErrorEntry[] | null;
  pcc_score?: number | null; // 0 to 100 (Required as a number when status is "completed")
}

export type PatchableGameContentStatus = 'incomplete' | 'completed' | 'skipped';

export interface GameContentPatchItem {
  status: PatchableGameContentStatus;
  tried_attempts: number; // 1 to 5
  words?: WordEvaluationInput[];
}

export interface GameContentPatchRequest extends GameContentPatchItem {
  game_content_id: number;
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
  syllabus: string[]; // e.g., ["ap", "ple"]
  audio_url: string | null; // S3 URL for normal word pronunciation
  syllable_audio_url: string[] | null; // Array of S3 URLs matching syllabus index
  soda_errors?: SodaErrorEntry[] | null;
  pcc_score?: number | null;
  phonemes: ContentsWordPhonemeResponse[];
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
  questions: unknown;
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
 * VTTResponse schema returned by `POST /api/v1/games/content/{game_content_id}/evaluate`
 * (`evaluate_game_content_speech` in `app/components/speech/speechController.py`).
 */
export interface VTTResponse {
  word_accuracy_score: number;
  star_received: number; // 0 to 4
  feedback: string;
  isPass: boolean;
  modified_content: GameContentResponse | null;
}

/**
 * Response schema from `POST /api/v1/games/content/{id}/evaluate` (`VTTResponse` with optional legacy fields).
 */
export interface ServerVoiceEvaluationResponse extends VTTResponse {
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
 * Keys for the 4 SODA speech error categories (Substitution, Omission, Distortion, Addition).
 */
export type SodaMistakeKey = 'substitution' | 'omission' | 'distortion' | 'addition';

/**
 * Multi-select state indicating which SODA mistakes are toggled on in Developer Feature.
 */
export type SodaMistakeSelection = Record<SodaMistakeKey, boolean>;

export const DEFAULT_SODA_MISTAKE_SELECTION: SodaMistakeSelection = {
  substitution: false,
  omission: false,
  distortion: false,
  addition: false
};

/**
 * Preset mock data for each S, O, D, A mistake using `SodaErrorDetail`.
 */
export const PRESET_SODA_MOCK_ERRORS: Record<
  SodaMistakeKey,
  {
    code: 'S' | 'O' | 'D' | 'A';
    label: string;
    description: string;
    detail: SodaErrorDetail;
  }
> = {
  substitution: {
    code: 'S',
    label: 'Substitution',
    description: "'r' → 'w'",
    detail: {
      exists: true,
      target: 'r',
      recorded: 'w'
    }
  },
  omission: {
    code: 'O',
    label: 'Omission',
    description: "'s' → null",
    detail: {
      exists: true,
      target: 's',
      recorded: null
    }
  },
  distortion: {
    code: 'D',
    label: 'Distortion',
    description: "'s' → 's (lisped)'",
    detail: {
      exists: true,
      target: 's',
      recorded: 's (lisped)'
    }
  },
  addition: {
    code: 'A',
    label: 'Addition',
    description: "null → 'ə'",
    detail: {
      exists: true,
      target: null,
      recorded: 'ə'
    }
  }
};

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
 * Checks whether at least one SODA mistake is enabled in the selection.
 */
export function hasAnySodaMistakeSelected(
  selection?: SodaMistakeSelection | null
): boolean {
  if (!selection) return false;
  return Boolean(
    selection.substitution ||
      selection.omission ||
      selection.distortion ||
      selection.addition
  );
}

/**
 * Priority order for selecting the single highest-impact SODA error per attempt:
 * Omission (O) > Substitution (S) > Addition (A) > Distortion (D)
 */
export const SODA_PRIORITY_ORDER: readonly SodaMistakeKey[] = [
  'omission',
  'substitution',
  'addition',
  'distortion'
] as const;

/**
 * Selects the single highest-impact SODA error from a `SodaMistakeSelection`
 * using the strict priority order: Omission (O) > Substitution (S) > Addition (A) > Distortion (D).
 */
export function selectHighestImpactSodaError(
  selection: SodaMistakeSelection | null | undefined,
  attempt: number,
  recovered: boolean = false
): SodaErrorEntry | null {
  if (!selection) return null;
  const clampedAttempt = Math.max(1, Math.min(5, Math.floor(attempt || 1)));

  for (const key of SODA_PRIORITY_ORDER) {
    if (selection[key]) {
      const preset = PRESET_SODA_MOCK_ERRORS[key];
      return {
        type: preset.code,
        target: preset.detail.target,
        recorded: preset.detail.recorded,
        attempt: clampedAttempt,
        recovered
      };
    }
  }

  return null;
}

/**
 * Packs a `SodaMistakeSelection` into `SodaErrorDetail` objects for each S, O, D, A category.
 */
export function buildSodaErrorDetailsFromSelection(
  selection?: SodaMistakeSelection | null
): Record<SodaMistakeKey, SodaErrorDetail> {
  return {
    substitution: selection?.substitution
      ? { ...PRESET_SODA_MOCK_ERRORS.substitution.detail }
      : createEmptySodaErrorDetail(),
    omission: selection?.omission
      ? { ...PRESET_SODA_MOCK_ERRORS.omission.detail }
      : createEmptySodaErrorDetail(),
    distortion: selection?.distortion
      ? { ...PRESET_SODA_MOCK_ERRORS.distortion.detail }
      : createEmptySodaErrorDetail(),
    addition: selection?.addition
      ? { ...PRESET_SODA_MOCK_ERRORS.addition.detail }
      : createEmptySodaErrorDetail()
  };
}

/**
 * Builds a `WordEvaluationInput[]` payload matching all words in a `GameContent` level
 * (falling back to splitting `level.sentence` if `level.words` is empty).
 * - For failed attempts (`status: 'incomplete'` or `'skipped'`): packs the single highest-impact
 *   SODA error (`O > S > A > D`) into `soda_errors: [entry]` with `recovered: false`.
 * - For passing attempts (`status: 'completed'`): packs the passing `pcc_score` on each word
 *   (and lets the backend flip all accumulated DB `soda_errors` entries to `recovered: true`).
 */
export function buildWordEvaluationInputsFromLevel(
  level: GameContent,
  defaultPccScore: number = 85,
  sodaSelection?: SodaMistakeSelection | null,
  options?: {
    status?: PatchableGameContentStatus;
    attempt?: number;
  }
): WordEvaluationInput[] {
  const status = options?.status ?? 'completed';
  const attempt = Math.max(1, Math.min(5, Math.floor(options?.attempt ?? 1)));
  const hasMockSoda = hasAnySodaMistakeSelected(sodaSelection);
  const clampedScore = Math.max(0, Math.min(100, Math.round(defaultPccScore)));

  const highestError =
    status !== 'completed' && hasMockSoda
      ? selectHighestImpactSodaError(sodaSelection, attempt, false)
      : null;

  const sodaErrorsPayload: SodaErrorEntry[] | null = highestError ? [highestError] : null;

  if (Array.isArray(level.words) && level.words.length > 0) {
    return level.words.map((wordItem) => ({
      word: wordItem.word.slice(0, 30),
      soda_errors: sodaErrorsPayload,
      pcc_score:
        status === 'completed'
          ? typeof wordItem.pcc_score === 'number' &&
            Number.isFinite(wordItem.pcc_score) &&
            wordItem.pcc_score >= 60
            ? wordItem.pcc_score
            : clampedScore
          : status === 'skipped'
          ? 0
          : null
    }));
  }

  const rawTokens = (level.sentence || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return rawTokens.map((token) => ({
    word: token.slice(0, 30),
    soda_errors: sodaErrorsPayload,
    pcc_score: status === 'completed' ? clampedScore : status === 'skipped' ? 0 : null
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
    const grouped = groupWordPhonemesToSyllables(wordObj, parsedSyllables);
    if (grouped.syllables.length > 0 && grouped.syllables[0].syllableText) {
      for (const syl of grouped.syllables) {
        result.push(
          new SyllablesData(
            syl.syllableText.toUpperCase(),
            `/${syl.syllableText.toLowerCase()}/`,
            syl.ipa
          )
        );
      }
    } else if (wordObj.word) {
      result.push(
        new SyllablesData(
          wordObj.word.toUpperCase(),
          `/${wordObj.word.toLowerCase()}/`,
          grouped.combinedIpa || `/${wordObj.word.toLowerCase()}/`
        )
      );
    }
  }

  if (result.length === 0 && fallbackSentence.trim()) {
    const rawTokens = fallbackSentence.trim().split(/\s+/);
    for (const token of rawTokens) {
      result.push(
        new SyllablesData(
          token.toUpperCase(),
          `/${token.toLowerCase()}/`,
          `/${token.toLowerCase()}/`
        )
      );
    }
  }

  return result;
}

/**
 * Checks whether a `GameContent` or `GameContentResponse` is missing any required Cloud Storage audio URL:
 * - Multi-word level (`words.length > 1`): requires `sentence_audio_url` (single-word levels keep `sentence_audio_url` as `null`).
 * - Every word in `words`: requires non-empty `audio_url` and `syllable_audio_url` matching `syllabus` length.
 */
export function doesLevelNeedAudioGeneration(
  level: GameContent | GameContentResponse | null | undefined
): boolean {
  if (!level || !Array.isArray(level.words) || level.words.length === 0) {
    return true;
  }

  // 1. Double-check sentence_audio_url: required only when level has multiple words
  if (level.words.length > 1) {
    if (typeof level.sentence_audio_url !== 'string' || !level.sentence_audio_url.trim()) {
      return true;
    }
  }

  // 2. Check each word's normal audio_url and syllable_audio_url[]
  for (const wordObj of level.words) {
    if (!wordObj) return true;

    if (typeof wordObj.audio_url !== 'string' || !wordObj.audio_url.trim()) {
      return true;
    }

    const expectedSyllables = parseWordSyllabus(wordObj.syllabus);
    const expectedCount = expectedSyllables.length;
    if (expectedCount > 0) {
      if (
        !Array.isArray(wordObj.syllable_audio_url) ||
        wordObj.syllable_audio_url.length < expectedCount ||
        wordObj.syllable_audio_url.some((url) => typeof url !== 'string' || !url.trim())
      ) {
        return true;
      }
    }
  }

  return false;
}

/* ========================================================================= */
/* GAME DOMAIN MODELS                                                        */
/* ========================================================================= */

export class SyllablesData {
  text: string;
  phoneme: string;
  phonemeText: string;

  constructor(text: string, phoneme: string, phonemeText?: string) {
    this.text = text;
    this.phoneme = phoneme;
    this.phonemeText = phonemeText ?? phoneme;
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
    const safeWords = Array.isArray(words)
      ? [...words].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
      : [];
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
    const safeWords = Array.isArray(data?.words)
      ? [...data.words].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
      : [];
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
  retriedLevelIds: Set<number>;

  constructor(
    levels: GameContent[],
    current_progress: number = 0,
    id: number = 0,
    child_id: number = 1,
    ref_game_id: number | null = null,
    ref_category_id: number | null = null,
    progress: GameProgress | null = null,
    game_content_ids?: number[],
    retriedLevelIds?: Iterable<number>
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
    this.retriedLevelIds = new Set<number>(retriedLevelIds ?? []);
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

    const rawProgressRecord =
      progressObj && typeof progressObj === 'object'
        ? (progressObj as unknown as Record<string, unknown>)
        : null;

    const rawContents: GameContentData[] = Array.isArray(rawProgressRecord?.contents)
      ? (rawProgressRecord.contents as GameContentData[])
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
    // 1. Completed levels first (if present)
    // 2. Active play queue (finalQueueIds: create lightweight placeholder GameContent if not yet fetched)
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

    const progressId = progressObj?.id ?? 0;

    for (const contentId of finalQueueIds) {
      if (!addedIds.has(contentId)) {
        const matched =
          contentMap.get(contentId) ??
          new GameContent(
            contentId,
            '',
            [],
            '',
            null,
            6.0,
            progressId,
            'incomplete',
            0,
            null,
            [],
            null
          );
        orderedLevels.push(matched);
        contentMap.set(contentId, matched);
        addedIds.add(contentId);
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

    const initialRetriedIds = rawContents
      .filter((c) => c?.status === 'skipped' && typeof c.id === 'number')
      .map((c) => c.id);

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
      finalQueueIds,
      initialRetriedIds
    );
  }

  /**
   * Replaces or inserts a hydrated `GameContent` level by ID and returns a new `CourseData` snapshot.
   */
  upsertLevel(hydratedLevel: GameContent): CourseData {
    const exists = this.levels.some((lvl) => lvl.id === hydratedLevel.id);
    const updatedLevels = exists
      ? this.levels.map((lvl) => (lvl.id === hydratedLevel.id ? hydratedLevel : lvl))
      : [...this.levels, hydratedLevel];

    if (hydratedLevel.status === 'skipped') {
      this.retriedLevelIds.add(hydratedLevel.id);
    }

    this.levels = updatedLevels;
    return new CourseData(
      updatedLevels,
      this.current_progress,
      this.id,
      this.child_id,
      this.ref_game_id,
      this.ref_category_id,
      this.progress,
      this.game_content_ids,
      this.retriedLevelIds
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

  /**
   * Returns true if the level was previously skipped and re-queued for retry.
   */
  isLevelRequeued(levelId: number): boolean {
    return this.retriedLevelIds.has(levelId);
  }

  /**
   * Re-queues a skipped level to the end of `game_content_ids` (at most once per level)
   * so the child can retry it after completing the remaining levels in the queue.
   */
  requeueLevel(levelId: number): boolean {
    if (!levelId || levelId <= 0) return false;
    if (this.retriedLevelIds.has(levelId)) {
      return false;
    }
    this.retriedLevelIds.add(levelId);
    this.game_content_ids = [...this.game_content_ids, levelId];
    return true;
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
    this.retriedLevelIds.clear();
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
