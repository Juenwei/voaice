/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameContent, parseWordSyllabus } from '../types/GameModels';
import {
  groupWordPhonemesToSyllables,
  type ResolvedPhoneme
} from './PhonemeGrouper';

export interface MappedSyllable {
  globalIndex: number;
  wordIndex: number;
  indexInWord: number;
  text: string;
  phoneme: string;
  phonemeText: string;
  phonemes?: ResolvedPhoneme[];
}

export interface MappedWord {
  wordIndex: number;
  text: string;
  syllableIndices: number[];
  syllables: MappedSyllable[];
  combinedPhoneme?: string;
}

export interface BoardWordsAndSyllables {
  fullSentence: string;
  words: MappedWord[];
  syllables: MappedSyllable[];
}

/**
 * Parses and maps words in Row 1 to their corresponding syllables and phonemes in Row 2.
 * Ensures bidirectional linkage between words and their syllable pieces.
 */
export function parseWordsAndSyllables(levelData: GameContent): BoardWordsAndSyllables {
  const fullSentence = levelData.sentence?.trim() || '';
  const mappedWords: MappedWord[] = [];
  const mappedSyllables: MappedSyllable[] = [];

  // Case 1: Structured FastAPI contents_word records exist
  if (Array.isArray(levelData.words) && levelData.words.length > 0) {
    let globalSyllableCounter = 0;
    const sortedWords = [...levelData.words].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));

    sortedWords.forEach((wordObj, wIdx) => {
      const rawWord = wordObj.word?.trim() || '';
      if (!rawWord) return;

      const parsedSyllables = parseWordSyllabus(wordObj.syllabus);
      const sylTexts = parsedSyllables.length > 0 ? parsedSyllables : [rawWord];
      const groupedWord = groupWordPhonemesToSyllables(wordObj, sylTexts);

      const currentWordSyllables: MappedSyllable[] = [];
      const currentWordSyllableIndices: number[] = [];

      sylTexts.forEach((sylText, sIdx) => {
        const globalIdx = globalSyllableCounter++;
        const groupedSyl = groupedWord.syllables[sIdx];
        const syllableCaption = `/${sylText.toLowerCase()}/`;
        const resolvedPhonemeText =
          groupedSyl?.ipa ??
          levelData.syllables?.[globalIdx]?.phonemeText ??
          syllableCaption;

        const mappedSyl: MappedSyllable = {
          globalIndex: globalIdx,
          wordIndex: wIdx,
          indexInWord: sIdx,
          text: sylText.toUpperCase(),
          phoneme: syllableCaption,
          phonemeText: resolvedPhonemeText,
          phonemes: groupedSyl?.phonemes ?? []
        };

        currentWordSyllables.push(mappedSyl);
        currentWordSyllableIndices.push(globalIdx);
        mappedSyllables.push(mappedSyl);
      });

      mappedWords.push({
        wordIndex: wIdx,
        text: rawWord.toUpperCase(),
        syllableIndices: currentWordSyllableIndices,
        syllables: currentWordSyllables,
        combinedPhoneme: groupedWord.combinedIpa
      });
    });

    if (mappedWords.length > 0) {
      return {
        fullSentence,
        words: mappedWords,
        syllables: mappedSyllables
      };
    }
  }

  // Case 2: Fallback when levelData.words is empty
  const rawTokens = fullSentence.split(/\s+/).filter(Boolean);
  const existingSyllables = levelData.syllables || [];

  if (rawTokens.length <= 1) {
    // Single word level (e.g. "APPLE")
    const wordText = (rawTokens[0] || fullSentence || 'WORD').toUpperCase();
    const syllableIndices: number[] = [];
    const wordSyllables: MappedSyllable[] = [];

    if (existingSyllables.length > 0) {
      existingSyllables.forEach((syl, idx) => {
        const fallbackSylCaption = syl.phoneme || `/${syl.text.toLowerCase()}/`;
        const mappedSyl: MappedSyllable = {
          globalIndex: idx,
          wordIndex: 0,
          indexInWord: idx,
          text: syl.text.toUpperCase(),
          phoneme: fallbackSylCaption,
          phonemeText: syl.phonemeText || fallbackSylCaption
        };
        syllableIndices.push(idx);
        wordSyllables.push(mappedSyl);
        mappedSyllables.push(mappedSyl);
      });
    } else {
      const fallbackSylCaption = `/${wordText.toLowerCase()}/`;
      const mappedSyl: MappedSyllable = {
        globalIndex: 0,
        wordIndex: 0,
        indexInWord: 0,
        text: wordText,
        phoneme: fallbackSylCaption,
        phonemeText: fallbackSylCaption
      };
      syllableIndices.push(0);
      wordSyllables.push(mappedSyl);
      mappedSyllables.push(mappedSyl);
    }

    mappedWords.push({
      wordIndex: 0,
      text: wordText,
      syllableIndices,
      syllables: wordSyllables
    });

    return {
      fullSentence,
      words: mappedWords,
      syllables: mappedSyllables
    };
  }

  // Case 3: Multi-word sentence without levelData.words
  // Match existing syllables sequentially to words based on spelling prefixes
  let sylCursor = 0;
  rawTokens.forEach((token, wIdx) => {
    const cleanWord = token.toUpperCase();
    const wordSyllables: MappedSyllable[] = [];
    const syllableIndices: number[] = [];

    let assembled = '';
    while (sylCursor < existingSyllables.length) {
      const syl = existingSyllables[sylCursor];
      const sylText = syl.text.toUpperCase();

      const globalIdx = sylCursor;
      const fallbackSylCaption = syl.phoneme || `/${sylText.toLowerCase()}/`;
      const mappedSyl: MappedSyllable = {
        globalIndex: globalIdx,
        wordIndex: wIdx,
        indexInWord: wordSyllables.length,
        text: sylText,
        phoneme: fallbackSylCaption,
        phonemeText: syl.phonemeText || fallbackSylCaption
      };

      wordSyllables.push(mappedSyl);
      syllableIndices.push(globalIdx);
      mappedSyllables.push(mappedSyl);
      sylCursor++;

      assembled += sylText;
      if (assembled.replace(/[^A-Z0-9]/g, '').length >= cleanWord.replace(/[^A-Z0-9]/g, '').length) {
        break;
      }
    }

    // Fallback if no syllables were matched
    if (wordSyllables.length === 0) {
      const globalIdx = mappedSyllables.length;
      const fallbackSylCaption = `/${cleanWord.toLowerCase()}/`;
      const mappedSyl: MappedSyllable = {
        globalIndex: globalIdx,
        wordIndex: wIdx,
        indexInWord: 0,
        text: cleanWord,
        phoneme: fallbackSylCaption,
        phonemeText: fallbackSylCaption
      };
      wordSyllables.push(mappedSyl);
      syllableIndices.push(globalIdx);
      mappedSyllables.push(mappedSyl);
    }

    mappedWords.push({
      wordIndex: wIdx,
      text: cleanWord,
      syllableIndices,
      syllables: wordSyllables
    });
  });

  return {
    fullSentence,
    words: mappedWords,
    syllables: mappedSyllables
  };
}

