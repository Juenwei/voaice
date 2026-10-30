/**
 * Mock User Data for voAIce Pediatric Clinical Suite
 * Contains patient demographic profile, learning progress,
 * and the isUnlock boolean flag that controls locked/unlocked diagnostic analytics.
 */

import AisyahProfile from "@/src/assets/aisyah-profile.png";
import ProfileIcon from "@/src/assets/analysis/profile-icon.svg";
import type { ChildProfileRow } from "@/src/types/analytics";

export const TEMPORARY_ANALYTICS_CHILD_ID = 2;

export const MOCK_CHILD_DATA: ChildProfileRow = {
  id: TEMPORARY_ANALYTICS_CHILD_ID,
  userId: "temporary-user-id",
  name: "Aisyah Farhana",
  gender: "Female",
  avatar: AisyahProfile,
  dateOfBirth: "2021-08-28",
  createdAt: "2025-01-12T00:00:00Z",
  updatedAt: "2025-01-12T00:00:00Z",
  acumulatedStars: 0,
};

export interface UserClinicalProfile {
  id: string;
  name: string;
  age: string;
  enrolledDate: string;
  streakDays: number;
  learningPath: string;
  enrolledProgramsCount: number;
  totalProgramsCount: number;
  completedBasicLessons: number;
  totalBasicLessons: number;
  vocalTrialsCount: number;
  requiredTrialsCount: number;
  avatarUrl: string;
  isUnlock: boolean;
}

export const MOCK_USER_DATA: UserClinicalProfile = {
  age: "5 yrs 2 mos",
  avatarUrl: ProfileIcon,
  completedBasicLessons: 10,
  enrolledDate: "12 Jan 2025",
  enrolledProgramsCount: 3,
  id: "patient-aisyah-001",
  isUnlock: true, // Unlocked by default; can be toggled to false to simulate locked state
  learningPath: "Pediatric Articulation Path",
  name: "Aisyah Farhana",
  requiredTrialsCount: 10,
  streakDays: 14,
  totalBasicLessons: 10,
  totalProgramsCount: 3,
  vocalTrialsCount: 10,
};

export const MOCK_LOCKED_USER_DATA: UserClinicalProfile = {
  ...MOCK_USER_DATA,
  isUnlock: false,
  vocalTrialsCount: 6,
};
