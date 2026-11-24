import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

const configuredAuthUrl =
  import.meta.env.VITE_BETTER_AUTH_URL || import.meta.env.BETTER_AUTH_URL;

const isBrowserOnProduction =
  typeof window !== "undefined" &&
  window.location.hostname !== "localhost" &&
  window.location.hostname !== "127.0.0.1";

const isConfiguredLocalhost =
  typeof configuredAuthUrl === "string" &&
  (configuredAuthUrl.includes("localhost") ||
    configuredAuthUrl.includes("127.0.0.1"));

const baseURL =
  isBrowserOnProduction && isConfiguredLocalhost
    ? window.location.origin
    : configuredAuthUrl ||
      (typeof window !== "undefined"
        ? window.location.origin
        : "https://gaia-capstonekl07-prd.web.app");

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
