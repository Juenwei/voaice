import { ArrowRight, CalendarDays, Star } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import bannerBackground from "@/src/assets/dashboard/child-profile.png";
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
      className="analysis-banner relative isolate w-full overflow-hidden rounded-[28px] border border-sky-100 bg-cover bg-[center_57%] bg-no-repeat px-4 py-2 text-slate-700 shadow-sm sm:px-5 sm:py-3 lg:px-6 lg:py-3"
      style={{ backgroundImage: `url(${bannerBackground})` }}
    >
      <div className="relative flex min-w-0 flex-col items-center gap-5 pr-20 sm:flex-row sm:items-center sm:gap-6 sm:pr-32">
        <div className="relative shrink-0">
          <div className="flex size-24 items-center justify-center overflow-hidden rounded-full border-4 border-sky-200 bg-white text-5xl shadow-sm sm:size-28 sm:text-6xl lg:size-32">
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
          <span
            aria-hidden="true"
            className="absolute -right-2 top-0 text-2xl text-amber-400"
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="absolute -right-3 top-5 text-xl text-amber-300"
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="absolute -left-1 bottom-3 text-lg text-amber-300"
          >
            ✦
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1
              id={titleId}
              className="m-0 break-words text-2xl font-extrabold leading-tight tracking-tight text-blue-800 sm:text-3xl"
            >
              {user.name}
            </h1>
            <Badge variant="streak" className="gap-1">
              <Star className="size-3.5 fill-current" />
              {user.acumulatedStars} Stars
            </Badge>
          </div>
          <h2 className="mt-1 break-words text-xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-3xl">
            Analysis
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-700 sm:text-sm">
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

      {/* <img
        src={catMascot}
        alt=""
        aria-hidden="true"
        className="absolute right-3 bottom-10 z-10 size-16 shrink-0 object-contain sm:right-5 sm:size-20"
        loading="lazy"
        decoding="async"
      /> */}
      <Link
        to="/dashboard"
        className="analysis-banner-dashboard-link absolute right-0 bottom-0 z-20 inline-flex items-center gap-1 rounded-tl-[28px] bg-white/70 px-3 py-2 text-md font-semibold text-primary transition hover:bg-secondary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
      >
        Dashboard
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
};

export default AnalysisBanner;
