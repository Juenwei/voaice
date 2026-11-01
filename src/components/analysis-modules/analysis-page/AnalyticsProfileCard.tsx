import { CalendarDays, ChevronLeft, Star } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import catMascot from "@/src/assets/mascot/mascot-video/wavingHand.gif";
import type { ChildProfileRow } from "@/src/types/analytics";

interface AnalyticsProfileCardProps {
  user: ChildProfileRow;
  ageLabel: string;
  enrolledDate: string;
}

const AnalyticsProfileCard = ({
  user,
  ageLabel,
  enrolledDate,
}: AnalyticsProfileCardProps) => (
  <section className="relative isolate overflow-hidden rounded-[28px] border border-sky-100 bg-gradient-to-br from-white via-sky-50 to-blue-50 p-4 shadow-sm sm:p-5">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-sky-100/70"
    />

    <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <div className="relative shrink-0">
          <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-white bg-sky-100 shadow-md sm:h-24 sm:w-24">
            <img
              src={user.avatar}
              alt={`${user.name}'s profile`}
              className="h-full w-full object-cover"
            />
          </div>
          <span
            aria-hidden="true"
            className="absolute -right-2 top-1 text-xl text-amber-400"
          >
            ✦
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-black leading-tight tracking-tight text-blue-900 sm:text-3xl">
              {user.name}
            </h1>
            <Badge variant="streak" className="gap-1">
              <Star className="size-3.5 fill-current" />
              {user.acumulatedStars} Stars
            </Badge>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-slate-600">
            <span>{user.gender}</span>
            <span aria-hidden="true">·</span>
            <span>{ageLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 text-sky-600" />
              Enrolled {enrolledDate}
            </span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
        <img
          src={catMascot}
          alt=""
          aria-hidden="true"
          className="h-16 w-16 object-contain sm:h-30 sm:w-30"
          loading="lazy"
          decoding="async"
        />
        <Link
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white/90 px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-white hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          to="/dashboard"
        >
          <ChevronLeft className="h-4 w-4" />
          Dashboard
        </Link>
      </div>
    </div>
  </section>
);

export default AnalyticsProfileCard;
