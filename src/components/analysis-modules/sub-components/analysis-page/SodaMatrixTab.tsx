import { Lock } from "lucide-react";

import SectionIcon from "../../../../assets/analysis/section-icon.svg";
import InfoTooltip from "../InfoTooltip";
import AnalysisBlockedTab from "./AnalysisBlockedTab";
import type { SodaMetrics } from "@/src/types/analytics";

export interface SodaMatrixComponentProps {
  isUnlock: boolean;
  metrics: SodaMetrics;
  className?: string;
}

// TO-DO: This Code shall be Replaced with shared component in future
const CARD_STYLE_CLASS =
  "bg-white rounded-2xl p-4 sm:p-6 shadow-xs border border-slate-100 relative overflow-hidden flex flex-col gap-4";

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
  colorCode: string,
  value: number
) => (
  <>
    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold sm:text-sm">
      <span style={{ color: colorCode }}>
        {progressTitle} ({progressTitle[0]})
      </span>
      <span className="font-bold text-slate-800 tabular-nums">{value}%</span>
    </div>
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className="h-full rounded-full transition-all duration-700 ease-out"
        style={{ backgroundColor: colorCode, width: `${value}%` }}
      />
    </div>
  </>
);

const SodaMatrixComponent = ({
  isUnlock,
  metrics,
  className = "",
}: SodaMatrixComponentProps) => (
  <div className={`${CARD_STYLE_CLASS} ${className}`}>
    {/* Header Row: Round Icon, Title, Info Tooltip, and Locked Status Badge if locked */}
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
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
          SODA Articulation Matrix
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
      /* UNLOCKED UI: 2x2 SODA Metrics Grid */
      <div className="grid grid-cols-1 gap-x-8 gap-y-5 pt-1 sm:grid-cols-2">
        {/* Substitution (S) */}
        <div>
          {renderProgressSubComponent(
            "Substitution",
            "#f59e0b",
            metrics.substitution
          )}
        </div>

        {/* Omission (O) */}
        <div>
          {renderProgressSubComponent("Omission", "#007a8c", metrics.omission)}
        </div>

        {/* Distortion (D) */}
        <div>
          {renderProgressSubComponent(
            "Distortion",
            "#0284c7",
            metrics.distortion
          )}
        </div>

        {/* Addition (A) */}
        <div>
          {renderProgressSubComponent("Addition", "#059669", metrics.addition)}
        </div>
      </div>
    ) : (
      /* LOCKED BLOCKER UI: Obscured Ghost Matrix with Frosted Glass Overlay */
      <AnalysisBlockedTab
        lockedModuletitle={MOCK_MODULE_NAME}
        lockedConditionDesc={MOCK_MODULE_LOCK_DESCRIPTION}
      />
    )}
  </div>
);

export default SodaMatrixComponent;
