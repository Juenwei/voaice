
import animalsImage from "../assets/activity/animals.png";
import transportationImage from "../assets/activity/transportation.png";
import fruitsImage from "../assets/activity/fruits.png";
import activitiesImage from "../assets/activity/activities.png";

export interface ContinuePracticeItem {
  id: string;
  categoryId: number;
  categoryName: string;
  gameId: number;
  refGameId: number;
  gameName: string;
  type: "Tap & Speak" | "Read-Out-Loud";
  image: string;
  currentCard: number;
  totalCards: number;
  status: "not_started" | "in_progress" | "completed";
  lastPlayedAt: string;
}

export const CONTINUE_PRACTICE_MOCK_DATA: ContinuePracticeItem[] = [
  {
    id: "animals",
    categoryId: 1,
    categoryName: "Animals",
    gameId: 1,
    refGameId: 1,
    gameName: "Tap & Speak",
    type: "Tap & Speak",
    image: animalsImage,
    currentCard: 4,
    totalCards: 10,
    status: "in_progress",
    lastPlayedAt: "2026-10-28T10:30:00",
  },
  {
    id: "transportation",
    categoryId: 2,
    categoryName: "Transportation",
    gameId: 1,
    refGameId: 1,
    gameName: "Tap & Speak",
    type: "Tap & Speak",
    image: transportationImage,
    currentCard: 0,
    totalCards: 10,
    status: "not_started",
    lastPlayedAt: "2026-10-25T14:00:00",
  },
  {
    id: "fruits",
    categoryId: 3,
    categoryName: "Fruits",
    gameId: 1,
    refGameId: 1,
    gameName: "Tap & Speak",
    type: "Tap & Speak",
    image: fruitsImage,
    currentCard: 2,
    totalCards: 8,
    status: "in_progress",
    lastPlayedAt: "2026-10-27T16:15:00",
  },
  {
    id: "activities",
    categoryId: 4,
    categoryName: "Activities",
    gameId: 2,
    refGameId: 2,
    gameName: "Read-Out-Loud",
    type: "Read-Out-Loud",
    image: activitiesImage,
    currentCard: 0,
    totalCards: 10,
    status: "not_started",
    lastPlayedAt: "2026-10-26T11:00:00",
  },
];
