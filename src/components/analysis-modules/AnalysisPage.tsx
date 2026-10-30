import {
    ChevronLeft,
    Star,
    Activity,
    CheckCircle2,
    ShieldCheck,
    ShieldAlert,
    Info,
    Play,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import type { ChildAnalytics, ChildProfileRow } from "@/src/types/analytics";
import { checkBackend } from "@/src/services/api";
// REMOVE WITH AnalyticsTestDataPanel.tsx: temporary local test-data entry UI.
import AnalyticsTestDataPanel from "./AnalyticsTestDataPanel";
import AiInsightComponent from "./sub-components/analysis-page/AiInsightTab";
import PhonemeArticulationComponent from "./sub-components/analysis-page/PhonemeArticulationTab";
import SodaMatrixComponent from "./sub-components/analysis-page/SodaMatrixTab";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export interface AnalysisPageProps {
    user: ChildProfileRow;
    analytics: ChildAnalytics;
    onNavigate: (destination: string) => void;
    onContinueLesson: (categories: string) => void;
    // REMOVE WITH AnalyticsTestDataPanel.tsx.
    onAnalyticsUpdated: () => void;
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

const renderChildProfile = (
    userImgLink: string,
    userName: string,
    accumulatedStars: number,
    gender: string,
    userAge: string,
    userEnrolledDate: string,
) => (
    <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <div className="w-full flex flex-row justify-between items-center" >
            <div className="flex items-center gap-3.5">
                {/* Avatar with round masking */}
                <div className="relative shrink-0">
                    <img
                        src={userImgLink}
                        alt={userName}
                        className="h-14 w-14 rounded-full border-2 border-white bg-amber-100 object-cover shadow-xs"
                        style={{
                            borderRadius: "50%",
                            clipPath: "circle(50% at 50% 50%)",
                        }}
                    />
                    {/* Online / Active status green dot */}
                    <span className="absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
                </div>

                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="font-heading text-3xl font-bold tracking-tight text-slate-700">
                            {userName}
                        </div>
                        <Badge variant="streak" className="gap-0.5">
                            <Star className="size-3.5 fill-current" />
                            {accumulatedStars} Stars
                        </Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500 sm:text-sm">
                            {gender} · {userAge} · Enrolled {userEnrolledDate}
                        </span>
                    </div>
                </div>
            </div>
            <div>
                <Link
                    className={`${buttonVariants({ size: "sm", variant: "outline" })} !border-primary hover:!border-white`}
                    to="/dashboard"
                >
                    <ChevronLeft data-icon="inline-start" />
                    Dashboard
                </Link>
            </div>
        </div>
    </div>
);

const renderUserProgressionTab = (
    userEnrolledAmount: number,
    totalProgramCount: number,
    completedGames: number,
    totalGames: number,
    completionRate: number,
) => {
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Enrolled Programme */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Categories Played</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                        <Activity className="h-4 w-4" />
                    </div>
                </div>
                <div className="mt-3">
                    <div className="font-heading text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        {userEnrolledAmount} Categories
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                        out of {totalProgramCount} available categories
                    </p>
                </div>
            </div>

            {/* Syllabus Completion */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Game Completion</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" />
                    </div>
                </div>
                <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                        <span className="font-heading text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            {completionRate.toFixed(1)}%
                        </span>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">
                            {completedGames}/{totalGames} Games
                        </span>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full bg-[#006875] transition-all duration-700 ease-out"
                            style={{
                                width: `${completionRate}%`,
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

const renderLockedMessageTab = (
    userName: string,
    minUnlockCount: number,
    completedGameCount: number,
    navigateCallback: (des: string) => void,
) => (
    <div className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-[#f0f9ff] p-4 shadow-xs sm:p-6">
        <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0097a7] text-white">
                <Info className="h-5 w-5" />
            </div>
            <div>
                <h2 className="font-heading text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                    Why is this report locked?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Complete at least {minUnlockCount} games to unlock detailed
                    analytics. Currently completed: {completedGameCount} games.
                </p>
            </div>
        </div>

        <button
            type="button"
            onClick={() => navigateCallback("game-score")}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#006875] px-6 py-3.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#00505a] sm:text-sm"
        >
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                <Play className="h-3 w-3 translate-x-0.5 fill-white" />
            </div>
            <span>
                Continue {userName.split(" ")[0]}&apos;s Next Lesson (/s/) →
            </span>
        </button>
    </div>
);

const renderDisclaimerDisplay = () => (
    <div className="mt-2 flex flex-col items-center gap-1.5 pb-6 text-center">
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500">
            <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
            <span>Pediatric Clinical Regulatory Notice</span>
        </div>
        <p className="max-w-2xl text-[11px] leading-relaxed text-slate-400 sm:text-xs">
            Notice: This report is generated automatically by voAIce as an
            educational practice reference tool and is not a certified medical
            or clinical assessment. It does not replace formal evaluations by
            certified speech-language therapists under Act 737.
        </p>
    </div>
);

const AnalysisPage = ({
    user,
    analytics,
    onNavigate,
    onContinueLesson,
    onAnalyticsUpdated,
}: AnalysisPageProps) => {
    const isUnlock = analytics.unlocked;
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

    const handleExport = () => {
        setShowExportToast(true);
        setTimeout(() => setShowExportToast(false), 3000);
    };

    return (
        <div className="p-8 bg-teal-50 flex min-h-screen w-full flex-col items-center justify-start text-slate-700">
            {/* Responsive wide container */}
            <div className="flex w-full flex-col gap-4">
                {/* Navigation Breadcrumb & Dynamic Status Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* <button
                        type="button"
                        onClick={() => onNavigate?.("parent-dashboard")}
                        className="flex cursor-pointer items-center gap-1.5 py-1 text-sm font-medium text-[#006875] transition-colors hover:text-[#00505a]"
                    >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Parent Dashboard</span>
                    </button> */}

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCheckDatabase}
                            disabled={databaseStatus === "checking"}
                            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                        >
                            {databaseStatus === "checking"
                                ? "Checking DB..."
                                : "Check DB"}
                        </button>
                        {databaseMessage && (
                            <span
                                role="status"
                                className={`text-xs ${
                                    databaseStatus === "connected"
                                        ? "text-emerald-700"
                                        : "text-rose-700"
                                }`}
                            >
                                {databaseMessage}
                            </span>
                        )}
                        {/* voAIce Clinical System Badge */}
                        <div className="flex items-center gap-1.5 rounded-full border border-[#bae6fd] bg-[#e0f2fe] px-3 py-1 text-xs font-semibold text-[#0369a1] shadow-2xs">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#0284c7]" />
                            <span>voAIce Clinical</span>
                        </div>
                    </div>
                </div>

                {/* REMOVE WITH AnalyticsTestDataPanel.tsx: local-only test insertion panel. */}
                <AnalyticsTestDataPanel
                    onAnalyticsUpdated={onAnalyticsUpdated}
                />

                {/* Child Profile Card */}
                {renderChildProfile(
                    user.avatar,
                    user.name,
                    user.acumulatedStars,
                    user.gender,
                    getAgeLabel(user.dateOfBirth),
                    formatDate(user.createdAt),
                )}

                {/* 2-Card Row: Enrolled Programme & Syllabus Completion */}
                {renderUserProgressionTab(
                    analytics.enrolled_programs,
                    analytics.total_programs,
                    analytics.completed_games,
                    analytics.total_games,
                    analytics.completion_rate,
                )}

                {/* Why is this report locked? Notice Card (Rendered when isUnlock is false) */}
                {!isUnlock &&
                    renderLockedMessageTab(
                        user.name,
                        analytics.unlock_threshold,
                        analytics.completed_games,
                        onContinueLesson,
                    )}

                {/* 1. SODA Articulation Matrix Component */}
                <SodaMatrixComponent isUnlock={isUnlock} metrics={analytics.soda} />

                {/* 2. Phoneme Articulation Breakdown Component */}
                <PhonemeArticulationComponent
                    isUnlock={isUnlock}
                    overallPcc={analytics.overall_pcc}
                    phonemes={analytics.phonemes}
                    onNavigate={onNavigate}
                />

                {/* 3. AI Insight & Recommendations Component */}
                <AiInsightComponent
                    isUnlock={isUnlock}
                    description={analytics.insight}
                    nextSteps={analytics.recommendations}
                    onExport={handleExport}
                />

                {/* Pediatric Clinical Regulatory Notice */}
                {renderDisclaimerDisplay()}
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
