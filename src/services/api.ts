const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL =
    typeof rawBaseUrl === "string" && rawBaseUrl.trim() !== ""
        ? rawBaseUrl.trim().replace(/\/+$/, "")
        : "http://127.0.0.1:8000";

export async function checkBackend() {
    const response = await fetch(
        `${API_BASE_URL}/db-health`
    );

    if (!response.ok) {
        throw new Error(
            `API request failed: ${response.status}`
        );
    }

    return response.json();
}
