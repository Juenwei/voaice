import type { Game } from "@/src/types/game";
import flashcardImage from "@/src/assets/activity/flashcard.png"
import readingImage from "@/src/assets/activity/reading.png"

export const games: Game[] = [
  {
    actionLabel: "Tap to Play",
    ageLabel: "Ages 4–5 Pre-Reader",
    badgeLabel: "SODA Tracked",
    description: "Fun vocal games with gentle live sound guidance",
    id: "flashcard",
    image: flashcardImage,
    title: "Flash Card: Tap & Speak",
    type: "flashcard",
  },
  {
    actionLabel: "Tap to Read",
    ageLabel: "Ages 5–6 Early Reader",
    badgeLabel: "SODA Tracked",
    description:
      "Karaoke-style pacing with instant visual cues and bimodal synced audio",
    id: "reading",
    image: readingImage,
    title: "Read-Out-Loud Studio",
    type: "reading",
  },
];
