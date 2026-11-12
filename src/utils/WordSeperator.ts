/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameContent, parseWordSyllabus } from '../types/GameModels';

export interface MappedSyllable {
  globalIndex: number;
  wordIndex: number;
  indexInWord: number;
  text: string;
  phoneme: string;
}

export interface MappedWord {
  wordIndex: number;
  text: string;
  syllableIndices: number[];
  syllables: MappedSyllable[];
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

    levelData.words.forEach((wordObj, wIdx) => {
      const rawWord = wordObj.word?.trim() || '';
      if (!rawWord) return;

      const parsedSyllables = parseWordSyllabus(wordObj.syllabus);
      const sylTexts = parsedSyllables.length > 0 ? parsedSyllables : [rawWord];

      const currentWordSyllables: MappedSyllable[] = [];
      const currentWordSyllableIndices: number[] = [];

      sylTexts.forEach((sylText, sIdx) => {
        const globalIdx = globalSyllableCounter++;
        // Attempt to pick phoneme from levelData.syllables if available at this global index
        const fallbackPhoneme =
          levelData.syllables && levelData.syllables[globalIdx]?.phoneme
            ? levelData.syllables[globalIdx].phoneme
            : `/${sylText.toLowerCase()}/`;

        const mappedSyl: MappedSyllable = {
          globalIndex: globalIdx,
          wordIndex: wIdx,
          indexInWord: sIdx,
          text: sylText.toUpperCase(),
          phoneme: fallbackPhoneme
        };

        currentWordSyllables.push(mappedSyl);
        currentWordSyllableIndices.push(globalIdx);
        mappedSyllables.push(mappedSyl);
      });

      mappedWords.push({
        wordIndex: wIdx,
        text: rawWord.toUpperCase(),
        syllableIndices: currentWordSyllableIndices,
        syllables: currentWordSyllables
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
        const mappedSyl: MappedSyllable = {
          globalIndex: idx,
          wordIndex: 0,
          indexInWord: idx,
          text: syl.text.toUpperCase(),
          phoneme: syl.phoneme || `/${syl.text.toLowerCase()}/`
        };
        syllableIndices.push(idx);
        wordSyllables.push(mappedSyl);
        mappedSyllables.push(mappedSyl);
      });
    } else {
      const mappedSyl: MappedSyllable = {
        globalIndex: 0,
        wordIndex: 0,
        indexInWord: 0,
        text: wordText,
        phoneme: `/${wordText.toLowerCase()}/`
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
      const mappedSyl: MappedSyllable = {
        globalIndex: globalIdx,
        wordIndex: wIdx,
        indexInWord: wordSyllables.length,
        text: sylText,
        phoneme: syl.phoneme || `/${sylText.toLowerCase()}/`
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
      const mappedSyl: MappedSyllable = {
        globalIndex: globalIdx,
        wordIndex: wIdx,
        indexInWord: 0,
        text: cleanWord,
        phoneme: `/${cleanWord.toLowerCase()}/`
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

