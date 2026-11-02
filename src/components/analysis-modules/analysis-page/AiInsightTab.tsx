import {
  Activity,
  CheckCircle2,
  FileDown,
  GitFork,
  Plus,
  Repeat,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import type { NextStep } from "@/src/types/analytics";
import teachingMascot from "@/src/assets/mascot/mascot-video/speaking.gif";
import AnalysisBlockedTab from "./AnalysisBlockedTab";
import AnalyticsPanel from "./AnalyticsPanel";
import AnalyticsSectionHeader from "./AnalyticsSectionHeader";
import AnalysisToastMessage from "./AnalysisToastMessage";

// TO-DO: This shall move to the config for localization
const MOCK_MODULE_NAME = "Practice Insights";
const MOCK_MODULE_LOCK_DESCRIPTION =
  "Complete 10 games to unlock practice insights.";
const MOCK_TOOLTIP_TITLE = "Practice insights and recommendations";
const MOCK_TOOLTIP_BADGE = "Synthesized Narrative";
const MOCK_TOOLTIP_DESC =
  "A rule-based summary of completed-game PCC and SODA patterns, with practice suggestions based on the most frequent errors.";
const MOCK_TOOLTIP_BULLET_DESC = [
  "Insights are derived from game data and are not AI-generated or a clinical assessment.",
];

const STEP_ICON_MAP = {
  Activity,
  GitFork,
  Repeat,
  Sparkles,
} as const;

// SAFETY: iconName may be any string; fallback to Repeat icon if not found
const getStepIcon = (iconName: string) =>
  STEP_ICON_MAP[iconName as keyof typeof STEP_ICON_MAP] ?? Repeat;

interface StepListProps {
  steps: NextStep[];
  addedSteps: Record<string, boolean>;
  onToggleStep: (step: NextStep) => void;
}

const StepList = ({ steps, addedSteps, onToggleStep }: StepListProps) => {
  if (steps.length === 0) {
    return (
      <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4 text-center text-xs font-medium text-slate-500">
        No targeted next steps assigned yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {steps.map((step) => {
        const IconComponent = getStepIcon(step.iconName);
        const isAdded = Boolean(addedSteps[step.id]);

        return (
          <button
            type="button"
            key={step.id}
            onClick={() => onToggleStep(step)}
            className="group flex w-full cursor-pointer items-center justify-between rounded-2xl border border-amber-100 bg-amber-50/60 p-3.5 text-left transition hover:-translate-y-0.5 hover:border-amber-200 hover:bg-amber-50 hover:shadow-sm"
          >
            <div className="flex min-w-0 items-center gap-3 pr-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <IconComponent className="h-4 w-4" />
              </span>
              <span className="text-xs leading-snug font-medium text-slate-800 sm:text-sm">
                {step.title}
              </span>
            </div>

            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-amber-700 shadow-sm transition group-hover:bg-amber-100"
              title={
                isAdded ? "Added to student queue" : "Add to student queue"
              }
            >
              {isAdded ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export interface AiInsightComponentProps {
  isUnlock: boolean;
  description: string;
  nextSteps: NextStep[];
  onExport?: () => void;
  className?: string;
}

const AiInsightComponent = ({
  isUnlock,
  onExport,
  description,
  nextSteps,
  className = "",
}: AiInsightComponentProps) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [addedSteps, setAddedSteps] = useState<Record<string, boolean>>({});

  const handleToggleStep = (step: NextStep) => {
    const isCurrentlyAdded = Boolean(addedSteps[step.id]);
    setAddedSteps((prev) => ({
      ...prev,
      [step.id]: !isCurrentlyAdded,
    }));

    setToastMessage(
      isCurrentlyAdded
        ? `Removed "${step.title}" from queue`
        : `Added "${step.title}" to student queue!`
    );
    setTimeout(() => setToastMessage(null), 2500);
  };

  return (
    <AnalyticsPanel className={className}>
      {/* Header Row: Round Icon, Title, Info Tooltip, and Locked Status Badge if locked */}
      <AnalyticsSectionHeader
        title="Practice Insights"
        icon={<Sparkles className="h-5 w-5" />}
        iconClassName="bg-gradient-to-br from-amber-400 to-orange-500 text-white"
        isUnlocked={isUnlock}
        tooltip={{
          title: MOCK_TOOLTIP_TITLE,
          badge: MOCK_TOOLTIP_BADGE,
          description: MOCK_TOOLTIP_DESC,
          bullets: MOCK_TOOLTIP_BULLET_DESC,
        }}
      />

      {/* Dynamic Content: Unlocked UI vs Locked Blocker UI */}
      {isUnlock ? (
        <div className="flex flex-col gap-4">
          {/* Clinical Narrative Quote Box */}
          <div className="flex flex-col-reverse items-center gap-3 rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-4 text-xs leading-relaxed text-slate-700 shadow-sm sm:flex-row sm:p-5 sm:text-sm">
            <p className="min-w-0 flex-1">{description}</p>
            <div className="flex shrink-0 flex-col items-center">
              <img
                src={teachingMascot}
                alt="voAIce mascot demonstrating a sound"
                className="h-24 w-24 object-contain"
                width={96}
                height={96}
                loading="lazy"
                decoding="async"
              />
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-sky-800 shadow-sm">
                Keep practising!
              </span>
            </div>
          </div>

          {/* Targeted Next Steps */}
          <div>
            <h3 className="mb-2.5 text-sm font-black text-blue-900 sm:text-base">
              Targeted Next Steps
            </h3>
            <StepList
              addedSteps={addedSteps}
              onToggleStep={handleToggleStep}
              steps={nextSteps}
            />
          </div>

          {/* Export to PDF Report Button */}
          <button
            type="button"
            onClick={onExport}
            className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-xs font-bold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900 sm:text-sm"
          >
            <FileDown className="h-4 w-4 text-slate-500" />
            <span>Export to PDF Report</span>
          </button>
        </div>
      ) : (
        <AnalysisBlockedTab
          lockedModuletitle={MOCK_MODULE_NAME}
          lockedConditionDesc={MOCK_MODULE_LOCK_DESCRIPTION}
        />
      )}

      {/* Action Toast Notification */}
      {toastMessage && <AnalysisToastMessage toastMessage={toastMessage} />}
    </AnalyticsPanel>
  );
};

export default AiInsightComponent;
