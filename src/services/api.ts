import { getAuthToken } from "@/src/lib/auth-client";
import type { ChildAnalytics } from "@/src/types/analytics";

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

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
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

export async function getEmptyAnalyticsPreview(): Promise<ChildAnalytics> {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL must be configured to preview empty analytics.");
  }

  const response = await fetch(`${API_BASE_URL}/analytics/empty-preview`);
  if (!response.ok) {
    throw new Error(`Empty Analytics preview failed: ${response.status}`);
  }

  return (await response.json()) as ChildAnalytics;
}
