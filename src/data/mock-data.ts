/* eslint-disable sort-keys */
import type {
  Child,
  FlashCardItem,
  Activity,
  PhonemeMetric,
  AppNotification,
  ParentAccount,
} from "../types";

/* =========================================
   PARENT ACCOUNTS
========================================= */

export const INITIAL_PARENTS: ParentAccount[] = [
  {
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
    email: "Mia@gmail.com",
    id: "parent-1",
    name: "Mia",
    relationship: "Parent & Guardian",
  },
  {
    avatar:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
    email: "sarah.miller@gmail.com",
    id: "parent-2",
    name: "Sarah Miller",
    relationship: "Mother",
  },
];

/* =========================================
   CHILDREN
========================================= */

export const INITIAL_CHILDREN: Child[] = [
  {
    ageShort: "5 yrs",
    ageTag: "5 years old · Beginner",
    currentActivity: {
      currentCard: 8,
      img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAhF3ITDjJISBhC-mupUWrGW86UPZb7ybhd88bzUnAlbyXHMBI5Qx0ONPsDRD99b6DKzYz8c3u3ZZrfvHTVngtQK6EIlekt5bRyPYi828YmbaqDV2FRJBxMaqQktKmqKZhMDvjma9KD4Kaycmbykdka5Emk9yWhjJLgaYgCVZrjJAtGdtdf_jDS2PKj-B84Rk1QX5NVC63XmdyjqT1ojPLVsOWVrDxDUaIc0vnwhGoMElbx7Il5Ko_o3Q",
      targetSound: "Target /s/ sound",
      title: "Flash Card — Furry Friends",
      totalCards: 10,
      type: "FLASH CARD",
    },
    id: "child-1",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuACAmo-O4Cd9gLSomseR4GOTkX0qNGY0qA_CeJhzmwRgq3AGuEZWgIOMmHIdxvW32LfcoEUz6nJKR3gu7IpMDOm2zNx0rIhAzI5ozMTAzhRyHLRArqqGSlxzCShUbL1BaybTYUr5HGdZmeRm-55d10alWyL-j7U9LGJsIrTKKQt1LvNxo7d-KKgXN-0btWzRsZUwHv6S8smVsUCrxMSHdOlcOU5K9qGvaPvPBma5JpPn9X-pm8hsX1PoQ",
    level: "Beginner Articulation",
    name: "Aisyah",
    starsEarned: 24,
    streakDays: 4,
    targetSounds: ["/s/", "/r/", "/l/"],
    therapistName: "Dr. Amirul, CCC-SLP",
    therapistNote:
      "Aisyah is showing excellent tongue placement behind front teeth for initial /s/ words! Continue gentle reinforcement at home with 5-10 cards daily.",
    weeklyStats: {
      "1 Sep 2025 – 7 Sep 2025": {
        accuracy: 72,
        minutes: 36,
        sessions: 4,
        trendText: "↗ +6% increase from previous week",
      },
      "18 Aug 2025 – 24 Aug 2025": {
        accuracy: 64,
        minutes: 30,
        sessions: 4,
        trendText: "★ therapy milestone started",
      },
      "25 Aug 2025 – 31 Aug 2025": {
        accuracy: 66,
        minutes: 25,
        sessions: 3,
        trendText: "→ steady baseline",
      },
      "8 Sep 2025 – 14 Sep 2025": {
        accuracy: 78,
        minutes: 48,
        sessions: 5,
        trendText: "↗ steady phoneme improvement",
      },
    },
  },

  {
    ageShort: "3 yrs",
    ageTag: "3 years old · Toddler",
    currentActivity: {
      currentCard: 4,
      img: "https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?w=400&auto=format&fit=crop&q=80",
      targetSound: "Target /b/ sound",
      title: "Flash Card — Animal Sounds",
      totalCards: 6,
      type: "FLASH CARD",
    },
    id: "child-2",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCk7iGFXNL1opcvfm1UINmUIiGzRX1kb5x8cPcF8hcV3j43J02u7-__dCf33qkv09GqXJ0iehtG7Fi4G-x4x3esiFYfvp8xsbE8gv07OvzdVkLUGZTY5BGtssbWNdEsi1SUjs8VEEw_iwgXRdfnlnAg6Dgygt9NRY4k9q9MzvCOzG92rbpllRpGhlszqDQ2lvvyX0E3iEcyiqS8yPbQ02DVbcloJFZUAqWgFFtDQl1mY57jPu-Pe2HIuA",
    level: "Early Toddler Articulation",
    name: "Adam",
    starsEarned: 12,
    streakDays: 2,
    targetSounds: ["/b/", "/m/", "/p/"],
    therapistName: "Dr. Darina, CCC-SLP",
    therapistNote:
      'Adam responds delightfully to animal imitation noises. Focus on bilabial lip closure: "ba-ba", "moo", and "pop".',
    weeklyStats: {
      "1 Sep 2025 – 7 Sep 2025": {
        accuracy: 75,
        minutes: 18,
        sessions: 2,
        trendText: "↗ new phonemes added",
      },
      "18 Aug 2025 – 24 Aug 2025": {
        accuracy: 65,
        minutes: 10,
        sessions: 1,
        trendText: "★ initial assessment",
      },
      "25 Aug 2025 – 31 Aug 2025": {
        accuracy: 70,
        minutes: 15,
        sessions: 2,
        trendText: "→ baseline established",
      },
      "8 Sep 2025 – 14 Sep 2025": {
        accuracy: 82,
        minutes: 22,
        sessions: 3,
        trendText: "↗ great attention span",
      },
    },
  },
];

/* =========================================
   DATE RANGES
========================================= */

export const DATE_RANGES: string[] = [
  "8 Sep 2025 – 14 Sep 2025",
  "1 Sep 2025 – 7 Sep 2025",
  "25 Aug 2025 – 31 Aug 2025",
  "18 Aug 2025 – 24 Aug 2025",
];

/* =========================================
   ANIMAL FLASHCARDS
========================================= */

export const ANIMAL_FLASHCARDS: FlashCardItem[] = [
  {
    emoji: "🦁",
    hint: "Smile and hiss like a little friendly snake!",
    id: 1,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAhF3ITDjJISBhC-mupUWrGW86UPZb7ybhd88bzUnAlbyXHMBI5Qx0ONPsDRD99b6DKzYz8c3u3ZZrfvHTVngtQK6EIlekt5bRyPYi828YmbaqDV2FRJBxMaqQktKmqKZhMDvjma9KD4Kaycmbykdka5Emk9yWhjJLgaYgCVZrjJAtGdtdf_jDS2PKj-B84Rk1QX5NVC63XmdyjqT1ojPLVsOWVrDxDUaIc0vnwhGoMElbx7Il5Ko_o3Q",
    phonemePosition: "initial",
    sentence: "The sun shines on the golden lion cub.",
    targetPhoneme: "/s/",
    word: "Sun Lion",
  },
  {
    emoji: "🐍",
    hint: "Keep teeth lightly touching: Ssssss!",
    id: 2,
    phonemePosition: "initial",
    sentence: "Sammy the snake slithers softly in the grass.",
    targetPhoneme: "/s/",
    word: "Silly Snake",
  },
  {
    emoji: "🦭",
    hint: "Tongue stays behind teeth, blow smooth air!",
    id: 3,
    phonemePosition: "initial",
    sentence: "The happy seal swims across the sea.",
    targetPhoneme: "/s/",
    word: "Sea Seal",
  },
  {
    emoji: "🐿️",
    hint: "Start with /s/ then make a rounded kiss shape.",
    id: 4,
    phonemePosition: "blend",
    sentence: "The small squirrel munches on sweet seeds.",
    targetPhoneme: "/skw/",
    word: "Squirrel Snack",
  },
  {
    emoji: "🦢",
    hint: "Hiss the /s/, then round your lips for /w/.",
    id: 5,
    phonemePosition: "blend",
    sentence: "A graceful swan glides through the lake.",
    targetPhoneme: "/sw/",
    word: "Swan Lake",
  },
  {
    emoji: "🦊",
    hint: 'End with a crisp "ks" sound like a ticking clock!',
    id: 6,
    phonemePosition: "final",
    sentence: "The red fox hides in the green box.",
    targetPhoneme: "/ks/",
    word: "Clever Fox",
  },
  {
    emoji: "⭐",
    hint: "Ssss-pot! Pop your lips after the hiss.",
    id: 7,
    phonemePosition: "blend",
    sentence: "The bright starfish sparkles on the sand.",
    targetPhoneme: "/sp/",
    word: "Spotted Starfish",
  },
  {
    emoji: "🐴",
    hint: "Finish with a soft breezy /s/ sound.",
    id: 8,
    phonemePosition: "final",
    sentence: "The gentle horse gallops through tall grass.",
    targetPhoneme: "/s/",
    word: "Gentle Horse",
  },
  {
    emoji: "🐭",
    hint: "Mou-ssse! Hold that smiling hiss sound.",
    id: 9,
    phonemePosition: "final",
    sentence: "The little brown mouse loves yellow cheese.",
    targetPhoneme: "/s/",
    word: "Sweet Mouse",
  },
  {
    emoji: "🦓",
    hint: "Hiss into a tap: Sss-tap!",
    id: 10,
    phonemePosition: "blend",
    sentence: "The zebra runs with black and white stripes.",
    targetPhoneme: "/st/",
    word: "Striped Zebra",
  },
];

/* =========================================
   ACTIVITIES
========================================= */

export const ACTIVITIES_LIST: Activity[] = [
  {
    category: "Flash Card",
    completedCards: 8,
    description: "Practice the smiling /s/ phoneme with fun animal companions.",
    difficulty: "Beginner",
    duration: "5-8 mins",
    icon: "pets",
    id: "act-1",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAhF3ITDjJISBhC-mupUWrGW86UPZb7ybhd88bzUnAlbyXHMBI5Qx0ONPsDRD99b6DKzYz8c3u3ZZrfvHTVngtQK6EIlekt5bRyPYi828YmbaqDV2FRJBxMaqQktKmqKZhMDvjma9KD4Kaycmbykdka5Emk9yWhjJLgaYgCVZrjJAtGdtdf_jDS2PKj-B84Rk1QX5NVC63XmdyjqT1ojPLVsOWVrDxDUaIc0vnwhGoMElbx7Il5Ko_o3Q",
    progress: 80,
    tagColor: "bg-[#0EB4C9]",
    targetSound: "/s/ Sound",
    title: "Flash Card — Furry Friends",
    totalCards: 10,
  },
  {
    category: "Interactive Game",
    completedCards: 5,
    description:
      "Vocalic and retroflex /r/ vocal toning game with playful dinos.",
    difficulty: "Intermediate",
    duration: "8-10 mins",
    icon: "sports_esports",
    id: "act-2",
    progress: 45,
    tagColor: "bg-[#F59E0B]",
    targetSound: "/r/ Sound",
    title: "Dino Roar & Whispers",
    totalCards: 12,
  },
  {
    category: "Flash Card",
    completedCards: 6,
    description:
      "Tongue-tip elevation practice on the alveolar ridge with aquatic friends.",
    difficulty: "Beginner",
    duration: "6 mins",
    icon: "water",
    id: "act-3",
    progress: 60,
    tagColor: "bg-[#10B981]",
    targetSound: "/l/ Sound",
    title: "Sea Turtle Sounds",
    totalCards: 10,
  },
  {
    category: "Story",
    completedCards: 2,
    description:
      "Read-along speech adventure emphasizing /st/, /sp/, and /sk/ blends.",
    difficulty: "Intermediate",
    duration: "10 mins",
    icon: "auto_stories",
    id: "act-4",
    progress: 25,
    tagColor: "bg-[#0EB4C9]",
    targetSound: "/s/ Blends",
    title: "Sammy’s Sunny Sunday",
    totalCards: 8,
  },
  {
    category: "Mouth Motor",
    completedCards: 5,
    description:
      "Facial and articulatory warm-up exercises recommended by Dr. Clara.",
    difficulty: "Beginner",
    duration: "4 mins",
    icon: "face_retouching_natural",
    id: "act-5",
    progress: 100,
    tagColor: "bg-[#10B981]",
    targetSound: "Oral Placement",
    title: "Mirror Tongue Gym",
    totalCards: 5,
  },
  {
    category: "Interactive Game",
    completedCards: 1,
    description:
      "Distinguish between palatal fricative and affricate sounds with train whistles.",
    difficulty: "Advanced",
    duration: "7 mins",
    icon: "train",
    id: "act-6",
    progress: 10,
    tagColor: "bg-[#F59E0B]",
    targetSound: "/ch/ & /sh/",
    title: "Twister Express: Train Chug",
    totalCards: 10,
  },
];

/* =========================================
   PHONEME DATA
========================================= */

export const PHONEME_DATA: PhonemeMetric[] = [
  {
    accuracy: 82,
    ipa: "[s]",
    sound: "/s/",
    status: "mastered",
    testedCount: 140,
    wordsSample: ["Sun", "Snake", "Seal", "Sweet", "House"],
  },
  {
    accuracy: 64,
    ipa: "[ɹ]",
    sound: "/r/",
    status: "in-progress",
    testedCount: 95,
    wordsSample: ["Roar", "Rabbit", "Car", "Red", "Star"],
  },
  {
    accuracy: 75,
    ipa: "[l]",
    sound: "/l/",
    status: "in-progress",
    testedCount: 110,
    wordsSample: ["Lion", "Lemon", "Ball", "Look", "Play"],
  },
  {
    accuracy: 52,
    ipa: "[θ]",
    sound: "/th/",
    status: "developing",
    testedCount: 60,
    wordsSample: ["Thumb", "Thank", "Path", "Think"],
  },
  {
    accuracy: 91,
    ipa: "[k]",
    sound: "/k/",
    status: "mastered",
    testedCount: 155,
    wordsSample: ["Cat", "Duck", "Cookie", "Kite"],
  },
  {
    accuracy: 88,
    ipa: "[tʃ]",
    sound: "/ch/",
    status: "mastered",
    testedCount: 88,
    wordsSample: ["Cheese", "Chair", "Watch", "Beach"],
  },
];

/* =========================================
   NOTIFICATIONS
========================================= */

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    color: "text-[#0EB4C9] bg-[#EFFBFC]",
    icon: "celebration",
    id: "notif-1",
    message: "Aisyah reached 80% accuracy in animal flashcards.",
    read: false,
    timeAgo: "10 mins ago",
    title: "Target Sound Mastered! 🎉",
  },
  {
    color: "text-[#F59E0B] bg-[#FFFBEB]",
    icon: "timer",
    id: "notif-2",
    message: "5 minutes left to meet today’s practice goal.",
    read: false,
    timeAgo: "2 hours ago",
    title: "Daily Practice Reminder ⏰",
  },
  {
    color: "text-[#10B981] bg-[#ECFDF5]",
    icon: "assignment_turned_in",
    id: "notif-3",
    message: "Dr. Clara added guidance on /s/ blend exercises.",
    read: true,
    timeAgo: "1 day ago",
    title: "Therapist Note Added 📋",
  },
];
