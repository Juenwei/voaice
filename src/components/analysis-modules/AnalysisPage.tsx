import {
    ChevronLeft,
    Flame,
    Activity,
    CheckCircle2,
    ShieldCheck,
    ShieldAlert,
    Info,
    Play,
    Lock,
    Unlock,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { MOCK_USER_DATA } from "../../data/analysis_mock/mock_child_profile_data";
import type { UserClinicalProfile } from "../../data/analysis_mock/mock_child_profile_data";
import { MOCK_NEXT_STEPS } from "../../data/analysis_mock/mock_recommedation_data";
import type { NextStep } from "../../data/analysis_mock/mock_recommedation_data";
import AiInsightComponent from "./sub-components/analysis-page/AiInsightTab";
import PhonemeArticulationComponent from "./sub-components/analysis-page/PhonemeArticulationTab";
import SodaMatrixComponent from "./sub-components/analysis-page/SodaMatrixTab";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export interface AnalysisPageProps {
    user?: UserClinicalProfile;
    isUnlock?: boolean;
    onNavigate: (destination: string) => void;
    onContinueLesson: (categories: string) => void;
    onToggleLock: () => void;
    nextSteps?: NextStep[];
}

const renderChildProfile = (
    userImgLink: string,
    userName: string,
    dayStreakValue: number,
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
                        {/* <div className="flex items-center gap-1 rounded-full border border-[#fde68a] bg-[#fef3c7] px-2.5 py-0.5 text-xs font-semibold text-[#92400e]">
                <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                <span>{dayStreakValue} Days</span>
            </div> */}
                        <Badge variant="streak" className="gap-0.5">
                            <Flame className="size-3.5 fill-current" />
                            {dayStreakValue} Days
                        </Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500 sm:text-sm">
                            {userAge} · Enrolled {userEnrolledDate}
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
    basicCourseCompletionAmount: number,
    totalBasicCourseAmount: number,
) => {
    const basicCourseCompletionValue =
        basicCourseCompletionAmount / totalBasicCourseAmount;
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Enrolled Programme */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Enrolled Programme</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                        <Activity className="h-4 w-4" />
                    </div>
                </div>
                <div className="mt-3">
                    <div className="font-heading text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        {userEnrolledAmount} Programmes
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                        out of {totalProgramCount} available
                    </p>
                </div>
            </div>

            {/* Syllabus Completion */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Syllabus Completion</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" />
                    </div>
                </div>
                <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                        <span className="font-heading text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            {basicCourseCompletionValue * 100}%
                        </span>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">
                            {basicCourseCompletionAmount}/
                            {totalBasicCourseAmount} Lessons
                        </span>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full bg-[#006875] transition-all duration-700 ease-out"
                            style={{
                                width: `${basicCourseCompletionValue * 100}%`,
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
    currentUserUnlockCount: number,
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
                    voAIce speech engines require at least {minUnlockCount}{" "}
                    balanced vocal sample trials across varied phonetic
                    environments (initial, medial, and final blends) to
                    eliminate acoustic anomalies and prevent premature
                    diagnostic bias. Currently recorded:{" "}
                    {currentUserUnlockCount} trials.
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
    user = MOCK_USER_DATA,
    isUnlock: isUnlockProp,
    onNavigate,
    onContinueLesson,
    onToggleLock,
    nextSteps = MOCK_NEXT_STEPS,
}: AnalysisPageProps) => {
    // If `isUnlockProp` is provided externally, use it; otherwise read from user data
    const isUnlock = isUnlockProp === undefined ? user.isUnlock : isUnlockProp;
    const [showExportToast, setShowExportToast] = useState<boolean>(false);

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
                        {/* Live Toggle for Mock User Lock State */}
                        {onToggleLock && (
                            <button
                                type="button"
                                onClick={onToggleLock}
                                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-white"
                                title={`Click to switch between Unlocked and Locked state (currently: ${
                                    isUnlock ? "Unlocked" : "Locked"
                                })`}
                            >
                                {isUnlock ? (
                                    <>
                                        <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>User Data: Unlocked</span>
                                        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                                    </>
                                ) : (
                                    <>
                                        <Lock className="h-3.5 w-3.5 text-amber-600" />
                                        <span>User Data: Locked</span>
                                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                                    </>
                                )}
                            </button>
                        )}

                        {/* voAIce Clinical System Badge */}
                        <div className="flex items-center gap-1.5 rounded-full border border-[#bae6fd] bg-[#e0f2fe] px-3 py-1 text-xs font-semibold text-[#0369a1] shadow-2xs">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#0284c7]" />
                            <span>voAIce Clinical</span>
                        </div>
                    </div>
                </div>

                {/* Child Profile Card */}
                {renderChildProfile(
                    user.avatarUrl,
                    user.name,
                    user.streakDays,
                    user.age,
                    user.enrolledDate,
                )}

                {/* 2-Card Row: Enrolled Programme & Syllabus Completion */}
                {renderUserProgressionTab(
                    user.enrolledProgramsCount,
                    user.totalProgramsCount,
                    user.completedBasicLessons,
                    user.totalBasicLessons,
                )}

                {/* Why is this report locked? Notice Card (Rendered when isUnlock is false) */}
                {!isUnlock &&
                    renderLockedMessageTab(
                        user.name,
                        user.requiredTrialsCount,
                        user.vocalTrialsCount,
                        onContinueLesson,
                    )}

                {/* 1. SODA Articulation Matrix Component */}
                <SodaMatrixComponent isUnlock={isUnlock} />

                {/* 2. Phoneme Articulation Breakdown Component */}
                <PhonemeArticulationComponent
                    isUnlock={isUnlock}
                    onNavigate={onNavigate}
                />

                {/* 3. AI Insight & Recommendations Component */}
                <AiInsightComponent
                    isUnlock={isUnlock}
                    nextSteps={nextSteps}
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
