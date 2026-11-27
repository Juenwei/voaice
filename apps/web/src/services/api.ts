import { getAuthToken } from "@/src/lib/auth-client";
import type {
  ChildAnalytics,
  PracticeGuidance,
} from "@/src/types/analytics";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function checkBackend() {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL must be configured to check the database.");
  }

  const response = await fetch(`${API_BASE_URL}/db-health`);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return (await response.json()) as {
    database_connected: boolean;
    result: number;
  };
}

/**
 * Calls protected FastAPI endpoint using the Better Auth Bearer token.
 */
export async function fetchCurrentUserFromFastAPI() {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL must be configured to check FastAPI auth.");
  }

  const token = await getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers,
  });

  if (!response.ok) {
    throw new Error(`FastAPI auth verification failed: ${response.status}`);
  }

  return response.json();
}

export async function getChildAnalytics(
  childId: number,
  signal?: AbortSignal
): Promise<ChildAnalytics> {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL must be configured to load analytics.");
  }

  const response = await fetch(`${API_BASE_URL}/analytics/${childId}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error(`Analytics request failed: ${response.status}`);
  }

  return (await response.json()) as ChildAnalytics;
}

export interface PracticeGuidanceOptions {
  regenerate?: boolean;
  onlyCached?: boolean;
}

export async function getPracticeGuidance(
  childId: number,
  signal?: AbortSignal,
  options?: PracticeGuidanceOptions
): Promise<PracticeGuidance | null> {
  if (!API_BASE_URL) {
    throw new Error(
      "VITE_API_BASE_URL must be configured to load practice guidance."
    );
  }

  const queryParams = new URLSearchParams();
  if (options?.regenerate) {
    queryParams.set("regenerate", "true");
  }
  if (options?.onlyCached) {
    queryParams.set("only_cached", "true");
  }

  const queryString = queryParams.toString();
  const url = `${API_BASE_URL}/analytics/${childId}/practice-guidance${
    queryString ? `?${queryString}` : ""
  }`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
    signal,
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { detail?: string }
      | null;
    throw new Error(
      body?.detail ?? `Practice guidance request failed: ${response.status}`
    );
  }

  return (await response.json()) as PracticeGuidance | null;
}
