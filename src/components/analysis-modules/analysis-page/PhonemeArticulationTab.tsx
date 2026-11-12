import { Activity, ArrowRight, CheckCircle2 } from "lucide-react";

import AnalysisBlockedTab from "./AnalysisBlockedTab";
import AnalyticsPanel from "./AnalyticsPanel";
import AnalyticsSectionHeader from "./AnalyticsSectionHeader";
import type { PhonemeMetric } from "@/src/types/analytics";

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
  <AnalyticsPanel className={className}>
    <AnalyticsSectionHeader
      title="Phoneme Articulation Breakdown"
      icon={<Activity className="h-5 w-5" />}
      iconClassName="bg-gradient-to-br from-sky-500 to-blue-600 text-white"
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
      /* UNLOCKED UI: Badge + Check Details CTA */
      <div className="flex flex-col justify-between gap-4 pt-1 sm:flex-row sm:items-center">
        <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 sm:text-sm">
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
          className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-300 to-orange-300 px-5 py-3 text-sm font-extrabold text-orange-950 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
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
  </AnalyticsPanel>
);

export default PhonemeArticulationComponent;
