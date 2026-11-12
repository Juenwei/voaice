import { useEffect, useState } from "react";
import { checkBackend, fetchCurrentUserFromFastAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";

export default function BackendConnection() {
  const { isAuthenticated, user } = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [authResponse, setAuthResponse] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    async function connectBackend() {
      try {
        const data = await checkBackend();
        setMessage(`FastAPI Connected (Database healthy: ${data.database_connected})`);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to connect to backend"
        );
      } finally {
        setLoading(false);
      }
    }

    connectBackend();
  }, []);

  const handleTestFastAPIAuth = async () => {
    setAuthLoading(true);
    setAuthResponse(null);
    try {
      const data = await fetchCurrentUserFromFastAPI();
      setAuthResponse(JSON.stringify(data, null, 2));
    } catch (err) {
      setAuthResponse(
        `Error: ${err instanceof Error ? err.message : "Authentication test failed"}`
      );
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6 p-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
        Backend & Auth Connection
      </h1>

      <div className="rounded-xl border p-4 shadow-sm bg-white dark:bg-gray-800">
        <h2 className="font-semibold text-gray-700 dark:text-gray-200">
          FastAPI Status
        </h2>
        {loading && <p className="text-sm text-gray-500">Connecting to backend...</p>}
        {error && <p className="text-sm text-red-500">Connection failed: {error}</p>}
        {message && <p className="text-sm text-emerald-600 font-medium">{message}</p>}
      </div>

      <div className="rounded-xl border p-4 shadow-sm bg-white dark:bg-gray-800 space-y-3">
        <h2 className="font-semibold text-gray-700 dark:text-gray-200">
          Better Auth (Client State)
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Status:{" "}
          <span className="font-semibold">
            {isAuthenticated ? "Authenticated" : "Not Authenticated"}
          </span>
        </p>
        {user && (
          <div className="rounded-lg bg-gray-50 dark:bg-gray-700/50 p-3 text-xs space-y-1">
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
          </div>
        )}

        <div className="pt-2">
          <Button
            onClick={handleTestFastAPIAuth}
            disabled={authLoading}
            variant="outline"
            size="sm"
          >
            {authLoading ? "Testing..." : "Test Protected /api/v1/auth/me on FastAPI"}
          </Button>
        </div>

        {authResponse && (
          <pre className="mt-2 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-emerald-400 font-mono">
            {authResponse}
          </pre>
        )}
      </div>
    </div>
  );
}