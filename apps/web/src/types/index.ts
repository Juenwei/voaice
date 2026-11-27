export interface Child {
  id: string;
  name: string;
  ageShort: string;
  ageTag: string;
  img: string;
  level: string;
  targetSounds: string[];
  streakDays: number;
  starsEarned: number;
  therapistName: string;
  therapistNote: string;

  currentActivity: {
    title: string;
    type: string;
    targetSound: string;
    currentCard: number;
    totalCards: number;
    img: string;
  };

  weeklyStats: Record<
    string,
    {
      sessions: number;
      minutes: number;
      accuracy: number;
      trendText: string;
    }
  >;
}

export interface FlashCardItem {
  id: number;
  word: string;
  targetPhoneme: string;
  phonemePosition: "initial" | "medial" | "final" | "blend";
  hint: string;
  sentence: string;
  emoji: string;
  image?: string;
}

export interface Activity {
  id: string;
  title: string;
  category: "Flash Card" | "Story" | "Interactive Game" | "Mouth Motor";
  targetSound: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  progress: number;
  completedCards?: number;
  totalCards?: number;
  icon: string;
  tagColor: string;
  description: string;
  image?: string;
}

export interface PhonemeMetric {
  sound: string;
  ipa: string;
  status: "mastered" | "in-progress" | "developing";
  accuracy: number;
  testedCount: number;
  wordsSample: string[];
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  icon: string;
  color: string;
  read: boolean;
}

export interface ParentAccount {
  id: string;
  name: string;
  email: string;
  relationship: string;
  avatar?: string;
}
