export interface ChildProfileRow {
  id: number;
  userId: string;
  name: string;
  gender: string;
  avatar: string;
  dateOfBirth: string;
  createdAt: string;
  updatedAt: string;
  acumulatedStars: number;
}

export interface SodaMetrics {
  substitution: number;
  omission: number;
  distortion: number;
  addition: number;
}

export interface PhonemeOccurrence {
  value: string;
  position: number;
  sequence_order: number;
  error_types: string[];
}

export interface AnalyticsWord {
  id: number;
  word: string;
  syllabus: string;
  syllable_count: number | null;
  audio_url: string | null;
  syllable_audio_url: string[] | null;
  pcc_score: number | null;
  correct_consonants: number;
  attempted_consonants: number;
  phonemes: PhonemeOccurrence[];
}

export interface SyllabusGroup {
  syllabus: string;
  score: number | null;
  correct_consonants: number;
  attempted_consonants: number;
  words: AnalyticsWord[];
}

export interface PhonemeMetric {
  value: string;
  correct_occurrences: number;
  attempted_occurrences: number;
  accuracy: number | null;
}

export interface NextStep {
  id: number;
  title: string;
  subtitle: string;
  iconName: "Repeat" | "GitFork" | "Activity" | "Sparkles" | string;
  actionType: "add" | string;
  target: string | null;
  priority: string;
}

export interface ChildAnalytics {
  child_id: number;
  total_games: number;
  completed_games: number;
  enrolled_programs: number;
  total_programs: number;
  completion_rate: number;
  unlock_threshold: number;
  unlocked: boolean;
  soda: SodaMetrics;
  overall_pcc: number | null;
  phoneme_targets: number;
  phonemes: PhonemeMetric[];
  groups: SyllabusGroup[];
  insight: string;
  recommendations: NextStep[];
}

export interface PracticeGuidanceCitation {
  source: string;
  page: number | null;
  response_generation?: "initial" | "regenerated";
  regeneration_reason?: string;
}

export interface PracticeGuidance {
  target_summary: string;
  answer: string;
  citations: PracticeGuidanceCitation[];
}
