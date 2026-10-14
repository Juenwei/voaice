import { useState } from "react";
import { useNavigate } from "react-router";

import AnalysisPage from "@/src/components/analysis-modules/AnalysisPage";
import LessonProgressPage from "@/src/components/analysis-modules/LessonProgressPage";
import { MOCK_USER_DATA } from "@/src/data/analysis_mock/mock_child_profile_data";
import type { UserClinicalProfile } from "@/src/data/analysis_mock/mock_child_profile_data";
import { categories } from "@/src/data/playtime-categories";

const Analysis = () => {
  const [currentView, setCurrentView] = useState<"analysis" | "lesson-score">(
    "analysis"
  );
  const [userData, setUserData] = useState<UserClinicalProfile>(MOCK_USER_DATA);
  const navigate = useNavigate();

  const handleNavigate = (destination: string) => {
    if (destination === "parent-dashboard") {
      navigate("/dashboard");
    } else if (destination === "analysis") {
      setCurrentView("analysis");
    } else if (destination === "analysis-locked") {
      setCurrentView("analysis");
      setUserData((prev) => ({ ...prev, isUnlock: false }));
    } else if (destination === "lesson-score") {
      setCurrentView("lesson-score");
    }
  };

  const toggleLockedState = () => {
    setUserData((prev) => ({ ...prev, isUnlock: !prev.isUnlock }));
  };

  const handleContinueLesson = (category?: string) => {
    if (category) {
      const matched = categories.find(
        (c) =>
          c.title.toLowerCase() === category.toLowerCase() || c.id === category
      );
      navigate(`/playtime/${matched?.id ?? categories[0]?.id ?? ""}`);
      return;
    }

    navigate(categories[0]?.id ? `/playtime/${categories[0].id}` : "/playtime");
  };

  return (
    <div>
      {currentView === "analysis" && (
        <AnalysisPage
          isUnlock={userData.isUnlock}
          nextSteps={[]}
          onContinueLesson={handleContinueLesson}
          onNavigate={handleNavigate}
          onToggleLock={toggleLockedState}
          user={userData}
        />
      )}

      {currentView === "lesson-score" && (
        <LessonProgressPage onNavigate={handleNavigate} />
      )}
    </div>
  );
};

export default Analysis;
