
export type ReadingMode = "normal" | "syllable";
export type ReadingSpeed = "slow" | "medium" | "fast";

export function speakWord(
  word: string,
  mode: ReadingMode,
  speed: ReadingSpeed
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!("speechSynthesis" in window)) {
      reject(new Error("Text-to-speech is not supported in this browser."));
      return;
    }

    window.speechSynthesis.cancel();

    const speedRates: Record<ReadingSpeed, number> = {
      slow: 0.65,
      medium: 0.85,
      fast: 0.95,
    };

    const speak = (text: string) => {
      return new Promise<void>((done, fail) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "en-US";
        utterance.rate = speedRates[speed];
        utterance.onend = () => done();
        utterance.onerror = () => fail(
          new Error("Unable to play the pronunciation.")
        );
        window.speechSynthesis.speak(utterance);
      });
    };

    async function play() {
      try {
        if (mode === "syllable") {
          const parts = splitSyllables(word);

          for (let i = 0; i < parts.length; i++) {
            await speak(parts[i]);
          }
        } else {
          await speak(word);
        }

        resolve();
      } catch {
        reject(new Error("Unable to play the pronunciation."));
      }
    }

    void play();
  });
}

function splitSyllables(word: string): string[] {
  const lower = word.toLowerCase().trim();

  const knownWords: Record<string, string[]> = {
    apple: ["ap", "ple"],
    banana: ["ba", "na", "na"],
    orange: ["or", "ange"],
    rabbit: ["rab", "bit"],
    pencil: ["pen", "cil"],
    tiger: ["ti", "ger"],
    hello: ["hel", "lo"],
    computer: ["com", "pu", "ter"],
  };

  if (knownWords[lower]) {
    return knownWords[lower];
  }

  // Basic fallback for unfamiliar words.
  // This is an approximation, not a complete syllable detector.
  const parts = lower.match(
    /[^aeiou]*[aeiou]+(?:[^aeiou]*$|[^aeiou](?=[^aeiou]))?/g
  );

  return parts && parts.length > 0 ? parts : [lower];
}