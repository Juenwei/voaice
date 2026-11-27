
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import WelcomeSection from "../components/dashboard/WelcomeSection";
import ChildProfileSection from "../components/dashboard/ChildProfileSection";
import ProgressInsight from "../components/dashboard/ProgressInsight";
import WeeklySummary from "../components/dashboard/WeeklySummary";
import SODAAnalysis from "../components/dashboard/SodaAnalysis";
import ContinuePractice from "../components/dashboard/ContinuePractice";

import childProfileBg from "../assets/dashboard/child-profile.png";

import type { Child } from "../types/child";
import type { ContinuePracticeItem } from "../types/continue-practice";

import { useChild } from "../context/ChildContext";
import { getContinuePractice } from "../services/continuePracticeService";

// =====================================================
// DASHBOARD PROPS
// =====================================================

interface DashboardProps {
  child: Child;
  onViewProfile: () => void;
  onContinuePractice: () => void;
  onContinueActivity: (activity: ContinuePracticeItem) => void;
  activities: ContinuePracticeItem[];
  activitiesLoading: boolean;
  activitiesError: string | null;
}

// =====================================================
// DASHBOARD COMPONENT
// =====================================================

export const Dashboard = ({
  child,
  onViewProfile,
  onContinuePractice,
  onContinueActivity,
  activities,
  activitiesLoading,
  activitiesError,
}: DashboardProps) => {
  return (
    <div className="flex w-full min-w-0 flex-col gap-5 text-slate-700">

      {/* Welcome Section */}
      <WelcomeSection />

      {/* Child Profile and Progress Insight */}
      <section
        className="relative isolate overflow-hidden rounded-[28px] border border-sky-100 bg-cover bg-[center_57%] bg-no-repeat px-4 py-2 shadow-sm sm:px-5 sm:py-3 lg:px-6 lg:py-3"
        style={{
          backgroundImage: `url(${childProfileBg})`,
        }}
      >
        <div className="grid w-full grid-cols-1 items-center gap-4 lg:grid-cols-[0.9fr_1.1fr] lg:gap-6">

          {/* Child Profile */}
          <div className="relative z-10 min-w-0">
            <ChildProfileSection
              child={child}
              onViewProfile={onViewProfile}
            />
          </div>

          {/* Progress Insight */}
          <div className="relative z-10 min-w-0 border-t border-blue-200 pt-3 lg:border-l-2 lg:border-t-0 lg:py-2 lg:pl-6 lg:pt-2">
            <ProgressInsight
              child={child}
              onContinuePractice={onContinuePractice}
            />
          </div>

        </div>
      </section>

      {/* Weekly Overview and SODA Analysis */}
      <section className="flex w-full min-w-0 flex-col gap-3 rounded-3xl border border-sky-100 bg-white px-4 py-4 shadow-sm sm:px-5">

        <WeeklySummary />

        <SODAAnalysis />

      </section>

      {/* Continue Practice */}
      <ContinuePractice
        activities={activities}
        loading={activitiesLoading}
        error={activitiesError}
        onContinuePractice={onContinueActivity}
      />

    </div>
  );
};

// =====================================================
// DASHBOARD ROUTE
// =====================================================

const DashboardRoute = () => {
  const navigate = useNavigate();

  const {
    selectedChild,
    loading,
    error,
  } = useChild();

  // Continue Practice states
  const [activities, setActivities] = useState<ContinuePracticeItem[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  // =====================================================
  // FETCH CONTINUE PRACTICE DATA
  // =====================================================

  useEffect(() => {
    if (!selectedChild?.id) {
      setActivities([]);
      setActivitiesError(null);
      setActivitiesLoading(false);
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

        // Fetch incomplete game progress
        const data = await getContinuePractice(childId);

        if (isMounted) {
          setActivities(data);
        }

      } catch (err: unknown) {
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

    void fetchActivities();

    return () => {
      isMounted = false;
    };

  }, [selectedChild?.id]);

  // =====================================================
  // NAVIGATION
  // =====================================================

  const handleViewProfile = () => {
    navigate("/profiles");
  };

  const handleContinuePractice = () => {
    navigate("/activity");
  };

  // =====================================================
  // RESUME SAVED GAME
  // =====================================================

  const handleContinueActivity = (
    activity: ContinuePracticeItem
  ) => {
    if (!selectedChild) return;

    const childId = Number(selectedChild.id);
    const gameSessionId = Number(activity.gameId);

    // Validate child ID
    if (!Number.isSafeInteger(childId) || childId <= 0) {
      console.error("Invalid selected child ID.");
      return;
    }

    // Validate saved game session ID
    if (
      !Number.isSafeInteger(gameSessionId) ||
      gameSessionId <= 0
    ) {
      console.error("Invalid game session ID.");
      return;
    }

    console.log("Resuming saved game:", {
      childId,
      gameSessionId,
      refGameId: activity.refGameId,
      categoryId: activity.categoryId,
    });

    // Navigate directly to GamePage in resume mode
    navigate(`/ingame?mode=resume&game_id=${gameSessionId}`, {
      state: {
        mode: "resume",
        game_id: gameSessionId,
        child_id: childId,
      },
    });
  };

  // =====================================================
  // LOADING STATE
  // =====================================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6">
        <p className="text-lg font-semibold text-blue-700">
          Loading child profile...
        </p>
      </div>
    );
  }

  // =====================================================
  // ERROR STATE
  // =====================================================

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

  // =====================================================
  // NO CHILD SELECTED
  // =====================================================

  if (!selectedChild) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6">
        <p className="text-slate-600">
          No child profile found. Please add a child profile first.
        </p>
      </div>
    );
  }

  // =====================================================
  // RENDER DASHBOARD
  // =====================================================

  return (
    <div className="min-h-screen w-full bg-teal-50 px-4 pb-6 pt-3 sm:px-6 lg:px-8 lg:pb-8 lg:pt-4 2xl:px-10">
      <Dashboard
        child={selectedChild}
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
