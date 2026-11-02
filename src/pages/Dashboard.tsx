
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import WelcomeSection from "../components/dashboard/WelcomeSection";
import ChildProfileSection from "../components/dashboard/ChildProfileSection";
import ProgressInsight from "../components/dashboard/ProgressInsight";
import WeeklySummary from "../components/dashboard/WeeklySummary";
import SODAAnalysis from "../components/dashboard/SodaAnalysis";
import ContinuePractice from "../components/dashboard/ContinuePractice";

import childProfileBg from "../assets/dashboard/child-profile.png";

import type { Child } from "../data/mock-data";
import type { ContinuePracticeItem } from "../data/mock-data-activity";

import { useChild } from "../context/ChildContext";
import { getContinuePractice } from "../services/gameService";

// ==========================================
// DASHBOARD PROPS
// ==========================================

interface DashboardProps {
  child: Child;
  parentName: string;
  onViewProfile: () => void;
  onContinuePractice: () => void;
  onContinueActivity: (activity: ContinuePracticeItem) => void;
  activities: ContinuePracticeItem[];
  activitiesLoading: boolean;
  activitiesError: string | null;
}

// ==========================================
// DASHBOARD CONTENT
// ==========================================

export const Dashboard = ({
  child,
  parentName,
  onViewProfile,
  onContinuePractice,
  onContinueActivity,
  activities,
  activitiesLoading,
  activitiesError,
}: DashboardProps) => {
  return (
    <div className="flex flex-col gap-4 text-slate-700">

      {/* Welcome Section */}
      <WelcomeSection parentName={parentName} />

      {/* Child Profile + Progress Insight */}
      <section
        className="relative isolate overflow-hidden rounded-[28px] border border-sky-100 bg-cover bg-[center_57%] bg-no-repeat px-4 py-2 shadow-sm sm:px-5 sm:py-3 lg:px-6 lg:py-3"
        style={{
          backgroundImage: `url(${childProfileBg})`,
        }}
      >
        <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[0.85fr_1.15fr] lg:gap-5">

          {/* Child Profile */}
          <div className="relative z-10 min-w-0">
            <ChildProfileSection
              child={child}
              onViewProfile={onViewProfile}
            />
          </div>

          {/* Progress Insight */}
          <div className="relative z-10 min-w-0 border-t border-blue-200 pt-3 lg:border-l-2 lg:border-t-0 lg:py-2 lg:pl-5 lg:pt-2">
            <ProgressInsight
              child={child}
              onContinuePractice={onContinuePractice}
            />
          </div>

        </div>
      </section>

      {/* Weekly Overview + SODA Analysis */}
      <section className="flex flex-col gap-3 rounded-3xl border border-sky-100 bg-white px-4 py-4 shadow-sm sm:px-5">

        {/* Real Practice Statistics from Backend */}
        <WeeklySummary />

        {/* Real SODA Analysis from Backend */}
        <SODAAnalysis />

      </section>

      {/* Continue Practice - Real Backend Data */}
      <ContinuePractice
        activities={activities}
        loading={activitiesLoading}
        error={activitiesError}
        onContinuePractice={onContinueActivity}
      />

    </div>
  );
};

// ==========================================
// DASHBOARD ROUTE
// ==========================================

const DashboardRoute = () => {
  const navigate = useNavigate();

  // Get selected child from shared ChildContext
  const {
    selectedChild,
    loading,
    error,
  } = useChild();

  // Continue Practice states
  const [activities, setActivities] = useState<ContinuePracticeItem[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  // ==========================================
  // FETCH CONTINUE PRACTICE
  // ==========================================

  useEffect(() => {
    if (!selectedChild?.id) {
      setActivities([]);
      setActivitiesLoading(false);
      setActivitiesError(null);
      return;
    }

    let isMounted = true;

    const fetchActivities = async () => {
      try {
        setActivitiesLoading(true);
        setActivitiesError(null);

        const childId = Number(selectedChild.id);

        if (!Number.isInteger(childId) || childId <= 0) {
          throw new Error("Invalid child ID.");
        }

        const data = await getContinuePractice(childId);

        if (isMounted) {
          setActivities(data);
        }

      } catch (err) {
        console.error("Continue Practice loading error:", err);

        if (isMounted) {
          setActivities([]);

          setActivitiesError(
            err instanceof Error
              ? err.message
              : "Unable to load Continue Practice."
          );
        }

      } finally {
        if (isMounted) {
          setActivitiesLoading(false);
        }
      }
    };

    fetchActivities();

    return () => {
      isMounted = false;
    };

  }, [selectedChild?.id]);

  // ==========================================
  // NAVIGATION FUNCTIONS
  // ==========================================

  const handleViewProfile = () => {
    navigate("/profiles");
  };

  const handleContinuePractice = () => {
    navigate("/activity");
  };

  // Continue a selected backend game session
  const handleContinueActivity = (
    activity: ContinuePracticeItem
  ) => {
    const categoryMap: Record<number, string> = {
      1: "animals",
      2: "fruits",
      3: "transportations",
      4: "activities",
    };

    const categoryId = categoryMap[activity.categoryId];

    if (!categoryId) {
      console.error(
        "Unknown category ID:",
        activity.categoryId
      );
      return;
    }

    const gameId =
      activity.type === "Read-Out-Loud"
        ? "reading"
        : "flashcard";

    navigate("/activity", {
      state: {
        categoryId,
        gameId,
        gameSessionId: activity.gameId,
        childId: Number(selectedChild?.id),
      },
    });
  };

  // ==========================================
  // CHILD PROFILE LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6">
        <p className="text-lg font-semibold text-blue-700">
          Loading child profile...
        </p>
      </div>
    );
  }

  // ==========================================
  // CHILD PROFILE ERROR
  // ==========================================

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-teal-50 p-6">

        <p className="font-semibold text-red-600">
          Unable to load child profile.
        </p>

        <p className="text-sm text-slate-600">
          {error}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-xl bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
        >
          Try Again
        </button>

      </div>
    );
  }

  // ==========================================
  // NO SELECTED CHILD
  // ==========================================

  if (!selectedChild) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6">
        <p className="text-slate-600">
          No child profile found. Please add a child profile first.
        </p>
      </div>
    );
  }

  // ==========================================
  // RENDER DASHBOARD
  // ==========================================

  return (
    <div className="min-h-screen bg-teal-50 px-4 pb-4 pt-2 sm:px-6 sm:pb-6 sm:pt-3 lg:px-8 lg:pb-8 lg:pt-3">

      <Dashboard
        child={selectedChild}
        parentName="Mia"
        onViewProfile={handleViewProfile}
        onContinuePractice={handleContinuePractice}
        onContinueActivity={handleContinueActivity}
        activities={activities}
        activitiesLoading={activitiesLoading}
        activitiesError={activitiesError}
      />

    </div>
  );
};

export default DashboardRoute;
