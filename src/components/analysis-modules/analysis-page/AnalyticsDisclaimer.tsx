import { ShieldAlert } from "lucide-react";

const AnalyticsDisclaimer = () => (
  <div className="mt-1 flex flex-col items-center gap-1.5 rounded-2xl border border-sky-100 bg-white/80 px-5 py-4 text-center shadow-sm">
    <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-600">
      <ShieldAlert className="h-3.5 w-3.5 text-sky-600" />
      <span>Pediatric Clinical Regulatory Notice</span>
    </div>
    <p className="max-w-2xl text-[11px] leading-relaxed text-slate-500 sm:text-xs">
      Notice: This report is generated automatically by voAIce as an
      educational practice reference tool and is not a certified medical or
      clinical assessment. It does not replace formal evaluations by certified
      speech-language therapists under Act 737.
    </p>
  </div>
);

export default AnalyticsDisclaimer;
