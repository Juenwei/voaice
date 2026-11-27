
import axios from "axios";
import type { ContinuePracticeItem } from "../types/continue-practice";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface IncompleteProgressResponse {
  ref_category: {
    id: number;
    name: string | null;
    image_url: string | null;
  } | null;
  ref_game: {
    id: number;
    name: string;
  } | null;
  game: {
    id: number;
    updated_date: string | null;
  } | null;
  game_content: {
    completed_count: number;
    total_count: number;
  } | null;
}

const categoryImages: Record<string, string> = {
  fruits: "/images/fruits.png",
  animals: "/images/animals.png",
  transportation: "/images/transportation.png",
  activities: "/images/activities.png",
};

const getCategoryImage = (
  categoryName: string,
  imageUrl: string | null
): string => {
  if (imageUrl) return imageUrl;

  const key = categoryName.toLowerCase().trim();

  return categoryImages[key] ?? "/images/default-category.png";
};

const mapGameType = (
  gameName: string
): "Tap & Speak" | "Read-Out-Loud" => {
  const normalized = gameName.toLowerCase().trim();

  if (normalized === "reading" || normalized === "read-out-loud") {
    return "Read-Out-Loud";
  }

  return "Tap & Speak";
};

export const getContinuePractice = async (
  childId: number
): Promise<ContinuePracticeItem[]> => {
  if (!API_BASE_URL) {
    throw new Error("API base URL is not configured.");
  }

  if (!Number.isInteger(childId) || childId <= 0) {
    throw new Error("Invalid child ID.");
  }

  const baseUrl = API_BASE_URL.replace(/\/+$/, "");

  try {
    const response = await axios.get<IncompleteProgressResponse[]>(
      `${baseUrl}/games/progress/incomplete`,
      {
        params: {
          child_id: childId,
        },
      }
    );

    return response.data.map((item) => {
      const categoryName =
        item.ref_category?.name ?? "Activities";

      return {
        id: String(item.game?.id ?? ""),
        categoryId: item.ref_category?.id ?? 0,
        categoryName,
        gameId: item.game?.id ?? 0,
        refGameId: item.ref_game?.id ?? 0,
        gameName: item.ref_game?.name ?? "",
        type: mapGameType(item.ref_game?.name ?? ""),
        image: getCategoryImage(
          categoryName,
          item.ref_category?.image_url ?? null
        ),
        currentCard: item.game_content?.completed_count ?? 0,
        totalCards: item.game_content?.total_count ?? 0,
        status: "in_progress",
        lastPlayedAt: item.game?.updated_date ?? "",
      };
    });
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const detail = (
        error.response?.data as { detail?: string } | undefined
      )?.detail;

      throw new Error(
        typeof detail === "string" && detail.trim()
          ? detail
          : error.message || "Failed to load Continue Practice."
      );
    }

    throw error instanceof Error
      ? error
      : new Error("Failed to load Continue Practice.");
  }
};
