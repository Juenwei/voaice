import type { Child, CurrentActivity } from "../data/mock-data";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

const PARENT_USER_ID = "zero@gmail.com";

// Backend child response
interface ChildAPI {
  id: number;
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
const mapChildToFrontend = (data: ChildAPI): Child => {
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
    parentId: PARENT_USER_ID,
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
export const getChildren = async (userId: string = PARENT_USER_ID): Promise<Child[]> => {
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

  return data.map(mapChildToFrontend);
};

// POST: Create child
export const createChild = async (
  child: CreateChildInput,
  userId: string = PARENT_USER_ID
): Promise<Child> => {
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

  return mapChildToFrontend(data);
};

// PUT: Update child
export const updateChild = async (
  childId: number | string,
  child: Partial<CreateChildInput>,
  userId: string = PARENT_USER_ID
): Promise<Child> => {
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
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.detail
        ? (typeof errorData.detail === "string" ? errorData.detail : JSON.stringify(errorData.detail))
        : `Failed to update child: ${response.status}`
    );
  }

  const data: ChildAPI = await response.json();
  return mapChildToFrontend(data);
};

// DELETE: Delete child
export const deleteChild = async (
  childId: number | string,
  userId: string = PARENT_USER_ID
): Promise<{ message: string; child_id: number }> => {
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
