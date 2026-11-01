export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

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
