import type { Child, CurrentActivity } from "../data/mock-data";
import { authClient, getAuthToken } from "@/src/lib/auth-client";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

const DEFAULT_PARENT_USER_ID = "zero@gmail.com";

const resolveActiveUserId = async (passedUserId?: string): Promise<string> => {
  if (passedUserId && passedUserId.trim().length > 0) {
    return passedUserId.trim();
  }

  try {
    const session = await authClient.getSession();
    if (session?.data?.user?.id) {
      return session.data.user.id;
    }
    if (session?.data?.user?.email) {
      return session.data.user.email;
    }
  } catch (err) {
    console.warn("Could not retrieve session user id:", err);
  }

  return DEFAULT_PARENT_USER_ID;
};

// Backend child response
interface ChildAPI {
  id: number;
  user_id?: string;
  name: string;
  gender: string | null;
  avatar: string | null;
  dob: string;
  accumulated_stars: number;
  streak_days?: number;
  created_at: string;
  updated_at: string;
  insight: string | null;
}

export interface CreateChildInput {
  name: string;
  gender: string;
  avatar: string;
  dob: string;
  insight: string;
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
const mapChildToFrontend = (data: ChildAPI, parentId?: string): Child => {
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
    parentId: data.user_id || parentId || DEFAULT_PARENT_USER_ID,
    name: data.name,
    gender: data.gender || "",
    dateOfBirth: data.dob,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    img: avatar,
    avatarUrl: avatar,
    ageShort: `${age} yrs`,
    ageTag: `${age} years old`,
    level: "Not assessed",

    // Read actual accumulated stars from backend
    starsEarned: Number(data.accumulated_stars ?? 0),

    // Read streak from backend when the API provides it
    streakDays: Number(data.streak_days ?? 0),

    targetSounds: [],
    therapistName: "Not assigned",
    therapistNote:
      data.insight || "No insight available yet.",
    weeklyStats: {},
    currentActivity,
  };
};

// GET: Retrieve children
export const getChildren = async (userId?: string): Promise<Child[]> => {
  const activeUserId = await resolveActiveUserId(userId);
  const token = await getAuthToken();

  const params = new URLSearchParams({
    user_id: activeUserId,
  });

  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/children/?${params.toString()}`,
    { headers }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to retrieve children: ${response.status}`
    );
  }

  const data: ChildAPI[] = await response.json();

  return data.map((child) => mapChildToFrontend(child, activeUserId));
};

// POST: Create child
export const createChild = async (
  child: CreateChildInput,
  userId?: string
): Promise<Child> => {
  const activeUserId = await resolveActiveUserId(userId);
  const token = await getAuthToken();

  const params = new URLSearchParams({
    user_id: activeUserId,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/children/?${params.toString()}`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: child.name,
        gender: child.gender,
        avatar: child.avatar,
        dob: child.dob,
        insight: child.insight,
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail
        ? (typeof errorData.detail === "string" ? errorData.detail : JSON.stringify(errorData.detail))
        : `Failed to create child: ${response.status}`
    );
  }

  const data: ChildAPI = await response.json();

  return mapChildToFrontend(data, activeUserId);
};

// PUT: Update child
export const updateChild = async (
  childId: number | string,
  child: Partial<CreateChildInput>,
  userId?: string
): Promise<Child> => {
  const activeUserId = await resolveActiveUserId(userId);
  const token = await getAuthToken();

  const params = new URLSearchParams({
    user_id: activeUserId,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/children/${childId}?${params.toString()}`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify(child),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.detail
        ? (typeof errorData.detail === "string" ? errorData.detail : JSON.stringify(errorData.detail))
        : `Failed to update child: ${response.status}`
    );
  }

  const data: ChildAPI = await response.json();
  return mapChildToFrontend(data, activeUserId);
};

// DELETE: Delete child
export const deleteChild = async (
  childId: number | string,
  userId?: string
): Promise<{ message: string; child_id: number }> => {
  const activeUserId = await resolveActiveUserId(userId);
  const token = await getAuthToken();

  const params = new URLSearchParams({
    user_id: activeUserId,
  });

  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/children/${childId}?${params.toString()}`,
    {
      method: "DELETE",
      headers,
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to delete child: ${response.status}`);
  }

  return response.json();
};
