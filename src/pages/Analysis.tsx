import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import AnalysisPage from "@/src/components/analysis-modules/AnalysisPage";
import LessonProgressPage from "@/src/components/analysis-modules/LessonProgressPage";
import { useChild } from "@/src/context/ChildContext";
import { getChildAnalytics } from "@/src/services/api";
import type { ChildAnalytics, ChildProfileRow } from "@/src/types/analytics";
import { categories } from "@/src/data/playtime-categories";

const Analysis = () => {
  const navigate = useNavigate();
  const { selectedChild, loading: childLoading } = useChild();

  // TEMP TEST CONTROL: remove this override and its form after child-ID testing.
  const [childIdInput, setChildIdInput] = useState("");
  const [analyticsChildIdOverride, setAnalyticsChildIdOverride] =
    useState<number | null>(null);
  const [selectorError, setSelectorError] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<"analysis" | "lesson-score">(
    "analysis"
  );
  const [analytics, setAnalytics] = useState<ChildAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorChildId, setErrorChildId] = useState<number | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const analyticsChildId =
    analyticsChildIdOverride ?? Number(selectedChild?.id);

  useEffect(() => {
    if (!Number.isSafeInteger(analyticsChildId) || analyticsChildId <= 0) {
      return;
    }
    const controller = new AbortController();
    getChildAnalytics(analyticsChildId, controller.signal)
      .then((data) => {
        setAnalytics(data);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (
          requestError instanceof DOMException &&
          requestError.name === "AbortError"
        ) {
          return;
        }
        setErrorChildId(analyticsChildId);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load analytics."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [analyticsChildId, retryCount]);

  const childProfile: ChildProfileRow | null = useMemo(() => {
    if (!selectedChild) return null;
    return {
      id: Number(selectedChild.id),
      userId: selectedChild.parentId,
      name: selectedChild.name,
      gender: selectedChild.gender,
      avatar: selectedChild.avatarUrl || selectedChild.img,
      dateOfBirth: selectedChild.dateOfBirth,
      createdAt: selectedChild.createdAt,
      updatedAt: selectedChild.updatedAt,
      acumulatedStars: selectedChild.starsEarned,
    };
  }, [selectedChild]);

  const handleNavigate = (destination: string) => {
    if (destination === "parent-dashboard") {
      navigate("/dashboard");
    } else if (destination === "analysis") {
      setCurrentView("analysis");
    } else if (destination === "lesson-score") {
      setCurrentView("lesson-score");
    }
  };

  const handleContinueLesson = (category?: string) => {
    if (category) {
      const matched = categories.find(
        (item) =>
          item.title.toLowerCase() === category.toLowerCase() ||
          item.id === category
      );
      navigate(`/playtime/${matched?.id ?? categories[0]?.id ?? ""}`);
      return;
    }

    navigate(categories[0]?.id ? `/playtime/${categories[0].id}` : "/playtime");
  };

  const childIdSelector = (
    <form
      className="mx-auto mb-4 flex w-full max-w-7xl flex-wrap items-end gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const value = childIdInput.trim();
        if (!value) {
          setSelectorError("Enter a child ID, or use the selected child ID.");
          return;
        }

        const childId = Number(value);
        if (!Number.isSafeInteger(childId) || childId <= 0) {
          setSelectorError("Child ID must be a positive whole number.");
          return;
        }

        setSelectorError(null);
        setError(null);
        setLoading(true);
        if (childId === analyticsChildId) {
          setRetryCount((count) => count + 1);
        } else {
          setAnalyticsChildIdOverride(childId);
        }
      }}
    >
      <label className="flex flex-col gap-1 font-medium text-slate-700">
        Test-only database child ID
        <input
          aria-label="Test-only database child ID"
          className="min-w-40 rounded-md border border-slate-300 bg-white px-3 py-2"
          min="1"
          onChange={(event) => setChildIdInput(event.target.value)}
          placeholder={`Selected: ${selectedChild?.id ?? ""}`}
          step="1"
          type="number"
          value={childIdInput}
        />
      </label>
      <button
        className="rounded-md bg-[#006875] px-4 py-2 font-medium text-white hover:bg-[#00505a]"
        type="submit"
      >
        Query ID
      </button>
      <button
        className="rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-100"
        onClick={() => {
          setChildIdInput("");
          setSelectorError(null);
          setError(null);
          setLoading(true);
          if (analyticsChildIdOverride === null) {
            setRetryCount((count) => count + 1);
          } else {
            setAnalyticsChildIdOverride(null);
          }
        }}
        type="button"
      >
        Use selected child
      </button>
      <p className="basis-full text-xs text-slate-600">
        Querying child ID {analyticsChildId}; displayed profile: {selectedChild?.name}.
        This override only affects analytics data.
      </p>
      {selectorError && (
        <p className="basis-full text-xs text-rose-700" role="alert">
          {selectorError}
        </p>
      )}
    </form>
  );

  const currentError =
    errorChildId === analyticsChildId ? error : null;

  if (childLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6 text-sm text-slate-600">
        Loading child profile…
      </div>
    );
  }

  if (!selectedChild || !childProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6">
        <p className="text-slate-600">
          No child profile found. Please add a child profile first.
        </p>
      </div>
    );
  }

  if (currentError) {
    return (
      <div className="min-h-screen bg-teal-50 p-4">
        {childIdSelector}
        <div className="flex min-h-40 items-center justify-center">
          <div
            role="alert"
            className="flex max-w-lg flex-col gap-3 rounded-2xl border border-rose-200 bg-white p-6 text-sm text-slate-700 shadow-xs"
          >
            <h1 className="font-semibold text-rose-700">
              Analytics could not be loaded
            </h1>
            <p>{currentError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError(null);
                setRetryCount((count) => count + 1);
              }}
              className="self-start rounded-lg bg-[#006875] px-4 py-2 font-medium text-white hover:bg-[#00505a]"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !analytics || analytics.child_id !== analyticsChildId) {
    return (
      <div className="min-h-screen bg-teal-50 p-4">
        {childIdSelector}
        <div className="flex min-h-40 items-center justify-center text-sm text-slate-600">
          Loading analytics…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-teal-50">
      {childIdSelector}
      {currentView === "analysis" && (
        <AnalysisPage
          analytics={analytics}
          analyticsChildId={analyticsChildId}
          onContinueLesson={handleContinueLesson}
          onNavigate={handleNavigate}
          user={childProfile}
        />
      )}

      {currentView === "lesson-score" && (
        <LessonProgressPage
          groups={analytics.groups}
          phonemes={analytics.phonemes}
          onNavigate={handleNavigate}
          overallPcc={analytics.overall_pcc}
        />
      )}
    </div>
  );
};

export default Analysis;
