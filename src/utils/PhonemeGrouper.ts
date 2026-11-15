/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  parseWordSyllabus,
  type ContentsWordPhonemeResponse,
  type ContentsWordResponse
} from '../types/GameModels';

/* ========================================================================= */
/* 1. TYPES & INTERFACES                                                     */
/* ========================================================================= */

/**
 * Word input shape accepted by PhonemeGrouper functions (`ContentsWordResponse`).
 */
export type WordWithPhonemesInput = Pick<ContentsWordResponse, 'word'> & {
  syllabus?: ContentsWordResponse['syllabus'] | string | null;
  phonemes?: ContentsWordPhonemeResponse[] | null;
};

/**
 * Resolved phoneme unit in sequential word order (`phoneme_seq_order`).
 * - `position`: 0 = vowel, 1 = initial consonant, 2 = medial consonant, 3 = final consonant
 */
export interface ResolvedPhoneme {
  seqOrder: number;
  value: string;
  position: number;
  isVowel: boolean;
  phonemeId: number;
}

/**
 * Phonemes grouped into a single syllable along with its formatted phoneme string (e.g. `"/p/ + /ɛ/ + /ɹ/"`).
 */
export interface GroupedSyllablePhoneme {
  syllableIndex: number;
  syllableText: string;
  phonemes: ResolvedPhoneme[];
  ipa: string;
}

/**
 * Complete syllable-grouped phoneme result for a single word.
 */
export interface GroupedWordPhonemes {
  word: string;
  syllables: GroupedSyllablePhoneme[];
  /**
   * Combined phoneme caption for the entire word:
   * - Multi-syllable word: joined by middle dot ` · `, e.g. `"/æ/ + /p/ · /əl/"`
   * - Single-syllable word: e.g. `"/p/ + /ɛ/ + /ɹ/"`
   */
  combinedIpa: string;
}

/* ========================================================================= */
/* 2. DATABASE PHONEME_ID LOOKUP                                             */
/* ========================================================================= */

export interface PhonemeTableEntry {
  phoneme_value: string;
  phoneme_position: number;
  is_vowel: boolean;
}

/**
 * Canonical rows from the backend `phonemes` table (`id` 89..178),
 * used exclusively to resolve `ContentsWordPhonemeResponse.phoneme_id` into its DB properties.
 */
const RAW_PHONEME_TABLE_ROWS: ReadonlyArray<{
  id: number;
  phoneme_value: string;
  phoneme_position: number;
  is_vowel: boolean;
}> = [
  { id: 89, phoneme_value: 'p', phoneme_position: 1, is_vowel: false },
  { id: 90, phoneme_value: 'p', phoneme_position: 2, is_vowel: false },
  { id: 91, phoneme_value: 'p', phoneme_position: 3, is_vowel: false },
  { id: 92, phoneme_value: 'b', phoneme_position: 1, is_vowel: false },
  { id: 93, phoneme_value: 'b', phoneme_position: 2, is_vowel: false },
  { id: 94, phoneme_value: 'b', phoneme_position: 3, is_vowel: false },
  { id: 95, phoneme_value: 't', phoneme_position: 1, is_vowel: false },
  { id: 96, phoneme_value: 't', phoneme_position: 2, is_vowel: false },
  { id: 97, phoneme_value: 't', phoneme_position: 3, is_vowel: false },
  { id: 98, phoneme_value: 'd', phoneme_position: 1, is_vowel: false },
  { id: 99, phoneme_value: 'd', phoneme_position: 2, is_vowel: false },
  { id: 100, phoneme_value: 'd', phoneme_position: 3, is_vowel: false },
  { id: 101, phoneme_value: 'k', phoneme_position: 1, is_vowel: false },
  { id: 102, phoneme_value: 'k', phoneme_position: 2, is_vowel: false },
  { id: 103, phoneme_value: 'k', phoneme_position: 3, is_vowel: false },
  { id: 104, phoneme_value: 'ɡ', phoneme_position: 1, is_vowel: false },
  { id: 105, phoneme_value: 'ɡ', phoneme_position: 2, is_vowel: false },
  { id: 106, phoneme_value: 'ɡ', phoneme_position: 3, is_vowel: false },
  { id: 107, phoneme_value: 'f', phoneme_position: 1, is_vowel: false },
  { id: 108, phoneme_value: 'f', phoneme_position: 2, is_vowel: false },
  { id: 109, phoneme_value: 'f', phoneme_position: 3, is_vowel: false },
  { id: 110, phoneme_value: 'v', phoneme_position: 1, is_vowel: false },
  { id: 111, phoneme_value: 'v', phoneme_position: 2, is_vowel: false },
  { id: 112, phoneme_value: 'v', phoneme_position: 3, is_vowel: false },
  { id: 113, phoneme_value: 'θ', phoneme_position: 1, is_vowel: false },
  { id: 114, phoneme_value: 'θ', phoneme_position: 2, is_vowel: false },
  { id: 115, phoneme_value: 'θ', phoneme_position: 3, is_vowel: false },
  { id: 116, phoneme_value: 'ð', phoneme_position: 1, is_vowel: false },
  { id: 117, phoneme_value: 'ð', phoneme_position: 2, is_vowel: false },
  { id: 118, phoneme_value: 'ð', phoneme_position: 3, is_vowel: false },
  { id: 119, phoneme_value: 's', phoneme_position: 1, is_vowel: false },
  { id: 120, phoneme_value: 's', phoneme_position: 2, is_vowel: false },
  { id: 121, phoneme_value: 's', phoneme_position: 3, is_vowel: false },
  { id: 122, phoneme_value: 'z', phoneme_position: 1, is_vowel: false },
  { id: 123, phoneme_value: 'z', phoneme_position: 2, is_vowel: false },
  { id: 124, phoneme_value: 'z', phoneme_position: 3, is_vowel: false },
  { id: 125, phoneme_value: 'ʃ', phoneme_position: 1, is_vowel: false },
  { id: 126, phoneme_value: 'ʃ', phoneme_position: 2, is_vowel: false },
  { id: 127, phoneme_value: 'ʃ', phoneme_position: 3, is_vowel: false },
  { id: 128, phoneme_value: 'ʒ', phoneme_position: 1, is_vowel: false },
  { id: 129, phoneme_value: 'ʒ', phoneme_position: 2, is_vowel: false },
  { id: 130, phoneme_value: 'ʒ', phoneme_position: 3, is_vowel: false },
  { id: 131, phoneme_value: 'h', phoneme_position: 1, is_vowel: false },
  { id: 132, phoneme_value: 'h', phoneme_position: 2, is_vowel: false },
  { id: 133, phoneme_value: 'tʃ', phoneme_position: 1, is_vowel: false },
  { id: 134, phoneme_value: 'tʃ', phoneme_position: 2, is_vowel: false },
  { id: 135, phoneme_value: 'tʃ', phoneme_position: 3, is_vowel: false },
  { id: 136, phoneme_value: 'dʒ', phoneme_position: 1, is_vowel: false },
  { id: 137, phoneme_value: 'dʒ', phoneme_position: 2, is_vowel: false },
  { id: 138, phoneme_value: 'dʒ', phoneme_position: 3, is_vowel: false },
  { id: 139, phoneme_value: 'm', phoneme_position: 1, is_vowel: false },
  { id: 140, phoneme_value: 'm', phoneme_position: 2, is_vowel: false },
  { id: 141, phoneme_value: 'm', phoneme_position: 3, is_vowel: false },
  { id: 142, phoneme_value: 'n', phoneme_position: 1, is_vowel: false },
  { id: 143, phoneme_value: 'n', phoneme_position: 2, is_vowel: false },
  { id: 144, phoneme_value: 'n', phoneme_position: 3, is_vowel: false },
  { id: 145, phoneme_value: 'ŋ', phoneme_position: 2, is_vowel: false },
  { id: 146, phoneme_value: 'ŋ', phoneme_position: 3, is_vowel: false },
  { id: 147, phoneme_value: 'l', phoneme_position: 1, is_vowel: false },
  { id: 148, phoneme_value: 'l', phoneme_position: 2, is_vowel: false },
  { id: 149, phoneme_value: 'l', phoneme_position: 3, is_vowel: false },
  { id: 150, phoneme_value: 'ɹ', phoneme_position: 1, is_vowel: false },
  { id: 151, phoneme_value: 'ɹ', phoneme_position: 2, is_vowel: false },
  { id: 152, phoneme_value: 'ɹ', phoneme_position: 3, is_vowel: false },
  { id: 153, phoneme_value: 'w', phoneme_position: 1, is_vowel: false },
  { id: 154, phoneme_value: 'w', phoneme_position: 2, is_vowel: false },
  { id: 155, phoneme_value: 'j', phoneme_position: 1, is_vowel: false },
  { id: 156, phoneme_value: 'j', phoneme_position: 2, is_vowel: false },
  { id: 157, phoneme_value: 'i', phoneme_position: 0, is_vowel: true },
  { id: 158, phoneme_value: 'ɪ', phoneme_position: 0, is_vowel: true },
  { id: 159, phoneme_value: 'eɪ', phoneme_position: 0, is_vowel: true },
  { id: 160, phoneme_value: 'ɛ', phoneme_position: 0, is_vowel: true },
  { id: 161, phoneme_value: 'æ', phoneme_position: 0, is_vowel: true },
  { id: 162, phoneme_value: 'ʌ', phoneme_position: 0, is_vowel: true },
  { id: 163, phoneme_value: 'ə', phoneme_position: 0, is_vowel: true },
  { id: 164, phoneme_value: 'u', phoneme_position: 0, is_vowel: true },
  { id: 165, phoneme_value: 'ʊ', phoneme_position: 0, is_vowel: true },
  { id: 166, phoneme_value: 'ɔ', phoneme_position: 0, is_vowel: true },
  { id: 167, phoneme_value: 'ɑ', phoneme_position: 0, is_vowel: true },
  { id: 168, phoneme_value: 'aɪ', phoneme_position: 0, is_vowel: true },
  { id: 169, phoneme_value: 'ɔɪ', phoneme_position: 0, is_vowel: true },
  { id: 170, phoneme_value: 'aʊ', phoneme_position: 0, is_vowel: true },
  { id: 171, phoneme_value: 'oʊ', phoneme_position: 0, is_vowel: true },
  { id: 172, phoneme_value: 'ɚ', phoneme_position: 0, is_vowel: true },
  { id: 173, phoneme_value: 'ɝ', phoneme_position: 0, is_vowel: true },
  { id: 174, phoneme_value: 'əl', phoneme_position: 3, is_vowel: false },
  { id: 175, phoneme_value: 'ɔːɹ', phoneme_position: 2, is_vowel: false },
  { id: 176, phoneme_value: 'ɐ', phoneme_position: 0, is_vowel: true },
  { id: 177, phoneme_value: 'ɛɹ', phoneme_position: 3, is_vowel: false },
  { id: 178, phoneme_value: 'aɪə', phoneme_position: 2, is_vowel: false }
];

/**
 * Lookup map by `phoneme_id` from the database `phonemes` table.
 */
export const PHONEME_ID_LOOKUP: Readonly<Record<number, PhonemeTableEntry>> = (() => {
  const map: Record<number, PhonemeTableEntry> = {};
  for (const row of RAW_PHONEME_TABLE_ROWS) {
    map[row.id] = {
      phoneme_value: row.phoneme_value,
      phoneme_position: row.phoneme_position,
      is_vowel: row.is_vowel
    };
  }
  return map;
})();

/* ========================================================================= */
/* 3. PHONEME EXTRACTION & FORMATTING (NO PHONEME MODIFICATION)              */
/* ========================================================================= */

/**
 * Formats an array of `ResolvedPhoneme`s for a syllable as individual `/phoneme/` tokens joined by ` + `,
 * e.g. `[{ value: 'p' }, { value: 'ɛ' }, { value: 'ɹ' }]` -> `"/p/ + /ɛ/ + /ɹ/"`.
 */
export function formatSyllablePhonemeList(
  phonemes: ResolvedPhoneme[],
  fallbackSyllableText: string
): string {
  if (!phonemes || phonemes.length === 0) {
    return `/${fallbackSyllableText.toLowerCase()}/`;
  }
  return phonemes.map((p) => `/${p.value}/`).join(' + ');
}

/**
 * Extracts and orders `ResolvedPhoneme[]` strictly from `ContentsWordResponse.phonemes`
 * (`ContentsWordPhonemeResponse[]`) sorted by `phoneme_seq_order`, without modifying or unpacking phonemes.
 */
export function extractWordPhonemes(
  wordObj: WordWithPhonemesInput | null | undefined
): ResolvedPhoneme[] {
  if (!wordObj || !Array.isArray(wordObj.phonemes) || wordObj.phonemes.length === 0) {
    return [];
  }

  const sortedItems = [...wordObj.phonemes].sort(
    (a, b) => a.phoneme_seq_order - b.phoneme_seq_order
  );

  const resolved: ResolvedPhoneme[] = [];

  for (const item of sortedItems) {
    const dbEntry = PHONEME_ID_LOOKUP[item.phoneme_id];
    if (!dbEntry) {
      continue;
    }

    resolved.push({
      seqOrder: item.phoneme_seq_order,
      value: dbEntry.phoneme_value,
      position: dbEntry.phoneme_position,
      isVowel: dbEntry.is_vowel,
      phonemeId: item.phoneme_id
    });
  }

  return resolved;
}

/* ========================================================================= */
/* 4. SYLLABIFICATION USING ONLY is_vowel, phoneme_position & seq_order      */
/* ========================================================================= */

/**
 * Splits a consonant cluster between two vowel anchors using only `phoneme_position`
 * (`1` = initial, `2` = medial, `3` = final):
 * - Consonants with `position === 3` (final) attach to the left syllable.
 * - Consonants with `position === 1` (initial) attach to the right syllable.
 * - For medial/remaining consonants, if there is 1 consonant it attaches to the right syllable;
 *   if there are multiple consonants, all but the last attach to the left syllable and the last starts the right syllable.
 */
function splitConsonantsByPosition(cluster: ResolvedPhoneme[]): number {
  const len = cluster.length;
  if (len === 0) return 0;

  if (len === 1) {
    return cluster[0].position === 3 ? 1 : 0;
  }

  // Find the first consonant explicitly marked as initial (position === 1) after a coda/medial consonant
  const firstInitialIdx = cluster.findIndex((c, idx) => idx > 0 && c.position === 1);
  if (firstInitialIdx !== -1) {
    return firstInitialIdx;
  }

  // Find the last consonant explicitly marked as final (position === 3)
  let lastFinalIdx = -1;
  for (let i = 0; i < len; i++) {
    if (cluster[i].position === 3) {
      lastFinalIdx = i;
    }
  }
  if (lastFinalIdx !== -1 && lastFinalIdx + 1 < len) {
    return lastFinalIdx + 1;
  }

  return len - 1;
}

/**
 * Selects `targetCount` vowel anchor indices in `phoneme_seq_order` when `vowelIndices.length > targetCount`.
 */
function selectVowelAnchors(vowelIndices: number[], targetCount: number): number[] {
  if (vowelIndices.length <= targetCount) {
    return vowelIndices;
  }

  const filtered = [...vowelIndices];
  for (let i = filtered.length - 1; i > 0 && filtered.length > targetCount; i--) {
    if (filtered[i] === filtered[i - 1] + 1) {
      filtered.splice(i, 1);
    }
  }

  if (filtered.length === targetCount) {
    return filtered;
  }

  const selected: number[] = [];
  for (let s = 0; s < targetCount; s++) {
    const idx = Math.min(
      filtered.length - 1,
      Math.floor((s * filtered.length) / targetCount)
    );
    selected.push(filtered[idx]);
  }
  return selected;
}

/**
 * Distributes ordered `phonemes` sequentially across `sylCount` syllables when `vowelIndices.length < sylCount`
 * (for example, when the final syllable uses a non-vowel syllabic token with `position === 3` like `əl`).
 */
function distributePhonemesBySeqOrder(
  phonemes: ResolvedPhoneme[],
  sylCount: number
): ResolvedPhoneme[][] {
  const buckets: ResolvedPhoneme[][] = Array.from({ length: sylCount }, () => []);
  if (phonemes.length === 0 || sylCount === 0) {
    return buckets;
  }

  let cursor = 0;
  for (let s = 0; s < sylCount; s++) {
    if (s === sylCount - 1) {
      buckets[s] = phonemes.slice(cursor);
      break;
    }

    const remainingPhonemes = phonemes.length - cursor;
    const remainingSyllables = sylCount - s;
    const countForSyllable = Math.max(1, Math.ceil(remainingPhonemes / remainingSyllables));

    buckets[s] = phonemes.slice(cursor, cursor + countForSyllable);
    cursor += countForSyllable;
  }

  return buckets;
}

/**
 * Core function: Groups `ContentsWordResponse.phonemes` into `ContentsWordResponse.syllabus`
 * using only `is_vowel`, `phoneme_position`, and `phoneme_seq_order` without modifying any phoneme.
 */
export function groupWordPhonemesToSyllables(
  wordObj: WordWithPhonemesInput | null | undefined,
  overrideSyllables?: string[]
): GroupedWordPhonemes {
  const rawWord = wordObj?.word?.trim() || '';
  const parsedSyllables =
    Array.isArray(overrideSyllables) && overrideSyllables.length > 0
      ? overrideSyllables.map((s) => s.trim()).filter(Boolean)
      : parseWordSyllabus(wordObj?.syllabus);

  const syllableTexts =
    parsedSyllables.length > 0 ? parsedSyllables : rawWord ? [rawWord] : [''];

  const sylCount = syllableTexts.length;
  const phonemes = extractWordPhonemes(wordObj);

  // Fallback when no phonemes exist on the word object
  if (phonemes.length === 0) {
    const fallbackSyllables: GroupedSyllablePhoneme[] = syllableTexts.map((sylText, idx) => ({
      syllableIndex: idx,
      syllableText: sylText,
      phonemes: [],
      ipa: `/${sylText.toLowerCase()}/`
    }));

    const combinedIpa =
      fallbackSyllables.length > 1
        ? fallbackSyllables.map((s) => s.ipa).join(' · ')
        : fallbackSyllables[0]?.ipa || `/${rawWord.toLowerCase()}/`;

    return {
      word: rawWord,
      syllables: fallbackSyllables,
      combinedIpa
    };
  }

  // Single-syllable word: all phonemes in seqOrder belong to syllable 0
  if (sylCount === 1) {
    const formatted = formatSyllablePhonemeList(phonemes, syllableTexts[0]);
    return {
      word: rawWord,
      syllables: [
        {
          syllableIndex: 0,
          syllableText: syllableTexts[0],
          phonemes,
          ipa: formatted
        }
      ],
      combinedIpa: formatted
    };
  }

  // Multi-syllable word: identify vowel anchors purely from `isVowel` (or `position === 0`)
  const allVowelIndices = phonemes
    .map((p, idx) => (p.isVowel || p.position === 0 ? idx : -1))
    .filter((idx) => idx !== -1);

  let buckets: ResolvedPhoneme[][];

  if (allVowelIndices.length >= sylCount) {
    const anchors = selectVowelAnchors(allVowelIndices, sylCount);
    buckets = Array.from({ length: sylCount }, () => []);

    const syllableStartIndices: number[] = new Array(sylCount).fill(0);
    syllableStartIndices[0] = 0;

    for (let k = 0; k < sylCount - 1; k++) {
      const leftAnchor = anchors[k];
      const rightAnchor = anchors[k + 1];
      const clusterStart = leftAnchor + 1;
      const cluster = phonemes.slice(clusterStart, rightAnchor);

      const splitOffset = splitConsonantsByPosition(cluster);
      syllableStartIndices[k + 1] = clusterStart + splitOffset;
    }

    for (let k = 0; k < sylCount; k++) {
      const startIdx = syllableStartIndices[k];
      const endIdx = k < sylCount - 1 ? syllableStartIndices[k + 1] : phonemes.length;
      buckets[k] = phonemes.slice(startIdx, endIdx);
    }
  } else {
    buckets = distributePhonemesBySeqOrder(phonemes, sylCount);
  }

  const groupedSyllables: GroupedSyllablePhoneme[] = syllableTexts.map((sylText, idx) => {
    const sylPhonemes = buckets[idx] ?? [];
    return {
      syllableIndex: idx,
      syllableText: sylText,
      phonemes: sylPhonemes,
      ipa: formatSyllablePhonemeList(sylPhonemes, sylText)
    };
  });

  const combinedIpa =
    groupedSyllables.length > 1
      ? groupedSyllables.map((s) => s.ipa).join(' · ')
      : groupedSyllables[0]?.ipa ?? `/${rawWord.toLowerCase()}/`;

  return {
    word: rawWord,
    syllables: groupedSyllables,
    combinedIpa
  };
}

/**
 * Convenience helper for `SyllablesBoard.tsx` / `WordSeperator.ts`:
 * Returns an array of formatted phoneme captions for each syllable of a word.
 */
export function getSyllablePhonemeCaptions(
  wordObj: WordWithPhonemesInput | null | undefined,
  overrideSyllables?: string[]
): string[] {
  return groupWordPhonemesToSyllables(wordObj, overrideSyllables).syllables.map((s) => s.ipa);
}

/**
 * Convenience helper for `SentenceBoard.tsx`:
 * Returns the combined syllable-grouped phoneme caption for a word button.
 */
export function getWordCombinedPhonemeCaption(
  wordObj: WordWithPhonemesInput | null | undefined
): string {
  return groupWordPhonemesToSyllables(wordObj).combinedIpa;
}
