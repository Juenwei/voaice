import type { ReactNode } from "react";
import { Lock } from "lucide-react";

import type { InfoTooltipProps } from "../sub-components/InfoTooltip";
import InfoTooltip from "../sub-components/InfoTooltip";

interface AnalyticsSectionHeaderProps {
  title: string;
  icon: ReactNode;
  iconClassName: string;
  isUnlocked: boolean;
  tooltip: Omit<
    InfoTooltipProps,
    "align" | "buttonClassName" | "className"
  >;
}

const AnalyticsSectionHeader = ({
  title,
  icon,
  iconClassName,
  isUnlocked,
  tooltip,
}: AnalyticsSectionHeaderProps) => (
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
      <div
        aria-hidden="true"
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm ${iconClassName}`}
      >
        {icon}
      </div>
      <h2 className="text-lg font-black tracking-tight text-blue-900 sm:text-xl">
        {title}
      </h2>
      <InfoTooltip {...tooltip} align="left" />
    </div>

    {!isUnlocked && (
      <div className="flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
        <Lock className="h-3 w-3" />
        <span>Locked</span>
      </div>
    )}
  </div>
);

export default AnalyticsSectionHeader;
