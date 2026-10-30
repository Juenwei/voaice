import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import AnalysisPage from "@/src/components/analysis-modules/AnalysisPage";
import LessonProgressPage from "@/src/components/analysis-modules/LessonProgressPage";
import {
  MOCK_CHILD_DATA,
  TEMPORARY_ANALYTICS_CHILD_ID,
} from "@/src/data/analysis_mock/mock_child_profile_data";
import { getChildAnalytics } from "@/src/services/api";
import type { ChildAnalytics } from "@/src/types/analytics";
import { categories } from "@/src/data/playtime-categories";

const Analysis = () => {
  const [currentView, setCurrentView] = useState<"analysis" | "lesson-score">(
    "analysis"
  );
  const [analytics, setAnalytics] = useState<ChildAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();

    getChildAnalytics(TEMPORARY_ANALYTICS_CHILD_ID, controller.signal)
      .then(setAnalytics)
      .catch((requestError: unknown) => {
        if (
          requestError instanceof DOMException &&
          requestError.name === "AbortError"
        ) {
          return;
        }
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
  }, [retryCount]);

  const handleNavigate = (destination: string) => {
    if (destination === "parent-dashboard") {
      navigate("/dashboard");
    } else if (destination === "analysis") {
      setCurrentView("analysis");
    } else if (destination === "lesson-score") {
      setCurrentView("lesson-score");
    }
  };

  // REMOVE WITH AnalyticsTestDataPanel.tsx: refetch analytics after a test insert.
  const refreshAnalyticsAfterTestInsert = () => {
    setLoading(true);
    setError(null);
    setRetryCount((count) => count + 1);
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6 text-sm text-slate-600">
        Loading analytics…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6">
        <div
          role="alert"
          className="flex max-w-lg flex-col gap-3 rounded-2xl border border-rose-200 bg-white p-6 text-sm text-slate-700 shadow-xs"
        >
          <h1 className="font-semibold text-rose-700">
            Analytics could not be loaded
          </h1>
          <p>{error}</p>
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
    );
  }

  if (!analytics) {
    return null;
  }

  return (
    <div>
      {currentView === "analysis" && (
        <AnalysisPage
          analytics={analytics}
          onContinueLesson={handleContinueLesson}
          onNavigate={handleNavigate}
          // REMOVE WITH AnalyticsTestDataPanel.tsx.
          onAnalyticsUpdated={refreshAnalyticsAfterTestInsert}
          user={MOCK_CHILD_DATA}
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
