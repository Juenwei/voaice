/* eslint-disable sort-keys */

/**
 * voAIce mock data
 *
 * This file contains both TypeScript data types and mock records.
 * Database-oriented fields are kept separate from presentation fields where possible.
 *
 * NOTE:
 * - These are MOCK records, not live database records.
 * - Keep the database field names aligned with your final ERD/schema.
 * - UI-only fields (ageTag, currentActivity, progress, color, timeAgo, etc.)
 *   are presentation data and should eventually be derived from related records.
 */

/* =========================================
   SHARED TYPES
========================================= */

import aisyahProfile from "../assets/aisyah-profile.png";

export interface ParentAccount {
  id: string;
  name: string;
  email: string;
  relationship: string;
  avatar: string; // UI-only profile image
}

/**
 * Child demographic fields plus temporary UI fields needed by existing dashboard components.
 * If your database uses snake_case, map these fields in the API layer.
 */
export interface Child {
  id: string;
  parentId: string;
  name: string;
  gender: string;
  dateOfBirth: string;
  createdAt: string;
  updatedAt: string;

  // UI/presentation fields used by the current dashboard
  img: string;
  avatarUrl: string; // alias for profile components that expect avatarUrl
  ageShort: string;
  ageTag: string;
  level: string;
  starsEarned: number;
  streakDays: number;
  targetSounds: string[];
  therapistName: string;
  therapistNote: string;
  weeklyStats: Record<string, WeeklyStats>;
  currentActivity: CurrentActivity;
}

export interface WeeklyStats {
  accuracy: number;
  minutes: number;
  sessions: number;
  trendText: string;
}

export interface CurrentActivity {
  id: string;
  title: string;
  type: string;
  targetSound: string;
  img: string;
  currentCard: number;
  totalCards: number;
}

export interface FlashCardItem {
  id: number;
  word: string;
  emoji: string;
  image?: string;
  hint: string;
  sentence: string;
  targetPhoneme: string;
  phonemePosition: "initial" | "medial" | "final" | "blend";
}

export interface Activity {
  id: string;
  title: string;
  category: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  icon: string;
  image?: string;
  targetSound: string;
  completedCards: number;
  totalCards: number;
  progress: number;
  tagColor: string;
}

export interface PhonemeMetric {
  sound: string;
  ipa: string;
  accuracy: number;
  status: "mastered" | "in-progress" | "developing";
  testedCount: number;
  wordsSample: string[];
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  icon: string;
  color: string;
  read: boolean;
  timeAgo: string;
}

/* =========================================
   PARENT ACCOUNTS
========================================= */

export const INITIAL_PARENTS: ParentAccount[] = [
  {
    id: "parent-1",
    name: "Mia",
    email: "mia@example.com",
    relationship: "Parent & Guardian",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  },
  {
    id: "parent-2",
    name: "Sarah Miller",
    email: "sarah@example.com",
    relationship: "Mother",
    avatar:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
  },
];

/* =========================================
   CHILDREN
   Core demographic fields are modelled separately from UI data.
========================================= */

const AISYAH_ACTIVITY: CurrentActivity = {
  id: "game-1",
  title: "Flash Card — Furry Friends",
  type: "FLASH CARD",
  targetSound: "/s/ sound",
  img:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAhF3ITDjJISBhC-mupUWrGW86UPZb7ybhd88bzUnAlbyXHMBI5Qx0ONPsDRD99b6DKzYz8c3u3ZZrfvHTVngtQK6EIlekt5bRyPYi828YmbaqDV2FRJBxMaqQktKmqKZhMDvjma9KD4Kaycmbykdka5Emk9yWhjJLgaYgCVZrjJAtGdtdf_jDS2PKj-B84Rk1QX5NVC63XmdyjqT1ojPLVsOWVrDxDUaIc0vnwhGoMElbx7Il5Ko_o3Q",
  currentCard: 8,
  totalCards: 10,
};

const ADAM_ACTIVITY: CurrentActivity = {
  id: "game-2",
  title: "Flash Card — Animal Sounds",
  type: "FLASH CARD",
  targetSound: "/b/ sound",
  img:
    "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?w=400&auto=format&fit=crop&q=80",
  currentCard: 4,
  totalCards: 6,
};

export const INITIAL_CHILDREN: Child[] = [
  {
    // ERD-oriented child fields
    id: "child-1",
    parentId: "parent-1",
    name: "Aisyah Maya",
    gender: "Female",
    dateOfBirth: "2020-03-12",
    createdAt: "2025-01-12T00:00:00.000Z",
    updatedAt: "2025-09-14T00:00:00.000Z",

    // UI-only fields retained for current components
   
    img: aisyahProfile,
    avatarUrl: aisyahProfile,
    ageShort: "5 yrs",
    ageTag: "5 years old · Beginner",
    level: "Beginner Articulation",
    starsEarned: 24,
    streakDays: 4,
    targetSounds: ["/s/", "/r/", "/l/"],
    therapistName: "Dr. Amirul, CCC-SLP",
    therapistNote:
      "Aisyah is practising initial /s/ words. Continue short, positive practice sessions and follow guidance from the child's speech therapist.",
    currentActivity: AISYAH_ACTIVITY,
    weeklyStats: {
      "8 Sep 2025 – 14 Sep 2025": {
        accuracy: 78,
        minutes: 48,
        sessions: 5,
        trendText: "↗ steady phoneme improvement",
      },
      "1 Sep 2025 – 7 Sep 2025": {
        accuracy: 72,
        minutes: 36,
        sessions: 4,
        trendText: "↗ +6% from the previous week",
      },
      "25 Aug 2025 – 31 Aug 2025": {
        accuracy: 66,
        minutes: 25,
        sessions: 3,
        trendText: "→ steady baseline",
      },
      "18 Aug 2025 – 24 Aug 2025": {
        accuracy: 64,
        minutes: 30,
        sessions: 4,
        trendText: "★ practice baseline",
      },
    },
  },
  {
    id: "child-2",
    parentId: "parent-2",
    name: "Adam",
    gender: "Male",
    dateOfBirth: "2022-06-20",
    createdAt: "2025-02-10T00:00:00.000Z",
    updatedAt: "2025-09-14T00:00:00.000Z",

    img:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCk7iGFXNL1opcvfm1UINmUIiGzRX1kb5x8cPcF8hcV3j43J02u7-__dCf33qkv09GqXJ0iehtG7Fi4G-x4x3esiFYfvp8xsbE8gv07OvzdVkLUGZTY5BGtssbWNdEsi1SUjs8VEEw_iwgXRdfnlnAg6Dgygt9NRY4k9q9MzvCOzG92rbpllRpGhlszqDQ2lvvyX0E3iEcyiqS8yPbQ02DVbcloJFZUAqWgFFtDQl1mY57jPu-Pe2HIuA",
    avatarUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCk7iGFXNL1opcvfm1UINmUIiGzRX1kb5x8cPcF8hcV3j43J02u7-__dCf33qkv09GqXJ0iehtG7Fi4G-x4x3esiFYfvp8xsbE8gv07OvzdVkLUGZTY5BGtssbWNdEsi1SUjs8VEEw_iwgXRdfnlnAg6Dgygt9NRY4k9q9MzvCOzG92rbpllRpGhlszqDQ2lvvyX0E3iEcyiqS8yPbQ02DVbcloJFZUAqWgFFtDQl1mY57jPu-Pe2HIuA",
    ageShort: "3 yrs",
    ageTag: "3 years old · Beginner",
    level: "Early Articulation",
    starsEarned: 12,
    streakDays: 2,
    targetSounds: ["/b/", "/m/", "/p/"],
    therapistName: "Dr. Darina, CCC-SLP",
    therapistNote:
      "Adam enjoys animal imitation sounds. Keep activities brief, playful, and appropriate to his current practice plan.",
    currentActivity: ADAM_ACTIVITY,
    weeklyStats: {
      "8 Sep 2025 – 14 Sep 2025": {
        accuracy: 82,
        minutes: 22,
        sessions: 3,
        trendText: "↗ more practice sessions completed",
      },
      "1 Sep 2025 – 7 Sep 2025": {
        accuracy: 75,
        minutes: 18,
        sessions: 2,
        trendText: "↗ new practice sounds added",
      },
      "25 Aug 2025 – 31 Aug 2025": {
        accuracy: 70,
        minutes: 15,
        sessions: 2,
        trendText: "→ baseline established",
      },
      "18 Aug 2025 – 24 Aug 2025": {
        accuracy: 65,
        minutes: 10,
        sessions: 1,
        trendText: "★ initial practice baseline",
      },
    },
  },
];

/* =========================================
   DATE RANGES
   UI filter values, not database records.
========================================= */

export const DATE_RANGES: string[] = [
  "8 Sep 2025 – 14 Sep 2025",
  "1 Sep 2025 – 7 Sep 2025",
  "25 Aug 2025 – 31 Aug 2025",
  "18 Aug 2025 – 24 Aug 2025",
];

/* =========================================
   ANIMAL FLASHCARDS
   These are game-content records for the frontend.
========================================= */

export const ANIMAL_FLASHCARDS: FlashCardItem[] = [
  {
    id: 1,
    word: "Sun",
    emoji: "☀️",
    hint: "Smile gently and make a long /s/ sound: sss!",
    sentence: "The sun is bright.",
    targetPhoneme: "/s/",
    phonemePosition: "initial",
  },
  {
    id: 2,
    word: "Snake",
    emoji: "🐍",
    hint: "Keep your tongue behind your teeth and make a smooth /s/ sound.",
    sentence: "The snake slides in the grass.",
    targetPhoneme: "/s/",
    phonemePosition: "initial",
  },
  {
    id: 3,
    word: "Seal",
    emoji: "🦭",
    hint: "Make a smooth, quiet /s/ sound at the beginning.",
    sentence: "The seal swims in the sea.",
    targetPhoneme: "/s/",
    phonemePosition: "initial",
  },
  {
    id: 4,
    word: "Squirrel",
    emoji: "🐿️",
    hint: "Try the beginning blend slowly: /skw/.",
    sentence: "The squirrel finds a nut.",
    targetPhoneme: "/skw/",
    phonemePosition: "blend",
  },
  {
    id: 5,
    word: "Swan",
    emoji: "🦢",
    hint: "Start with /s/ and move smoothly into /w/.",
    sentence: "The swan swims on the lake.",
    targetPhoneme: "/sw/",
    phonemePosition: "blend",
  },
  {
    id: 6,
    word: "Fox",
    emoji: "🦊",
    hint: "Listen for the /s/ sound at the end of the word.",
    sentence: "The fox is quick.",
    targetPhoneme: "/s/",
    phonemePosition: "final",
  },
  {
    id: 7,
    word: "Star",
    emoji: "⭐",
    hint: "Say the /st/ blend slowly, then try it again.",
    sentence: "The star shines at night.",
    targetPhoneme: "/st/",
    phonemePosition: "blend",
  },
  {
    id: 8,
    word: "Horse",
    emoji: "🐴",
    hint: "Listen for the /s/ sound at the end.",
    sentence: "The horse runs.",
    targetPhoneme: "/s/",
    phonemePosition: "final",
  },
  {
    id: 9,
    word: "Mouse",
    emoji: "🐭",
    hint: "Stretch the final /s/ gently.",
    sentence: "The mouse eats cheese.",
    targetPhoneme: "/s/",
    phonemePosition: "final",
  },
  {
    id: 10,
    word: "Stop",
    emoji: "🛑",
    hint: "Say /s/ first, then add /t/: s-t-op.",
    sentence: "Please stop at the sign.",
    targetPhoneme: "/st/",
    phonemePosition: "blend",
  },
];

/* =========================================
   ACTIVITIES / GAME CATALOGUE
   UI catalogue entries; progress is mock presentation data.
========================================= */

export const ACTIVITIES_LIST: Activity[] = [
  {
    id: "game-1",
    title: "Flash Cards — Sunny Sounds",
    category: "Flash Card",
    description: "Practise target words with friendly pictures and audio prompts.",
    difficulty: "Beginner",
    duration: "5–8 mins",
    icon: "pets",
    targetSound: "/s/",
    completedCards: 8,
    totalCards: 10,
    progress: 80,
    tagColor: "bg-[#0EB4C9]",
  },
  {
    id: "game-2",
    title: "Tap & Speak — Animal Friends",
    category: "Interactive Game",
    description: "Tap a picture, listen to the target word, and try saying it.",
    difficulty: "Beginner",
    duration: "5–8 mins",
    icon: "sports_esports",
    targetSound: "/b/, /m/, /p/",
    completedCards: 5,
    totalCards: 10,
    progress: 50,
    tagColor: "bg-[#F59E0B]",
  },
  {
    id: "game-3",
    title: "Read-Aloud Studio",
    category: "Story",
    description: "Practise short, child-friendly sentences with guided highlighting.",
    difficulty: "Intermediate",
    duration: "8–10 mins",
    icon: "auto_stories",
    targetSound: "/s/ blends",
    completedCards: 2,
    totalCards: 8,
    progress: 25,
    tagColor: "bg-[#0EB4C9]",
  },
  {
    id: "game-4",
    title: "Sound Warm-Up",
    category: "Mouth Motor",
    description: "A short warm-up before beginning speech-practice activities.",
    difficulty: "Beginner",
    duration: "4 mins",
    icon: "face",
    targetSound: "Warm-up",
    completedCards: 3,
    totalCards: 5,
    progress: 60,
    tagColor: "bg-[#10B981]",
  },
  {
    id: "game-5",
    title: "Dino Sound Adventure",
    category: "Interactive Game",
    description: "Practise selected target words through a playful dinosaur theme.",
    difficulty: "Intermediate",
    duration: "8–10 mins",
    icon: "sports_esports",
    targetSound: "/r/",
    completedCards: 5,
    totalCards: 12,
    progress: 42,
    tagColor: "bg-[#F59E0B]",
  },
  {
    id: "game-6",
    title: "Sound Detective",
    category: "Interactive Game",
    description: "Listen carefully and practise distinguishing target sounds.",
    difficulty: "Advanced",
    duration: "7 mins",
    icon: "search",
    targetSound: "/ch/ and /sh/",
    completedCards: 1,
    totalCards: 10,
    progress: 10,
    tagColor: "bg-[#F59E0B]",
  },
];

/* =========================================
   PHONEME / ANALYTICS MOCK DATA
   Replace with aggregated assessment records when backend is connected.
========================================= */

export const PHONEME_DATA: PhonemeMetric[] = [
  {
    sound: "/s/",
    ipa: "[s]",
    accuracy: 82,
    status: "mastered",
    testedCount: 140,
    wordsSample: ["Sun", "Snake", "Seal", "Mouse", "Horse"],
  },
  {
    sound: "/r/",
    ipa: "[ɹ]",
    accuracy: 64,
    status: "in-progress",
    testedCount: 95,
    wordsSample: ["Rabbit", "Red", "Car", "Star"],
  },
  {
    sound: "/l/",
    ipa: "[l]",
    accuracy: 75,
    status: "in-progress",
    testedCount: 110,
    wordsSample: ["Lion", "Lemon", "Ball", "Look"],
  },
  {
    sound: "/th/",
    ipa: "[θ]",
    accuracy: 52,
    status: "developing",
    testedCount: 60,
    wordsSample: ["Thumb", "Thank", "Path", "Think"],
  },
  {
    sound: "/k/",
    ipa: "[k]",
    accuracy: 91,
    status: "mastered",
    testedCount: 155,
    wordsSample: ["Cat", "Duck", "Cookie", "Kite"],
  },
  {
    sound: "/ch/",
    ipa: "[tʃ]",
    accuracy: 88,
    status: "mastered",
    testedCount: 88,
    wordsSample: ["Cheese", "Chair", "Watch", "Beach"],
  },
];

/* =========================================
   NOTIFICATIONS
   UI notifications; connect to notification/event records later.
========================================= */

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-1",
    title: "Practice milestone",
    message: "Aisyah completed a practice milestone in the mock animal flashcards.",
    icon: "celebration",
    color: "text-[#0EB4C9] bg-[#EFFBFC]",
    read: false,
    timeAgo: "10 mins ago",
  },
  {
    id: "notif-2",
    title: "Practice reminder",
    message: "There are practice activities available for today.",
    icon: "timer",
    color: "text-[#F59E0B] bg-[#FFFBEB]",
    read: false,
    timeAgo: "2 hours ago",
  },
  {
    id: "notif-3",
    title: "Practice guidance",
    message: "A practice guidance note is available for the target /s/ sound.",
    icon: "assignment_turned_in",
    color: "text-[#10B981] bg-[#ECFDF5]",
    read: true,
    timeAgo: "1 day ago",
  },
];
