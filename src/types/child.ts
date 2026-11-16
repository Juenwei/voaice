
export interface CurrentActivity {
  id: string;
  title: string;
  type: string;
  targetSound: string;
  img: string;
  currentCard: number;
  totalCards: number;
}

export interface Child {
  id: string;
  parentId: string;
  name: string;
  gender: string;
  dateOfBirth: string;
  createdAt: string;
  updatedAt: string;

  img: string;
  avatarUrl: string;

  ageShort: string;
  ageTag: string;
  level: string;
  starsEarned: number;
  streakDays: number;

  targetSounds: string[];
  therapistName: string;
  therapistNote: string;

  weeklyStats: Record<
    string,
    {
      accuracy: number;
      minutes: number;
      sessions: number;
      trendText: string;
    }
  >;

  currentActivity: CurrentActivity;
}
