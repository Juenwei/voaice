import { CheckCircle2 } from "lucide-react";
import { useState } from "react";

import "./analysis-page/analysis-page.css";
import type { ChildAnalytics, ChildProfileRow } from "@/src/types/analytics";
import AnalysisBanner from "./analysis-page/AnalysisBanner";
import AnalyticsDisclaimer from "./analysis-page/AnalyticsDisclaimer";
import AnalyticsLockedNotice from "./analysis-page/AnalyticsLockedNotice";
import AnalyticsOverview from "./analysis-page/AnalyticsOverview";
import AiInsightComponent from "./analysis-page/AiInsightTab";
import PhonemeArticulationComponent from "./analysis-page/PhonemeArticulationTab";
import SodaMatrixComponent from "./analysis-page/SodaMatrixTab";

export interface AnalysisPageProps {
    user: ChildProfileRow;
    analytics: ChildAnalytics;
    onNavigate: (destination: string) => void;
    onContinueLesson: (categories: string) => void;
}

const getAgeLabel = (dateOfBirth: string) => {
    const birthDate = new Date(dateOfBirth);
    if (Number.isNaN(birthDate.getTime())) {
        return "Age unavailable";
    }

    const now = new Date();
    let years = now.getFullYear() - birthDate.getFullYear();
    let months = now.getMonth() - birthDate.getMonth();
    if (now.getDate() < birthDate.getDate()) {
        months -= 1;
    }
    if (months < 0) {
        years -= 1;
        months += 12;
    }
    return `${years} yrs ${months} mos`;
};

const formatDate = (value: string) =>
    new Date(value).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });

const AnalysisPage = ({
    user,
    analytics,
    onNavigate,
    onContinueLesson,
}: AnalysisPageProps) => {
    const displayedAnalytics = analytics;
    const isUnlock = displayedAnalytics.unlocked;
    const [showExportToast, setShowExportToast] = useState<boolean>(false);

    const handleExport = () => {
        setShowExportToast(true);
        setTimeout(() => setShowExportToast(false), 3000);
    };

    return (
        <div className="analysis-page flex min-h-screen w-full flex-col items-center justify-start bg-teal-50 px-4 py-4 font-sans text-slate-700 sm:px-6 sm:py-6 lg:px-8">
            {/* Responsive wide container */}
            <div className="flex w-full max-w-7xl flex-col gap-4">
                <AnalysisBanner
                    user={user}
                    ageLabel={getAgeLabel(user.dateOfBirth)}
                    enrolledDate={formatDate(user.createdAt)}
                />

                <AnalyticsOverview
                    enrolledPrograms={displayedAnalytics.enrolled_programs}
                    totalPrograms={displayedAnalytics.total_programs}
                    completedGames={displayedAnalytics.completed_games}
                    totalGames={displayedAnalytics.total_games}
                    completionRate={displayedAnalytics.completion_rate}
                />

                {/* Why is this report locked? Notice Card (Rendered when isUnlock is false) */}
                {!isUnlock && (
                    <AnalyticsLockedNotice
                        userName={user.name}
                        minUnlockCount={displayedAnalytics.unlock_threshold}
                        completedGameCount={displayedAnalytics.completed_games}
                        onContinueLesson={onContinueLesson}
                    />
                )}

                {/* 1. SODA Articulation Matrix Component */}
                <SodaMatrixComponent
                    isUnlock={isUnlock}
                    metrics={displayedAnalytics.soda}
                />

                {/* 2. Phoneme Articulation Breakdown Component */}
                <PhonemeArticulationComponent
                    isUnlock={isUnlock}
                    overallPcc={displayedAnalytics.overall_pcc}
                    phonemes={displayedAnalytics.phonemes}
                    onNavigate={onNavigate}
                />

                {/* 3. AI Insight & Recommendations Component */}
                <AiInsightComponent
                    isUnlock={isUnlock}
                    description={displayedAnalytics.insight}
                    nextSteps={displayedAnalytics.recommendations}
                    onExport={handleExport}
                />

                <AnalyticsDisclaimer />
            </div>

            {/* PDF Export Toast Notification */}
            {showExportToast && (
                <div className="fixed right-6 bottom-6 z-50 flex animate-bounce items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs text-white shadow-lg">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>
                        Generating PDF Clinical Assessment for {user.name}...
                    </span>
                </div>
            )}
        </div>
    );
};

export default AnalysisPage;
