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
  status: "in_progress";
  lastPlayedAt: string;
}
