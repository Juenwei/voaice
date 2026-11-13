import { ArrowRight, CalendarDays, Star } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import bannerBackground from "@/src/assets/analysis/AnalyticsBanner.jpg";
import catMascot from "@/src/assets/mascot/mascot-video/wavingHand.gif";
import type { ChildProfileRow } from "@/src/types/analytics";

interface AnalysisBannerProps {
  user: ChildProfileRow;
  ageLabel: string;
  enrolledDate: string;
  titleId?: string;
}

const AnalysisBanner = ({
  user,
  ageLabel,
  enrolledDate,
  titleId = "analysis-banner-title",
}: AnalysisBannerProps) => {
  const isImageAvatar =
    user.avatar.startsWith("http://") ||
    user.avatar.startsWith("https://") ||
    user.avatar.startsWith("/") ||
    user.avatar.startsWith("data:image/");

  return (
    <section
      aria-labelledby={titleId}
      className="relative isolate flex min-h-[96px] w-full items-center gap-3 overflow-hidden rounded-3xl px-4 py-2 text-slate-700 shadow-md sm:gap-4 sm:px-7 max-[480px]:min-h-[88px] max-[480px]:rounded-2xl max-[480px]:px-4"
    >
      <img
        src={bannerBackground}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 z-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-sky-50/48 via-sky-50/43 to-sky-50/15"
      />

        <div className="relative z-20 flex min-w-0 flex-1 items-center gap-3 pr-24 sm:gap-4 sm:pr-36">
        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-sky-100 text-3xl shadow-md sm:size-14">
          {isImageAvatar ? (
            <img
              src={user.avatar}
              alt={`${user.name}'s profile`}
              className="h-full w-full object-cover"
            />
          ) : (
            <span role="img" aria-label={`${user.name}'s profile character`}>
              {user.avatar || "🧒"}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <h1
            id={titleId}
            className="analysis-banner-title text-xs font-bold tracking-[0.12em] text-teal-700 uppercase"
          >
            Analysis
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="break-words text-lg font-bold leading-tight tracking-tight text-blue-900 sm:text-xl">
              {user.name}
            </h2>
            <Badge variant="streak" className="gap-1">
              <Star className="size-3.5 fill-current" />
              {user.acumulatedStars} Stars
            </Badge>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-700 sm:text-sm">
            <span>{user.gender}</span>
            <span aria-hidden="true">·</span>
            <span>{ageLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5 shrink-0 text-sky-700" />
              Enrolled {enrolledDate}
            </span>
          </p>
        </div>
      </div>

      <div className="absolute right-2 bottom-1 z-30 flex items-end gap-1 sm:right-3 sm:bottom-1 sm:gap-2">
        <img
          src={catMascot}
          alt=""
          aria-hidden="true"
          className="size-16 shrink-0 object-contain sm:size-20"
          loading="lazy"
          decoding="async"
        />
        <Link
          to="/dashboard"
          className="analysis-banner-dashboard-link mb-1 inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-teal-800 shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 sm:px-3 sm:text-xs"
        >
          Dashboard
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    </section>
  );
};

export default AnalysisBanner;
