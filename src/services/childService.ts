import type { Child, CurrentActivity } from "../data/mock-data";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Backend child response
interface ChildAPI {
  id: number;
  name: string;
  gender: string | null;
  avatar: string | null;
  dob: string;
  accumulated_stars: number;
  streak_days: number;
  created_at: string;
  updated_at: string;
  insight: string | null;
  level: string;
  therapist_name: string | null;
  target_sounds: string[];
}

export interface CreateChildInput {
  name: string;
  gender: string;
  avatar: string;
  dob: string;
  insight?: string;
  level?: string;
  therapist_name?: string;
  target_sounds?: string[];
  streak_days?: number;
}

// Calculate age from DOB
const calculateAge = (dob: string): number => {
  const birthDate = new Date(`${dob.slice(0, 10)}T00:00:00`);
  const today = new Date();

  let age = today.getFullYear() - birthDate.getFullYear();

  if (
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return Math.max(0, age);
};

// Map backend response to frontend Child type
const mapChildToFrontend = (data: ChildAPI, parentId: string): Child => {
  const age = calculateAge(data.dob);
  const avatar = data.avatar || "🧒";

  const currentActivity: CurrentActivity = {
    id: "",
    title: "No activity yet",
    type: "",
    targetSound: "",
    img: "",
    currentCard: 0,
    totalCards: 0,
  };

  return {
    id: String(data.id),
    parentId,
    name: data.name,
    gender: data.gender || "",
    dateOfBirth: data.dob,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    img: avatar,
    avatarUrl: avatar,
    ageShort: `${age} yrs`,
    ageTag: `${age} years old`,
    level: data.level,
    starsEarned: data.accumulated_stars,
    streakDays: data.streak_days,
    targetSounds: data.target_sounds,
    therapistName: data.therapist_name ?? "Not assigned",
    therapistNote: data.insight ?? "No insight available yet.",
    weeklyStats: {},
    currentActivity,
  };
};

// GET: Retrieve children
export const getChildren = async (userId: string): Promise<Child[]> => {
  if (!userId) {
    throw new Error("User ID is required to retrieve children.");
  }

  const params = new URLSearchParams({
    user_id: userId,
  });

  const response = await fetch(
    `${API_BASE_URL}/children/?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error(
      `Failed to retrieve children: ${response.status}`
    );
  }

  const data: ChildAPI[] = await response.json();

  return data.map((child) => mapChildToFrontend(child, userId));
};

// POST: Create child
export const createChild = async (
  child: CreateChildInput,
  userId: string
): Promise<Child> => {
  if (!userId) {
    throw new Error("User ID is required to create a child profile.");
  }

  const params = new URLSearchParams({
    user_id: userId,
  });

  const response = await fetch(
    `${API_BASE_URL}/children/?${params.toString()}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(child),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to create child: ${response.status}`);
  }

  const data: ChildAPI = await response.json();

  return mapChildToFrontend(data, userId);
};

// PUT: Update child
export const updateChild = async (
  childId: number | string,
  child: Partial<CreateChildInput>,
  userId: string
): Promise<Child> => {
  if (!userId) {
    throw new Error("User ID is required to update a child profile.");
  }

  const params = new URLSearchParams({
    user_id: userId,
  });

  const response = await fetch(
    `${API_BASE_URL}/children/${childId}?${params.toString()}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(child),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to update child: ${response.status}`);
  }

  const data: ChildAPI = await response.json();
  return mapChildToFrontend(data, userId);
};

// PATCH: Atomically add earned stars to child's accumulated_stars
export const addChildStars = async (
  childId: number | string,
  amount: number,
  parentId = ""
): Promise<Child> => {
  const safeAmount = Math.floor(amount);
  if (!Number.isFinite(safeAmount) || safeAmount <= 0) {
    throw new Error("Star amount must be a positive integer.");
  }

  const response = await fetch(
    `${API_BASE_URL}/children/${childId}/stars`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: safeAmount }),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to add stars to child: ${response.status}`);
  }

  const data: ChildAPI = await response.json();
  return mapChildToFrontend(data, parentId);
};

// DELETE: Delete child
export const deleteChild = async (
  childId: number | string,
  userId: string
): Promise<{ message: string; child_id: number }> => {
  if (!userId) {
    throw new Error("User ID is required to delete a child profile.");
  }

  const params = new URLSearchParams({
    user_id: userId,
  });

  const response = await fetch(
    `${API_BASE_URL}/children/${childId}?${params.toString()}`,
    {
      method: "DELETE",
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to delete child: ${response.status}`);
  }

  return response.json();
};
