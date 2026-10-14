import { useEffect, useState } from "react";
import { checkBackend } from "../services/api";

export default function BackendConnection() {
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function connectBackend() {
            try {
                const data = await checkBackend();
                console.log("data ", data);
                setMessage(`Backend Connected: ${data.database_connected}`);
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

    if (loading) {
        return <p>Connecting to backend...</p>;
    }

    if (error) {
        return <p>Connection failed: {error}</p>;
    }

    return <div>{message}</div>;
}