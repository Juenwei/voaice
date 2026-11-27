import { Lock } from "lucide-react";

interface LockedVisualWrapper {
  lockedModuletitle: string;
  lockedConditionDesc: string;
}

const AnalysisBlockedTab = ({
  lockedModuletitle,
  lockedConditionDesc,
}: LockedVisualWrapper) => (
  <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white px-4 py-10 text-center">
    {/* Blur Background Content (Currently is 3 Ghost lines) */}
    <div className="pointer-events-none absolute inset-0 flex flex-col gap-3 p-6 opacity-20 blur-[3px] filter select-none">
      <div className="h-3 w-4/5 rounded-full bg-sky-400" />
      <div className="h-3 w-3/4 rounded-full bg-blue-400" />
      <div className="h-3 w-2/3 rounded-full bg-emerald-400" />
    </div>

    {/* Center Lock Badge */}
    <div className="relative z-10 flex max-w-sm flex-col items-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-100 to-blue-100 text-blue-700 shadow-sm">
        <Lock className="h-5 w-5" />
      </div>
      <h3 className="mb-1 text-sm font-black text-blue-900">
        {/* AI Insights Locked */}
        {lockedModuletitle} Locked
      </h3>
      <p className="text-xs leading-relaxed text-slate-500">
        {/* Targeted next steps and prescriptive practice modules will activate upon reaching 10 recorded sample trials. */}
        {lockedConditionDesc}
      </p>
    </div>
  </div>
);

export default AnalysisBlockedTab;
