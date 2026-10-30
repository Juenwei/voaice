import ProfileIcon from "@/src/assets/analysis/profile-icon.svg";
import type { ChildProfileRow } from "@/src/types/analytics";

export const TEMPORARY_ANALYTICS_CHILD_ID = 2;

export const MOCK_CHILD_DATA: ChildProfileRow = {
  id: TEMPORARY_ANALYTICS_CHILD_ID,
  userId: "temporary-user-id",
  name: "Aisyah Farhana",
  gender: "Female",
  avatar: ProfileIcon,
  dateOfBirth: "2021-08-28",
  createdAt: "2025-01-12T00:00:00Z",
  updatedAt: "2025-01-12T00:00:00Z",
  acumulatedStars: 0,
};
