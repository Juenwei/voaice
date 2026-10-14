import {
  Activity,
  CheckCircle2,
  FileDown,
  GitFork,
  Lock,
  Plus,
  Repeat,
  Sparkles,
} from "lucide-react";
import type React from "react";
import { useState } from "react";

import SectionIcon from "../../../../assets/analysis/section-icon.svg";
import { MOCK_NEXT_STEPS } from "../../../../data/analysis_mock/mock_recommedation_data";
import type { NextStep } from "../../../../data/analysis_mock/mock_recommedation_data";
import InfoTooltip from "../InfoTooltip";
import AnalysisBlockedTab from "./AnalysisBlockedTab";
import AnalysisToastMessage from "./AnalysisToastMessage";

// TO-DO: This Code shall be Replaced with shared component in future
const CARD_STYLE_CLASS =
  "bg-white rounded-2xl p-4 sm:p-6 shadow-xs border border-slate-100 relative overflow-hidden flex flex-col gap-4";

// TO-DO: This shall move to the config for localization
const MOCK_MODULE_NAME = "AI Insight";
const MOCK_MODULE_LOCK_DESCRIPTION = "Insufficient of data to use AI Insight";
const MOCK_TOOLTIP_TITLE = "Insight & Recommendations for you";
const MOCK_TOOLTIP_BADGE = "Synthesized Narrative";
const MOCK_TOOLTIP_DESC =
  "Automated clinical telemetry synthesized by speech-language pathology models highlighting developmental strengths, recurring substitution errors, and personalized practice queues.";
const MOCK_TOOLTIP_BULLET_DESC = [
  "Requirement: 10 vocal trials needed before AI telemetry activates.",
];

const MockAiDescription = () => (
  <div className="rounded-xl border border-slate-100 bg-[#f8fafc] p-4 text-xs leading-relaxed text-slate-600 sm:text-sm">
    “Aisyah demonstrates{" "}
    <strong className="font-bold text-[#059669]">
      robust phonetic control in the initial position (88% accuracy)
    </strong>
    . However, she repeatedly substitutes{" "}
    <strong className="font-bold text-[#d97706]">
      final /s/ with dental /t/
    </strong>{" "}
    during multi-syllabic phrases like ;glasses; and &apos;horse&apos;.
    Reinforcing terminal consonant releases will secure complete phonological
    stabilization.”
  </div>
);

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
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-center text-xs text-slate-400">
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
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-amber-100/60 bg-amber-50/40 p-3.5 text-left transition-all hover:bg-amber-50/80"
          >
            <div className="flex min-w-0 items-center gap-3 pr-2">
              <IconComponent className="h-4 w-4 shrink-0 text-amber-500" />
              <span className="text-xs leading-snug font-medium text-slate-800 sm:text-sm">
                {step.title}
              </span>
            </div>

            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-cyan-600 transition-colors hover:bg-cyan-100"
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
  getDescriptionAction?: () => React.JSX.Element;
  nextSteps?: NextStep[];
  onExport?: () => void;
  className?: string;
}

const AiInsightComponent = ({
  isUnlock,
  onExport,
  getDescriptionAction = MockAiDescription,
  nextSteps = MOCK_NEXT_STEPS,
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
    <div className={`${CARD_STYLE_CLASS} ${className}`}>
      {/* Header Row: Round Icon, Title, Info Tooltip, and Locked Status Badge if locked */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src={SectionIcon}
            alt=""
            className="h-6 w-6 shrink-0 rounded-full"
            referrerPolicy="no-referrer"
          />
          <div
            className={`font-heading text-base font-bold tracking-tight sm:text-lg ${
              isUnlock ? "text-slate-700" : "text-slate-500"
            }`}
          >
            AI Insight
          </div>
          <InfoTooltip
            title={MOCK_TOOLTIP_TITLE}
            badge={MOCK_TOOLTIP_BADGE}
            description={MOCK_TOOLTIP_DESC}
            bullets={MOCK_TOOLTIP_BULLET_DESC}
            align="left"
          />
        </div>

        {!isUnlock && (
          <div className="flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
            <Lock className="h-3 w-3" />
            <span>Locked</span>
          </div>
        )}
      </div>

      {/* Dynamic Content: Unlocked UI vs Locked Blocker UI */}
      {isUnlock ? (
        <div className="flex flex-col gap-4">
          {/* Clinical Narrative Quote Box */}
          {getDescriptionAction()}

          {/* Targeted Next Steps */}
          <div>
            <h3 className="font-heading mb-2.5 text-xs font-semibold text-slate-800 sm:text-sm">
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
            className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 sm:text-sm"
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
    </div>
  );
};

export default AiInsightComponent;
