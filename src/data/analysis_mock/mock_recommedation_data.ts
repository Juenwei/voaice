/**
 * The Mock Data for Analysis's AI Insight Recommendation/Step display, Will be deleted after database implementations.
 */

export interface NextStep {
  id: number;
  title: string;
  subtitle: string;
  iconName: "Repeat" | "GitFork" | "Activity" | "Sparkles" | string;
  actionType: "add" | string;
  target: string | null;
  priority: string;
}

export const MOCK_NEXT_STEPS: NextStep[] = [
  {
    actionType: "add",
    iconName: "Repeat",
    id: 1,
    priority: "High Priority",
    subtitle:
      "Targeted terminal consonant release drills for /s/ sound stabilization",
    target: null,
    title: "Reinforcement Pack: Final /s/ Flashcards",
  },
  {
    actionType: "add",
    iconName: "GitFork",
    id: 2,
    priority: "Next Up",
    subtitle: "Interactive voiced alveolar fricative articulation practice",
    target: null,
    title: "Bridge Syllabus: /z/ Sound Articulation",
  },
];

export const DEFAULT_NEXT_STEPS = MOCK_NEXT_STEPS;
