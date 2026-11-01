
import { useState } from "react";
import "./tts-ui.css";
import { speakWord } from "./tts";

type Category = "Fruits" | "Animals" | "Objects";
type ReadingMode = "normal" | "syllable";
type ReadingSpeed = "slow" | "medium" | "fast";

type Flashcard = {
  word: string;
  image: string;
  emoji: string;
  category: Category;
  syllables: string[];
  phonicsHint: string;
};

type SpeechResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const flashcards: Flashcard[] = [
  {
    word: "APPLE",
    image: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=1200",
    emoji: "🍎",
    category: "Fruits",
    syllables: ["Ap", "ple"],
    phonicsHint: "/p/ sound",
  },
  {
    word: "BANANA",
    image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=1200",
    emoji: "🍌",
    category: "Fruits",
    syllables: ["Ba", "na", "na"],
    phonicsHint: "/b/ sound",
  },
  {
    word: "ORANGE",
    image: "https://images.unsplash.com/photo-1547514701-42782101795e?w=1200",
    emoji: "🍊",
    category: "Fruits",
    syllables: ["Or", "ange"],
    phonicsHint: "/o/ sound",
  },
  {
    word: "CAT",
    image: "",
    emoji: "🐱",
    category: "Animals",
    syllables: ["Cat"],
    phonicsHint: "/k/ sound",
  },
  {
    word: "DOG",
    image: "",
    emoji: "🐶",
    category: "Animals",
    syllables: ["Dog"],
    phonicsHint: "/d/ sound",
  },
  {
    word: "RABBIT",
    image: "",
    emoji: "🐰",
    category: "Animals",
    syllables: ["Rab", "bit"],
    phonicsHint: "/r/ sound",
  },
  {
    word: "BOOK",
    image: "",
    emoji: "📚",
    category: "Objects",
    syllables: ["Book"],
    phonicsHint: "/b/ sound",
  },
  {
    word: "BALL",
    image: "",
    emoji: "⚽",
    category: "Objects",
    syllables: ["Ball"],
    phonicsHint: "/b/ sound",
  },
  {
    word: "CHAIR",
    image: "",
    emoji: "🪑",
    category: "Objects",
    syllables: ["Chair"],
    phonicsHint: "/ch/ sound",
  },
];

const categories: Category[] = ["Fruits", "Animals", "Objects"];

function TTS_PrototypeUI() {
  const [category, setCategory] = useState<Category>("Fruits");
  const [cardIndex, setCardIndex] = useState(0);
  const [readingMode, setReadingMode] = useState<ReadingMode>("normal");
  const [speed, setSpeed] = useState<ReadingSpeed>("medium");
  const [listenMenuOpen, setListenMenuOpen] = useState(false);
  const [message, setMessage] = useState(
    "Yay! You can do it! Tap the magic mic to speak."
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const categoryCards = flashcards.filter(
    (card) => card.category === category
  );
  const currentCard = categoryCards[cardIndex] ?? categoryCards[0];

  function changeCategory(newCategory: Category) {
    setCategory(newCategory);
    setCardIndex(0);
    setMessage("Choose a word and let's practise!");
    setListenMenuOpen(false);
  }

  function changeCard(direction: number) {
    setCardIndex(
      (previous) =>
        (previous + direction + categoryCards.length) %
        categoryCards.length
    );
    setMessage("Great! Let's practise this word.");
  }

  async function handleListen() {
    setMessage("");
    setIsSpeaking(true);

    try {
      await speakWord(currentCard.word, readingMode, speed);
    } catch (error: unknown) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to play the pronunciation."
      );
    } finally {
      setIsSpeaking(false);
    }
  }

  function handleSpeak() {
    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    const Recognition =
      speechWindow.SpeechRecognition ??
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setMessage("Speech recognition is not supported. Please try Chrome.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      setMessage("Microphone stopped.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const spokenWord =
        event.results[0]?.[0]?.transcript.trim() ?? "";

      if (!spokenWord) {
        setMessage("No speech detected. Please try again.");
        return;
      }

      const correct = spokenWord.toUpperCase() === currentCard.word;

      setMessage(
        correct
          ? `⭐ Great job! You said ${spokenWord}!`
          : `You said "${spokenWord}". Listen and try again!`
      );
    };

    recognition.onerror = () => {
      setIsListening(false);
      setMessage("Unable to recognise speech. Please try again.");
    };

    recognition.onend = () => setIsListening(false);

    try {
      recognition.start();
      setIsListening(true);
      setMessage(`Listening... Say "${currentCard.word}"!`);
    } catch {
      setIsListening(false);
      setMessage("Could not start the microphone. Please try again.");
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="learner-profile">
          <div className="profile-avatar">👧</div>
          <strong>Aisyah</strong>
          <span className="star-count">⭐ 12</span>
        </div>

        <div className="progress-dots" aria-label="Learning progress">
          <span className="completed">✓</span>
          <span className="completed">✓</span>
          <span className="current">★</span>
          <span />
          <span />
        </div>

        <button className="top-icon" type="button" aria-label="Learning settings">
          ♧
        </button>
      </header>

      <main className="main-content">
        <section className="welcome">
          <p className="eyebrow">LET'S LEARN TOGETHER</p>
          <h1>What shall we learn today?</h1>
          <p>Choose a category and explore each word.</p>
        </section>

        <section className="category-section">
          <h3>Choose a category</h3>
          <div className="category-list">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={`category-button ${category === item ? "active" : ""}`}
                onClick={() => changeCategory(item)}
              >
                {item === "Fruits" ? "🍎" : item === "Animals" ? "🐻" : "🧸"}{" "}
                {item}
              </button>
            ))}
          </div>
        </section>

        <section className="learning-area">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR FLASHCARD</span>
              <h3>{category}</h3>
            </div>
            <span className="card-count">
              Card {cardIndex + 1} of {categoryCards.length}
            </span>
          </div>

          <div className="flashcard">
            <div className="card-picture">
              {currentCard.image ? (
                <img
                  src={currentCard.image}
                  alt={currentCard.word}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                    event.currentTarget.parentElement?.classList.add(
                      "emoji-fallback"
                    );
                  }}
                />
              ) : (
                <span className="picture-emoji">{currentCard.emoji}</span>
              )}

              <div className="mascot-placeholder">
                <span className="mascot-message">You can do it!</span>
                <span className="mascot-avatar">🐻</span>
              </div>
            </div>

            <div className="word-panel">
              <div className="syllable-word">
                {currentCard.syllables.map((part, index) => (
                  <span key={`${currentCard.word}-${index}`}>
                    {part}
                    {index < currentCard.syllables.length - 1 && (
                      <span className="syllable-dot"> · </span>
                    )}
                  </span>
                ))}
              </div>

              <div className="word-badges">
                <span className="syllable-badge">
                  <span className="badge-dot" />
                  {currentCard.syllables.length}{" "}
                  {currentCard.syllables.length === 1 ? "Syllable" : "Syllables"}
                </span>
                <span className="phonics-badge">
                  {currentCard.phonicsHint}
                </span>
              </div>
            </div>
          </div>

          <section className="control-panel">
            <div className="control-item">
              <button
                type="button"
                className="hear-button"
                aria-label="Hear the word"
                onClick={() => setListenMenuOpen((open) => !open)}
              >
                🔊
              </button>
              <span>Hear it</span>

              {listenMenuOpen && (
                <div className="listen-menu">
                  <label htmlFor="reading-mode">Reading type</label>
                  <select
                    id="reading-mode"
                    value={readingMode}
                    onChange={(event) =>
                      setReadingMode(event.target.value as ReadingMode)
                    }
                  >
                    <option value="normal">Normal</option>
                    <option value="syllable">Syllable</option>
                  </select>

                  <label htmlFor="reading-speed">Speech speed</label>
                  <select
                    id="reading-speed"
                    value={speed}
                    onChange={(event) =>
                      setSpeed(event.target.value as ReadingSpeed)
                    }
                  >
                    <option value="slow">Slow</option>
                    <option value="medium">Medium</option>
                    <option value="fast">Fast</option>
                  </select>

                  <button
                    type="button"
                    className="play-button"
                    onClick={handleListen}
                    disabled={isSpeaking}
                  >
                    {isSpeaking ? "Playing..." : "▶ Play word"}
                  </button>
                </div>
              )}
            </div>

            <div className="control-item microphone-item">
              <button
                type="button"
                className={`microphone-button ${isListening ? "recording" : ""}`}
                onClick={handleSpeak}
                aria-label="Speak the word"
              >
                🎙
                <small>{isListening ? "LISTENING..." : `SAY "${currentCard.word}"!`}</small>
              </button>
            </div>

            <div className="control-item">
              <button
                type="button"
                className="next-button"
                aria-label="Next word"
                onClick={() => changeCard(1)}
              >
                ➜
              </button>
              <span>Next</span>
            </div>
          </section>

          <div className="feedback" role="status">
            ⭐ {message} ⭐
          </div>

          <footer className="footer">
            VoAIce Sensory Play • Tap & Speak Warm Mode
          </footer>
        </section>
      </main>
    </div>
  );
}

export default TTS_PrototypeUI;
