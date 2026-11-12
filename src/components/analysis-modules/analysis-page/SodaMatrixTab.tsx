import { Search } from "lucide-react";

import AnalysisBlockedTab from "./AnalysisBlockedTab";
import AnalyticsPanel from "./AnalyticsPanel";
import AnalyticsSectionHeader from "./AnalyticsSectionHeader";
import type { SodaMetrics } from "@/src/types/analytics";

export interface SodaMatrixComponentProps {
  isUnlock: boolean;
  metrics: SodaMetrics;
  className?: string;
}

// TO-DO: This shall move to the config for localization
const MOCK_MODULE_NAME = "SODA Articulation Matrix";
const MOCK_MODULE_LOCK_DESCRIPTION =
  "Complete 10 games to unlock SODA error percentages.";
const MOCK_TOOLTIP_TITLE = "Overall SODA error percentages";
const MOCK_TOOLTIP_BADGE = "Diagnostic Framework";
const MOCK_TOOLTIP_DESC =
  "A clinical diagnostic standard assessing four categorical speech sound error patterns observed across multi-syllabic vocal trials.";
const MOCK_TOOLTIP_BULLET_DESC = [
  "Substitution (S) - Replacing the target sound with a completely different sound..",
  "Omission (O) - Leaving out a sound entirely from the word.",
  "Distortion (D) - Attempting the sound, but producing it unclearly, slurred, or altered.",
  "Addition (A) - Inserting an extra sound that does not belong in the word.",
];

const renderProgressSubComponent = (
  progressTitle: string,
  cardClass: string,
  colorCode: string,
  value: number
) => (
  <article className={`rounded-2xl border px-4 py-3 ${cardClass}`}>
    <div className="flex items-center gap-3">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white"
        style={{ backgroundColor: colorCode }}
      >
        {progressTitle[0]}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-sm font-bold text-slate-800">
            {progressTitle} ({progressTitle[0]})
          </h3>
          <span className="text-sm font-bold text-slate-800 tabular-nums">
            {value}%
          </span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-white"
          role="progressbar"
          aria-label={`${progressTitle} percentage`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(100, Math.max(0, value))}
        >
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              backgroundColor: colorCode,
              width: `${Math.min(100, Math.max(0, value))}%`,
            }}
          />
        </div>
      </div>
    </div>
  </article>
);

const SodaMatrixComponent = ({
  isUnlock,
  metrics,
  className = "",
}: SodaMatrixComponentProps) => (
  <AnalyticsPanel className={className}>
    <AnalyticsSectionHeader
      title="SODA Articulation Matrix"
      icon={<Search className="h-5 w-5" />}
      iconClassName="bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white"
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {renderProgressSubComponent(
          "Substitution",
          "border-pink-100 bg-pink-50",
          "#ec4899",
          metrics.substitution
        )}
        {renderProgressSubComponent(
          "Omission",
          "border-orange-100 bg-orange-50",
          "#f97316",
          metrics.omission
        )}
        {renderProgressSubComponent(
          "Distortion",
          "border-purple-100 bg-purple-50",
          "#a855f7",
          metrics.distortion
        )}
        {renderProgressSubComponent(
          "Addition",
          "border-blue-100 bg-blue-50",
          "#2563eb",
          metrics.addition
        )}
      </div>
    ) : (
      /* LOCKED BLOCKER UI: Obscured Ghost Matrix with Frosted Glass Overlay */
      <AnalysisBlockedTab
        lockedModuletitle={MOCK_MODULE_NAME}
        lockedConditionDesc={MOCK_MODULE_LOCK_DESCRIPTION}
      />
    )}
  </AnalyticsPanel>
);

export default SodaMatrixComponent;
