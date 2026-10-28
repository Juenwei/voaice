
import { useState } from "react";
import { useNavigate } from "react-router";

import WelcomeSection from "../components/dashboard/WelcomeSection";
import ChildProfileSection from "../components/dashboard/ChildProfileSection";
import ProgressInsight from "../components/dashboard/ProgressInsight";
import WeeklySummary from "../components/dashboard/WeeklySummary";
import SODAAnalysis from "../components/dashboard/SodaAnalysis";
import ContinuePractice from "../components/dashboard/ContinuePractice";

import childProfileBg from "../assets/dashboard/child-profile.png";

import {
  DATE_RANGES,
  INITIAL_CHILDREN,
} from "../data/mock-data";

import type { Child } from "../data/mock-data";
import type { ContinuePracticeItem } from "../data/mock-data-activity";

const DEFAULT_WEEKLY_STATS = {
  accuracy: 78,
  minutes: 48,
  sessions: 5,
  trendText: "Keep practising to improve your skills!",
};

interface DashboardProps {
  child: Child;
  parentName: string;
  onViewProfile: () => void;
  onContinuePractice: () => void;
  onContinueActivity: (activity: ContinuePracticeItem) => void;
}

export const Dashboard = ({
  child,
  parentName,
  onViewProfile,
  onContinuePractice,
  onContinueActivity,
}: DashboardProps) => {
  const [selectedDateRange, setSelectedDateRange] = useState(
    DATE_RANGES[0]
  );

  const currentWeekStats =
    child.weeklyStats[selectedDateRange] ?? DEFAULT_WEEKLY_STATS;

  return (
    <div className="flex flex-col gap-4 text-slate-700">
      {/* Welcome */}
      <WelcomeSection parentName={parentName} />

      {/* Child Profile + Progress Insight */}
      <section
        className="relative isolate overflow-hidden rounded-[28px] border border-sky-100 bg-cover bg-[center_57%] bg-no-repeat px-4 py-2 shadow-sm sm:px-5 sm:py-3 lg:px-6 lg:py-3"
        style={{
          backgroundImage: `url(${childProfileBg})`,
        }}
      >
        <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[0.85fr_1.15fr] lg:gap-5">
          <div className="relative z-10 min-w-0">
            <ChildProfileSection
              child={child}
              onViewProfile={onViewProfile}
            />
          </div>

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
        <WeeklySummary
          onDateRangeChange={setSelectedDateRange}
          selectedDateRange={selectedDateRange}
          stats={currentWeekStats}
        />

        <SODAAnalysis
          substitution={18}
          omission={4}
          distortion={12}
          addition={2}
        />
      </section>

      {/* Continue Practice */}
      <ContinuePractice
        onContinuePractice={onContinueActivity}
      />
    </div>
  );
};

const DashboardRoute = () => {
  const navigate = useNavigate();
  const [child] = INITIAL_CHILDREN;

  const handleViewProfile = () => {
    navigate("/profiles");
  };

  // Existing Let's Play button
  const handleContinuePractice = () => {
    navigate("/activity");
  };

  // Continue a selected mock activity
  const handleContinueActivity = (
    activity: ContinuePracticeItem
  ) => {
    const categoryMap: Record<number, string> = {
      1: "animals",
      2: "transportations",
      3: "fruits",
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
      },
    });
  };

  if (!child) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-teal-50 p-6">
        <p className="text-slate-600">
          No child profile found. Please add a child profile first.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-teal-50 px-4 pb-4 pt-2 sm:px-6 sm:pb-6 sm:pt-3 lg:px-8 lg:pb-8 lg:pt-3">
      <Dashboard
        child={child}
        parentName="Mia"
        onViewProfile={handleViewProfile}
        onContinuePractice={handleContinuePractice}
        onContinueActivity={handleContinueActivity}
      />
    </div>
  );
};

export default DashboardRoute;
