import { CheckCircle2 } from "lucide-react";
import { useState } from "react";

import type { ChildAnalytics, ChildProfileRow } from "@/src/types/analytics";
import { checkBackend, getEmptyAnalyticsPreview } from "@/src/services/api";
import AnalyticsDisclaimer from "./analysis-page/AnalyticsDisclaimer";
import AnalyticsLockedNotice from "./analysis-page/AnalyticsLockedNotice";
import AnalyticsOverview from "./analysis-page/AnalyticsOverview";
import AnalyticsProfileCard from "./analysis-page/AnalyticsProfileCard";
import AnalyticsStatusBar from "./analysis-page/AnalyticsStatusBar";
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
    const [emptyPreview, setEmptyPreview] = useState<ChildAnalytics | null>(null);
    const [emptyPreviewLoading, setEmptyPreviewLoading] = useState(false);
    const [emptyPreviewMessage, setEmptyPreviewMessage] = useState("");
    const displayedAnalytics = emptyPreview ?? analytics;
    const isUnlock = displayedAnalytics.unlocked;
    const [showExportToast, setShowExportToast] = useState<boolean>(false);
    const [databaseStatus, setDatabaseStatus] = useState<
        "idle" | "checking" | "connected" | "failed"
    >("idle");
    const [databaseMessage, setDatabaseMessage] = useState("");

    const handleCheckDatabase = async () => {
        setDatabaseStatus("checking");
        setDatabaseMessage("");
        try {
            const result = await checkBackend();
            if (!result.database_connected) {
                throw new Error("The health endpoint did not confirm a database connection.");
            }
            setDatabaseStatus("connected");
            setDatabaseMessage("Database connected");
        } catch (error) {
            setDatabaseStatus("failed");
            setDatabaseMessage(
                error instanceof Error ? error.message : "Database check failed"
            );
        }
    };

    const handleToggleEmptyPreview = async () => {
        setEmptyPreviewMessage("");
        if (emptyPreview) {
            setEmptyPreview(null);
            return;
        }

        setEmptyPreviewLoading(true);
        try {
            const preview = await getEmptyAnalyticsPreview();
            setEmptyPreview(preview);
        } catch (error) {
            setEmptyPreviewMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to load the empty Analytics preview."
            );
        } finally {
            setEmptyPreviewLoading(false);
        }
    };

    const handleExport = () => {
        setShowExportToast(true);
        setTimeout(() => setShowExportToast(false), 3000);
    };

    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-start bg-teal-50 px-4 py-4 text-slate-700 sm:px-6 sm:py-6 lg:px-8">
            {/* Responsive wide container */}
            <div className="flex w-full max-w-7xl flex-col gap-4">
                {/* Navigation Breadcrumb & Dynamic Status Toolbar */}
                <AnalyticsStatusBar
                    status={databaseStatus}
                    message={databaseMessage}
                    onCheckDatabase={handleCheckDatabase}
                    emptyPreviewActive={emptyPreview !== null}
                    emptyPreviewLoading={emptyPreviewLoading}
                    emptyPreviewMessage={emptyPreviewMessage}
                    onToggleEmptyPreview={handleToggleEmptyPreview}
                />

                <AnalyticsProfileCard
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
