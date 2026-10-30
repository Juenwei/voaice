import { ShieldCheck } from "lucide-react";

interface AnalyticsStatusBarProps {
  status: "idle" | "checking" | "connected" | "failed";
  message: string;
  onCheckDatabase: () => void;
  emptyPreviewActive: boolean;
  emptyPreviewLoading: boolean;
  emptyPreviewMessage: string;
  onToggleEmptyPreview: () => void;
}

const AnalyticsStatusBar = ({
  status,
  message,
  onCheckDatabase,
  emptyPreviewActive,
  emptyPreviewLoading,
  emptyPreviewMessage,
  onToggleEmptyPreview,
}: AnalyticsStatusBarProps) => (
  <div className="flex flex-wrap items-center justify-end gap-2">
    <button
      type="button"
      onClick={onCheckDatabase}
      disabled={status === "checking"}
      className="rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800 shadow-sm transition-colors hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"
    >
      {status === "checking" ? "Checking DB..." : "Check DB"}
    </button>
    <button
      type="button"
      onClick={onToggleEmptyPreview}
      disabled={emptyPreviewLoading}
      className="rounded-full border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-sm transition-colors hover:bg-amber-50 disabled:cursor-wait disabled:opacity-60"
    >
      {emptyPreviewLoading
        ? "Loading preview..."
        : emptyPreviewActive
          ? "Show live data"
          : "Test not enough data"}
    </button>
    {message && (
      <span
        role="status"
        className={`text-xs font-medium ${
          status === "connected" ? "text-emerald-700" : "text-rose-700"
        }`}
      >
        {message}
      </span>
    )}
    {emptyPreviewMessage && (
      <span role="status" className="text-xs font-medium text-rose-700">
        {emptyPreviewMessage}
      </span>
    )}
    <div className="flex items-center gap-1.5 rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 shadow-sm">
      <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
      <span>voAIce Clinical</span>
    </div>
  </div>
);

export default AnalyticsStatusBar;
