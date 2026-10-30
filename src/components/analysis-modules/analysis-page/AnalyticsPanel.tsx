import type { PropsWithChildren } from "react";

interface AnalyticsPanelProps extends PropsWithChildren {
  className?: string;
}

const AnalyticsPanel = ({
  children,
  className = "",
}: AnalyticsPanelProps) => (
  <section
    className={`relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-sky-100 bg-white p-4 shadow-sm sm:p-6 ${className}`}
  >
    {children}
  </section>
);

export default AnalyticsPanel;
