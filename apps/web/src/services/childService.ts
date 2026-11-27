
import axios from "axios";
import type { Child, CurrentActivity } from "../types/child";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// =====================================================
// BACKEND RESPONSE
// =====================================================

interface ChildAPI {
  id: number;
  user_id?: string;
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

// =====================================================
// CREATE / UPDATE INPUT
// =====================================================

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

// =====================================================
// HELPER FUNCTIONS
// =====================================================

const calculateAge = (dob: string): number => {
  const birthDate = new Date(`${dob.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(birthDate.getTime())) {
    return 0;
  }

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

// =====================================================
// MAP BACKEND DATA TO FRONTEND
// =====================================================

const mapChildToFrontend = (
  data: ChildAPI,
  parentId: string
): Child => {
  const age = calculateAge(data.dob);

  // Preserve the avatar selected and saved in the database.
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

    // Avatar
    img: avatar,
    avatarUrl: avatar,

    // Age
    ageShort: `${age} yrs`,
    ageTag: `${age} years old`,

    // Progress
    level: data.level,
    starsEarned: data.accumulated_stars,
    streakDays: data.streak_days,

    // Therapy information
    targetSounds: data.target_sounds ?? [],
    therapistName: data.therapist_name ?? "Not assigned",
    therapistNote: data.insight ?? "No insight available yet.",

    // Default values until actual activity data is connected
    weeklyStats: {},
    currentActivity,
  };
};

// =====================================================
// API HELPER
// =====================================================

const getChildEndpoint = (userId: string) => {
  if (!API_BASE_URL) {
    throw new Error("API base URL is not configured.");
  }

  if (!userId) {
    throw new Error("User ID is required.");
  }

  const params = new URLSearchParams({
    user_id: userId,
  });

  return params;
};

const handleResponse = async <T>(
  response: Response
): Promise<T> => {
  if (!response.ok) {
    const message = await response.text();

    throw new Error(
      message || `Request failed: ${response.status}`
    );
  }

  return response.json() as Promise<T>;
};

// =====================================================
// GET: RETRIEVE CHILDREN
// =====================================================

export const getChildren = async (
  userId: string
): Promise<Child[]> => {
  const params = getChildEndpoint(userId);

  const response = await fetch(
    `${API_BASE_URL}/children/?${params.toString()}`
  );

  const data = await handleResponse<ChildAPI[]>(response);

  return data.map((child) =>
    mapChildToFrontend(child, userId)
  );
};

// =====================================================
// POST: CREATE CHILD
// =====================================================

export const createChild = async (
  child: CreateChildInput,
  userId: string
): Promise<Child> => {
  const params = getChildEndpoint(userId);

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

  const data = await handleResponse<ChildAPI>(response);

  return mapChildToFrontend(data, userId);
};

// =====================================================
// PUT: UPDATE CHILD
// =====================================================

export const updateChild = async (
  childId: number | string,
  child: Partial<CreateChildInput>,
  userId: string
): Promise<Child> => {
  const params = getChildEndpoint(userId);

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

  const data = await handleResponse<ChildAPI>(response);

  return mapChildToFrontend(data, userId);
};

// =====================================================
// PATCH: ADD CHILD STARS
// =====================================================

export interface ChildStarsIncrementRequest {
  amount: number;
}

export const addChildStars = async (
  childId: number | string,
  amount: number
): Promise<Child> => {
  if (!API_BASE_URL) {
    throw new Error("API base URL is not configured.");
  }

  const clampedAmount = Math.max(1, Math.min(100, Math.floor(amount)));
  const baseUrl = API_BASE_URL.replace(/\/+$/, "");
  const endpoint = `${baseUrl}/children/${encodeURIComponent(childId)}/stars`;

  try {
    const response = await axios.patch<ChildAPI>(
      endpoint,
      { amount: clampedAmount } satisfies ChildStarsIncrementRequest,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return mapChildToFrontend(response.data, response.data.user_id ?? "");
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const detail = (error.response?.data as { detail?: string } | undefined)?.detail;
      const message =
        typeof detail === "string" && detail.trim()
          ? detail
          : error.message || `Request failed: ${error.response?.status ?? "unknown"}`;
      throw new Error(message, { cause: error });
    }
    throw error instanceof Error ? error : new Error("Failed to add child stars.");
  }
};

// =====================================================
// DELETE: DELETE CHILD
// =====================================================

export const deleteChild = async (
  childId: number | string,
  userId: string
): Promise<{ message: string; child_id: number }> => {
  const params = getChildEndpoint(userId);

  const response = await fetch(
    `${API_BASE_URL}/children/${childId}?${params.toString()}`,
    {
      method: "DELETE",
    }
  );

  return handleResponse(response);
};
