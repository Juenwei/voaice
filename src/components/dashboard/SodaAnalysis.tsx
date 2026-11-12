
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useChild } from "../../context/ChildContext";

interface SODAData {
  substitution: number;
  omission: number;
  distortion: number;
  addition: number;
}

interface AnalyticsResponse {
  child_id: number;
  soda: SODAData;
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const SODAAnalysis = () => {
  // Get the currently selected child from shared context
  const { selectedChild, loading: childLoading } = useChild();

  const [soda, setSoda] = useState<SODAData>({
    substitution: 0,
    omission: 0,
    distortion: 0,
    addition: 0,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasData, setHasData] = useState(false);

  const childId = selectedChild?.id;

  useEffect(() => {
    // Wait until child profiles finish loading
    if (childLoading) return;

    // No child selected
    if (
      childId === null ||
      childId === undefined ||
      String(childId).trim() === "" ||
      !Number.isInteger(Number(childId)) ||
      Number(childId) <= 0
    ) {
      setSoda({
        substitution: 0,
        omission: 0,
        distortion: 0,
        addition: 0,
      });
      setHasData(false);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchSODAAnalysis = async () => {
      try {
        setLoading(true);
        setError(null);
        setHasData(false);

        console.log("Fetching SODA for child ID:", childId);

        const response = await fetch(
          `${API_BASE_URL}/analytics/${Number(childId)}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to load analytics. Status: ${response.status}`
          );
        }

        const data: AnalyticsResponse = await response.json();

        console.log("SODA backend response:", data);

        if (!data.soda) {
          throw new Error("SODA data is missing from the backend.");
        }

        setSoda({
          substitution: Number(data.soda.substitution ?? 0),
          omission: Number(data.soda.omission ?? 0),
          distortion: Number(data.soda.distortion ?? 0),
          addition: Number(data.soda.addition ?? 0),
        });

        setHasData(true);
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
          return;
        }

        console.error("SODA Analysis Error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load SODA analysis."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSODAAnalysis();

    return () => controller.abort();
  }, [childId, childLoading]);

  const analyses = [
    {
      label: "Substitution (S)",
      letter: "S",
      value: soda.substitution,
      color: "text-pink-600",
      icon: "bg-pink-500",
      card: "border-pink-100 bg-pink-50",
      progress: "bg-pink-500",
    },
    {
      label: "Omission (O)",
      letter: "O",
      value: soda.omission,
      color: "text-orange-600",
      icon: "bg-orange-500",
      card: "border-orange-100 bg-orange-50",
      progress: "bg-orange-500",
    },
    {
      label: "Distortion (D)",
      letter: "D",
      value: soda.distortion,
      color: "text-purple-600",
      icon: "bg-purple-600",
      card: "border-purple-100 bg-purple-50",
      progress: "bg-purple-600",
    },
    {
      label: "Addition (A)",
      letter: "A",
      value: soda.addition,
      color: "text-blue-600",
      icon: "bg-blue-600",
      card: "border-blue-100 bg-blue-50",
      progress: "bg-blue-600",
    },
  ];

  return (
    <section className="w-full rounded-b-[24px] bg-white px-0 pb-4 pt-3">

      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-600 text-white">
          <Search className="h-5 w-5" />
        </div>

        <div className="flex flex-col">
          <h2 className="text-2xl font-semibold leading-tight text-slate-950">
            SODA Analysis
          </h2>

          <p className="text-xs leading-tight text-slate-500">
            Latest Speech Analysis Result
          </p>
        </div>
      </div>

      {/* Child profiles loading */}
      {childLoading && (
        <div className="py-8 text-center text-sm text-slate-500">
          Loading child profile...
        </div>
      )}

      {/* SODA loading */}
      {!childLoading && loading && (
        <div className="py-8 text-center text-sm text-slate-500">
          Loading SODA analysis...
        </div>
      )}

      {/* Error */}
      {!childLoading && !loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* No selected child */}
      {!childLoading && !loading && !error && !selectedChild && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
          <p className="text-sm font-medium text-slate-600">
            No child profile found. Please add a child first.
          </p>
        </div>
      )}

      {/* SODA Cards */}
      {!childLoading && !loading && !error && hasData && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {analyses.map((item) => {
            const progressPercent = Math.min(
              100,
              Math.max(0, item.value)
            );

            return (
              <div
                key={item.letter}
                className={`rounded-[24px] border px-4 py-3 ${item.card}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white ${item.icon}`}
                  >
                    {item.letter}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-bold text-slate-800">
                        {item.label}
                      </h3>

                      <span className={`text-sm font-bold ${item.color}`}>
                        {item.value.toFixed(1)}%
                      </span>
                    </div>

                    <div
                      className="mt-2 h-2 overflow-hidden rounded-full bg-white"
                      role="progressbar"
                      aria-label={`${item.label} percentage`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progressPercent}
                    >
                      <div
                        className={`h-full rounded-full ${item.progress}`}
                        style={{
                          width: `${progressPercent}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </section>
  );
};

export default SODAAnalysis;
