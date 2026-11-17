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

  const [currentView, setCurrentView] = useState<"analysis" | "lesson-score">(
    "analysis"
  );
  const [analytics, setAnalytics] = useState<ChildAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorChildId, setErrorChildId] = useState<number | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const analyticsChildId = Number(selectedChild?.id);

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
        <div className="flex min-h-40 items-center justify-center text-sm text-slate-600">
          Loading analytics…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-teal-50">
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
