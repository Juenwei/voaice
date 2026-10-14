import {
    AlertCircle,
    AlertTriangle,
    Apple,
    ArrowRight,
    CheckCircle2,
    CheckSquare,
    ChevronDown,
    ChevronLeft,
    ChevronUp,
    Home,
    ListPlus,
    PawPrint,
    Play,
    Smile,
    Users,
    Utensils,
    Volume2,
    X,
    Zap,
} from "lucide-react";
import { useState } from "react";

import { VOCABULARY_GROUPS } from "../../data/analysis_mock/mock-vocabury-data";
import type { VocabularyGroup } from "../../data/analysis_mock/mock-vocabury-data";
import InfoTooltip from "./sub-components/InfoTooltip";
import { Button } from "@/components/ui/button";

export interface LessonProgressPageProps {
    onNavigate?: (destination: string) => void;
}

const GROUP_ICON_MAP = {
    Apple,
    Home,
    PawPrint,
    Smile,
    Users,
    Utensils,
    Zap,
} as const;

// SAFETY: iconName may be any string; fallback to Utensils if not found
const getGroupIcon = (iconName: string) =>
    GROUP_ICON_MAP[iconName as keyof typeof GROUP_ICON_MAP] ?? Utensils;

const getCategoryIconBoxClass = (isWarning: boolean, isMastered: boolean) => {
    if (isWarning) {
        return "border border-rose-100 bg-rose-50 text-rose-600";
    }
    if (isMastered) {
        return "border border-emerald-100 bg-emerald-50 text-emerald-600";
    }
    return "border border-cyan-100 bg-cyan-50 text-cyan-600";
};

const getCategoryStatusBadgeClass = (
    isWarning: boolean,
    isMastered: boolean
) => {
    if (isWarning) {
        return "bg-rose-100 text-rose-800";
    }
    if (isMastered) {
        return "bg-emerald-100 text-emerald-800";
    }
    return "bg-sky-100 text-sky-800";
};

const getCategoryScoreColor = (isWarning: boolean, isMastered: boolean) => {
    if (isWarning) {
        return "text-rose-600";
    }
    if (isMastered) {
        return "text-emerald-700";
    }
    return "text-slate-800";
};

const getWordChipClass = (isPlaying: boolean, isNeedsReview: boolean) => {
    if (isPlaying) {
        return "border-[#006875] bg-[#006875] text-white";
    }
    if (isNeedsReview) {
        return "border-rose-200/80 bg-rose-50 text-rose-800 hover:bg-rose-100";
    }
    return "border-slate-200 bg-white text-slate-700 hover:bg-slate-100";
};

const getWordAccuracyBadgeClass = (status: string) => {
    if (status === "Mastered") {
        return "bg-emerald-50 text-emerald-700";
    }
    if (status === "Stable") {
        return "bg-sky-50 text-sky-700";
    }
    return "bg-rose-50 text-rose-700";
};

const getProgressBarColor = (isWarning: boolean, isMastered: boolean) => {
    if (isWarning) {
        return "bg-[#b91c1c]";
    }
    if (isMastered) {
        return "bg-[#006875]";
    }
    return "bg-[#00acc1]";
};

const getModalWordStatusBadgeClass = (status: string) => {
    if (status === "Mastered") {
        return "bg-emerald-100 text-emerald-800";
    }
    if (status === "Stable") {
        return "bg-sky-100 text-sky-800";
    }
    return "bg-rose-100 text-rose-800";
};

const renderFloatingMarker = (hasGap: boolean, isMastered: boolean) => {
    if (hasGap) {
        return (
            <div
                className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
                style={{ left: "60%" }}
            >
                <div className="rounded-sm bg-[#b91c1c] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow-2xs">
                    GAP
                </div>
                <div className="h-3.5 w-0.5 bg-[#b91c1c]" />
            </div>
        );
    }

    if (isMastered) {
        return (
            <div
                className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
                style={{ left: "60%" }}
            >
                <div className="rounded-sm bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow-2xs">
                    60% PASS
                </div>
                <div className="h-3.5 w-0.5 bg-slate-400" />
            </div>
        );
    }

    return (
        <div
            className="absolute top-2 h-4 w-0.5 -translate-x-1/2 bg-slate-300"
            style={{ left: "60%" }}
        />
    );
};

const LessonProgressPage = ({ onNavigate }: LessonProgressPageProps) => {
    const [addedQueue, setAddedQueue] = useState(false);
    const [activeFilter, setActiveFilter] = useState<
        "all" | "mastered" | "stable" | "warning"
    >("all");
    const [selectedGroupModal, setSelectedGroupModal] =
        useState<VocabularyGroup | null>(null);
    const [playingWord, setPlayingWord] = useState<string | null>(null);
    const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);

    const handleAddExercises = () => {
        setAddedQueue(true);
        setTimeout(() => setAddedQueue(false), 3000);
    };

    const playWordAudio = (word: string) => {
        setPlayingWord(word);
        setTimeout(() => {
            setPlayingWord((curr) => (curr === word ? null : curr));
        }, 1500);
    };

    const filteredGroups = VOCABULARY_GROUPS.filter((grp) => {
        if (activeFilter === "all") {
            return true;
        }
        return grp.statusType === activeFilter;
    });

    const clearedCount = VOCABULARY_GROUPS.filter((g) => g.score >= 60).length;
    const underThresholdCount = VOCABULARY_GROUPS.filter(
        (g) => g.score < 60
    ).length;

    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-start bg-[#f0f7fb] p-4 text-slate-800 sm:p-6 lg:p-8">
            <div className="flex w-full flex-col gap-4">


                {/* Page Title & Clinical Subtitle */}
                <div className="my-1">
                    <div className="w-full flex flex-row justify-between items-center">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="font-heading text-2xl font-bold tracking-tight text-slate-700 sm:text-3xl">
                                Vocabulary Articulation Breakdown
                            </div>
                            <InfoTooltip
                                title="Vocabulary Articulation Breakdown"
                                badge="Milestone Groups"
                                description="A clinical inventory of early speech development divided into 7 clinical categories. Evaluates word-level pronunciation precision against the 60% clinical mastery benchmark."
                                bullets={[
                                    "7 Clinical Categories: Animals, Action Words, Fruits, Body Parts, Household, Family, Food & Mealtime.",
                                    "Interactive Audio: Click any word to hear clinical phonetic audio recording.",
                                    "60% Benchmark: Evaluates phonological readiness for expressive speech communication.",
                                ]}
                                align="left"
                            />
                        </div>

                        {/* Navigation Breadcrumb */}
                        <div className="flex items-center justify-between">
                            <Button
                                variant="outline"
                                onClick={() => onNavigate?.("analysis")}
                                className="flex cursor-pointer items-center gap-1.5 py-1 bg-transparent hover:bg-primary"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                <span>Back to Analysis</span>
                            </Button>
                        </div>
                        
                    </div>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                        Early phonological milestone targets, phonetic transcription, and
                        consonant cluster evaluation.
                    </p>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                    <button
                        type="button"
                        onClick={() => setActiveFilter("all")}
                        className={`cursor-pointer rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${activeFilter === "all"
                                ? "bg-[#006875] text-white shadow-2xs"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            }`}
                    >
                        All Groups ({VOCABULARY_GROUPS.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveFilter("mastered")}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${activeFilter === "mastered"
                                ? "bg-emerald-700 text-white shadow-2xs"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            }`}
                    >
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Mastered (3)
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveFilter("stable")}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${activeFilter === "stable"
                                ? "bg-[#007a8c] text-white shadow-2xs"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            }`}
                    >
                        <span className="h-2 w-2 rounded-full bg-sky-500" />
                        Stable (2)
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveFilter("warning")}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${activeFilter === "warning"
                                ? "bg-rose-700 text-white shadow-2xs"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            }`}
                    >
                        <span className="h-2 w-2 rounded-full bg-rose-500" />
                        Needs Reinforcement (2)
                    </button>
                </div>

                {/* Category Cards List */}
                <div className="flex flex-col gap-3.5">
                    {filteredGroups.map((cat) => {
                        const Icon = getGroupIcon(cat.iconName);
                        const isWarning = cat.statusType === "warning";
                        const isMastered = cat.statusType === "mastered";
                        const isExpanded = expandedGroupId === cat.id;

                        return (
                            <div
                                key={cat.id}
                                className="flex flex-col gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs transition-all hover:border-slate-200 sm:p-5"
                            >
                                {/* Header Row: Icon, Group Number, Title, Status Badge, Score */}
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-3 sm:items-center">
                                        <div
                                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getCategoryIconBoxClass(
                                                isWarning,
                                                isMastered
                                            )}`}
                                        >
                                            <Icon className="h-5 w-5" />
                                        </div>

                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                                                    Group {cat.groupNumber}
                                                </span>
                                                <div className="font-heading text-xl font-bold text-slate-700">
                                                    {cat.title}
                                                </div>
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getCategoryStatusBadgeClass(
                                                        isWarning,
                                                        isMastered
                                                    )}`}
                                                >
                                                    {cat.status}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0 text-right">
                                        <span
                                            className={`font-heading text-xl font-bold tabular-nums sm:text-2xl ${getCategoryScoreColor(
                                                isWarning,
                                                isMastered
                                            )}`}
                                        >
                                            {cat.score}%
                                        </span>
                                    </div>
                                </div>

                                {/* Vocabulary Words Pill List (Interactive Words with IPA Transcriptions) */}
                                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500">
                                        <span className="flex items-center gap-1">
                                            <span>Target Vocabulary (10 items):</span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setExpandedGroupId(isExpanded ? null : cat.id)
                                            }
                                            className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#006875] hover:text-[#004e57]"
                                        >
                                            <span>
                                                {isExpanded ? "Hide Phonetics" : "Show All Phonetics"}
                                            </span>
                                            {isExpanded ? (
                                                <ChevronUp className="h-3 w-3" />
                                            ) : (
                                                <ChevronDown className="h-3 w-3" />
                                            )}
                                        </button>
                                    </div>

                                    {/* Word Chips */}
                                    <div className="flex flex-wrap gap-1.5">
                                        {cat.words.map((item) => (
                                            <button
                                                type="button"
                                                key={item.word}
                                                onClick={() => playWordAudio(item.word)}
                                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${getWordChipClass(
                                                    playingWord === item.word,
                                                    item.status === "Needs Review"
                                                )}`}
                                                title={`Click to preview pronunciation for ${item.word}`}
                                            >
                                                <span className="font-semibold">{item.word}</span>
                                                <span className="font-mono text-[11px] opacity-80">
                                                    {item.ipa}
                                                </span>
                                                {playingWord === item.word ? (
                                                    <Volume2 className="h-3 w-3 animate-pulse text-white" />
                                                ) : null}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Expanded phonetic breakdown details row if toggled */}
                                    {isExpanded && (
                                        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200/70 pt-3 text-xs sm:grid-cols-2">
                                            {cat.words.map((w) => (
                                                <div
                                                    key={w.word}
                                                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2"
                                                >
                                                    <div>
                                                        <span className="font-bold text-slate-800">
                                                            {w.word}
                                                        </span>{" "}
                                                        <span className="font-mono text-slate-500">
                                                            {w.ipa}
                                                        </span>
                                                        <div className="text-[11px] text-slate-400">
                                                            {w.phoneticTarget}
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${getWordAccuracyBadgeClass(
                                                            w.status
                                                        )}`}
                                                    >
                                                        {w.accuracy}%
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Progress Bar Container with 60% Marker and GAP Flag if needed */}
                                <div className="relative pt-4 pb-1">
                                    {renderFloatingMarker(cat.hasGap, isMastered)}

                                    {/* Horizontal Bar Track */}
                                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className={`h-full rounded-full transition-all duration-700 ease-out ${getProgressBarColor(
                                                isWarning,
                                                isMastered
                                            )}`}
                                            style={{ width: `${cat.score}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Bottom Row: Status or Flag + Check Details Button */}
                                <div className="flex items-center justify-between pt-1 text-xs">
                                    <div>
                                        {isWarning ? (
                                            <div className="flex items-center gap-1.5 font-medium text-rose-600">
                                                <AlertCircle className="h-4 w-4 shrink-0" />
                                                <span>{cat.flagText}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-1.5 font-medium text-slate-500">
                                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                                <span>{cat.trials}</span>
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedGroupModal(cat)}
                                        className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#007a8c] px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#006875]"
                                    >
                                        <span>Check Details</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Remediation Summary Card */}
                <div className="mt-2 flex flex-col gap-4 rounded-2xl border border-[#bae6fd] bg-[#e0f2fe]/70 p-4 sm:p-5">
                    <div className="flex items-center gap-2">
                        <CheckSquare className="h-5 w-5 text-[#006875]" />
                        <div className="font-heading text-base font-bold text-slate-700 sm:text-lg">
                            Remediation Summary
                        </div>
                    </div>

                    {/* 2 Metric Stat Cards */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {/* Card 1: Cleared */}
                        <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3.5 shadow-2xs">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                <CheckCircle2 className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="font-heading text-sm font-bold text-slate-900 sm:text-base">
                                    {clearedCount} Categories
                                </div>
                                <div className="text-xs font-medium text-slate-500">
                                    Cleared (≥60%)
                                </div>
                            </div>
                        </div>

                        {/* Card 2: Under Threshold */}
                        <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3.5 shadow-2xs">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="font-heading text-sm font-bold text-slate-900 sm:text-base">
                                    {underThresholdCount} Categories
                                </div>
                                <div className="text-xs font-medium text-slate-500">
                                    Under Threshold (Gaps Detected)
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Remediation Narrative */}
                    <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                        Targeted vocabulary and articulation games focusing on{" "}
                        <strong className="font-semibold text-slate-900">
                            Action Words (Verbs)
                        </strong>{" "}
                        and{" "}
                        <strong className="font-semibold text-slate-900">
                            Home Appliances &amp; Household Objects
                        </strong>{" "}
                        are ready to be added to your weekly practice queue.
                    </p>

                    {/* Primary CTA Button */}
                    <button
                        type="button"
                        onClick={handleAddExercises}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#005f6b] px-6 py-3.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#004e57] sm:text-sm"
                    >
                        <ListPlus className="h-4 w-4" />
                        <span>
                            + Add Reinforcement Exercises for Action Words &amp; Home
                            Appliances
                        </span>
                    </button>
                </div>
            </div>

            {/* Queue Added Toast Notification */}
            {addedQueue && (
                <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-xl bg-[#005f6b] px-4 py-3 text-xs text-white shadow-lg">
                    <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                    <span>
                        Added Action Words &amp; Home Appliances speech games to weekly
                        curriculum!
                    </span>
                </div>
            )}

            {/* Detail Breakdown Modal for Selected Group */}
            {selectedGroupModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
                    <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 p-4 sm:p-5">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-100 font-bold text-[#006875]">
                                    G{selectedGroupModal.groupNumber}
                                </div>
                                <div>
                                    <h3 className="font-heading text-base font-bold text-slate-900 sm:text-lg">
                                        {selectedGroupModal.fullTitle}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        {selectedGroupModal.focus}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedGroupModal(null)}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition-colors hover:text-slate-600"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Modal Body: 10 Words Detailed List */}
                        <div className="flex flex-col gap-3 overflow-y-auto p-4 sm:p-5">
                            <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-500">
                                <span>Word &amp; Target Phoneme</span>
                                <span>Accuracy &amp; Clinical Note</span>
                            </div>

                            {selectedGroupModal.words.map((item) => (
                                <div
                                    key={item.word}
                                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-100 bg-white p-3 shadow-2xs transition-all hover:border-slate-200 sm:flex-row sm:items-center"
                                >
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => playWordAudio(item.word)}
                                            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${playingWord === item.word
                                                    ? "bg-[#006875] text-white"
                                                    : "bg-cyan-50 text-[#006875] hover:bg-cyan-100"
                                                }`}
                                            title="Play simulated child voice recording"
                                        >
                                            {playingWord === item.word ? (
                                                <Volume2 className="h-4 w-4 animate-pulse" />
                                            ) : (
                                                <Play className="ml-0.5 h-3.5 w-3.5" />
                                            )}
                                        </button>
                                        <div>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-sm font-bold text-slate-900">
                                                    {item.word}
                                                </span>
                                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-500">
                                                    {item.ipa}
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-slate-500">
                                                {item.phoneticTarget}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1 sm:items-end">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold text-slate-800 tabular-nums">
                                                {item.accuracy}%
                                            </span>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getModalWordStatusBadgeClass(
                                                    item.status
                                                )}`}
                                            >
                                                {item.status}
                                            </span>
                                        </div>
                                        <span className="max-w-xs text-[11px] text-slate-500 italic sm:text-right">
                                            {item.note}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 p-4">
                            <span className="text-xs text-slate-500">
                                Overall Group Score:{" "}
                                <strong className="text-slate-800">
                                    {selectedGroupModal.score}%
                                </strong>
                            </span>
                            <button
                                type="button"
                                onClick={() => setSelectedGroupModal(null)}
                                className="cursor-pointer rounded-xl bg-slate-200 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-300"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LessonProgressPage;
