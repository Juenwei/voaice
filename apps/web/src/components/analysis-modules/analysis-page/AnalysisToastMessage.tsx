import { CheckCircle2 } from "lucide-react";

interface AnalysisToastMessageProps {
  toastMessage: string;
}

const AnalysisToastMessage = ({ toastMessage }: AnalysisToastMessageProps) => (
  <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-xl bg-[#006875] px-4 py-3 text-xs text-white shadow-lg">
    <CheckCircle2 className="h-4 w-4 text-white" />
    <span>{toastMessage}</span>
  </div>
);

export default AnalysisToastMessage;
