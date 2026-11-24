import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

const baseURL = import.meta.env.BETTER_AUTH_URL;

export const authClient = createAuthClient({
  baseURL,
  plugins: [jwtClient()],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  getSession,
} = authClient;

/**
 * Helper to fetch the Better Auth JWT token for Bearer Authorization headers to FastAPI.
 */
export async function getAuthToken(): Promise<string | null> {
  try {
    const { data, error } = await authClient.token({ query: {} });
    if (error || !data?.token) {
      return null;
    }
    return data.token;
  } catch (err) {
    console.error("Failed to retrieve Better Auth token:", err);
    return null;
  }
}
