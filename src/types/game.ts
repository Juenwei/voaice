export interface Game {
  id: string;
  title: string;
  description: string;
  image: string;
  ageLabel: string;
  badgeLabel: string;
  actionLabel: string;
  type: "flashcard" | "reading";
}
