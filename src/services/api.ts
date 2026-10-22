import { getAuthToken } from "@/src/lib/auth-client";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function checkBackend() {
  const response = await fetch(`${API_BASE_URL}/db-health`);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}

/**
 * Calls protected FastAPI endpoint using the Better Auth Bearer token.
 */
export async function fetchCurrentUserFromFastAPI() {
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