import { ArrowRight, CheckCircle2, Lock } from "lucide-react";

import SectionIcon from "../../../../assets/analysis/section-icon.svg";
import InfoTooltip from "../InfoTooltip";
import AnalysisBlockedTab from "./AnalysisBlockedTab";
import type { PhonemeMetric } from "@/src/types/analytics";

// TO-DO: This Code shall be Replaced with shared component in future
const CARD_STYLE_CLASS =
  "bg-white rounded-2xl p-4 sm:p-6 shadow-xs border border-slate-100 relative overflow-hidden flex flex-col gap-4";

const MOCK_UNLOCK_CONDITION_VALUE =
  "Complete 10 games to unlock vocabulary articulation breakdown.";
const MOCK_MODULE_NAME = "Phoneme Breakdown";
const MOCK_TOOLTIP_TITLE = "Phoneme articulation breakdown";
const MOCK_TOOLTIP_BADGE = "Game Analytics";
const MOCK_TOOLTIP_DESC =
  "Tracks consonant PCC across target phoneme occurrences in completed games. Each occurrence contributes equally to the percentage.";
const MOCK_TOOLTIP_BULLET_DESC = [
  "PCC is calculated as correct consonant occurrences divided by attempted consonant occurrences.",
  'Click "Check Details" to view attempts grouped by syllable count or by consonant phoneme, with recorded error flags.',
];

export interface PhonemeArticulationComponentProps {
  isUnlock: boolean;
  overallPcc: number | null;
  phonemes: PhonemeMetric[];
  onNavigate?: (destination: string) => void;
  className?: string;
}

const PhonemeArticulationComponent = ({
  isUnlock,
  overallPcc,
  phonemes,
  onNavigate,
  className = "",
}: PhonemeArticulationComponentProps) => (
  <div className={`${CARD_STYLE_CLASS} ${className}`}>
    {/* Tabs Header */}
    <div className="flex items-center justify-between">
      <div className="flex flex-wrap items-center gap-2">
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
          Phoneme Articulation Breakdown
        </div>
        <InfoTooltip
          title={MOCK_TOOLTIP_TITLE}
          badge={MOCK_TOOLTIP_BADGE}
          description={MOCK_TOOLTIP_DESC}
          bullets={MOCK_TOOLTIP_BULLET_DESC}
          align="left"
        />
      </div>

      {/* // Spawn Locked Icon */}
      {!isUnlock && (
        <div className="flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
          <Lock className="h-3 w-3" />
          <span>Locked</span>
        </div>
      )}
    </div>

    {/* Dynamic Content: Unlocked UI vs Locked Blocker UI */}
    {isUnlock ? (
      /* UNLOCKED UI: Badge + Check Details CTA */
      <div className="flex flex-col justify-between gap-4 pt-1 sm:flex-row sm:items-center">
        <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-3 py-1 text-xs font-semibold text-[#065f46]">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>
            {phonemes.length} Target Phonemes
            {overallPcc === null
              ? " · No PCC data"
              : ` · ${overallPcc.toFixed(1)}% Overall PCC`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.("lesson-score")}
          className="flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0097a7] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#00838f]"
        >
          <span>Check Details</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    ) : (
      /* LOCKED BLOCKER UI: Obscured Ghost Phoneme Bars with Center Lock Badge */
      <AnalysisBlockedTab
        lockedModuletitle={MOCK_MODULE_NAME}
        lockedConditionDesc={MOCK_UNLOCK_CONDITION_VALUE}
      />
    )}
  </div>
);

export default PhonemeArticulationComponent;
