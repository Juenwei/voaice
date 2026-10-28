
import React, { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Flame,
  Target,
  TrendingUp,
} from "lucide-react";

import { DATE_RANGES } from "../../data/mock-data";

interface WeeklyStats {
  sessions: number;
  minutes: number;
  accuracy: number;
  trendText: string;
}

interface WeeklySummaryProps {
  selectedDateRange: string;
  onDateRangeChange: (range: string) => void;
  stats: WeeklyStats;
}

const WeeklySummary: React.FC<WeeklySummaryProps> = ({
  selectedDateRange,
  onDateRangeChange,
  stats,
}) => {
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const dateDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dateDropdownRef.current &&
        event.target instanceof Node &&
        !dateDropdownRef.current.contains(event.target)
      ) {
        setDateDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleDateRangeChange = (range: string) => {
    onDateRangeChange(range);
    setDateDropdownOpen(false);
  };

  const cards = [
    {
      title: "Words practised",
      value: "42",
      trend: "12%",
      icon: BookOpen,
      cardColor: "bg-emerald-50",
      borderColor: "border-emerald-100",
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600",
      trendColor: "text-emerald-600",
      decoration: "bg-emerald-200/60",
    },
    {
      title: "Practice accuracy",
      value: `${stats.accuracy}%`,
      trend: "8%",
      icon: Target,
      cardColor: "bg-orange-50",
      borderColor: "border-orange-100",
      iconBg: "bg-orange-100",
      iconColor: "text-orange-500",
      trendColor: "text-emerald-600",
      decoration: "bg-orange-200/60",
    },
    {
      title: "Sessions this week",
      value: String(stats.sessions),
      trend: "2",
      icon: Flame,
      cardColor: "bg-purple-50",
      borderColor: "border-purple-100",
      iconBg: "bg-purple-100",
      iconColor: "text-purple-600",
      trendColor: "text-emerald-600",
      decoration: "bg-purple-200/60",
    },
    {
      title: "Total practice time",
      value: `${stats.minutes} min`,
      trend: "18%",
      icon: Clock,
      cardColor: "bg-sky-50",
      borderColor: "border-sky-100",
      iconBg: "bg-sky-100",
      iconColor: "text-blue-600",
      trendColor: "text-emerald-600",
      decoration: "bg-sky-200/60",
    },
  ];

  return (
    <section className="flex w-full flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AudioLines className="h-6 w-6 text-blue-500" />

          <h2 className="text-xl font-black tracking-tight text-blue-800 sm:text-2xl">
            Weekly Overview
          </h2>
        </div>

        {/* Date range dropdown */}
        <div className="relative z-20" ref={dateDropdownRef}>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={dateDropdownOpen}
            onClick={() => setDateDropdownOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full border border-blue-100 bg-white/90 px-3 py-2 text-blue-800 transition hover:border-blue-300 hover:bg-blue-50"
          >
            <CalendarDays className="h-4 w-4" />

            <span className="text-xs font-bold">
              {selectedDateRange}
            </span>

            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                dateDropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {dateDropdownOpen && (
            <div
              role="listbox"
              className="absolute right-0 top-[calc(100%+8px)] z-50 flex w-48 flex-col gap-1 rounded-2xl border border-blue-100 bg-white p-2 shadow-lg"
            >
              {DATE_RANGES.map((range) => {
                const isSelected = range === selectedDateRange;

                return (
                  <button
                    key={range}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleDateRangeChange(range)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                      isSelected
                        ? "bg-sky-50 font-bold text-blue-800"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>{range}</span>

                    {isSelected && (
                      <Check className="h-4 w-4 text-blue-600" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Statistic cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.title}
              className={`relative isolate flex min-h-[88px] items-center gap-3 overflow-hidden rounded-2xl border ${card.borderColor} ${card.cardColor} px-3 py-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:min-h-[96px] sm:px-4`}
            >
              {/* Decorative pastel circles */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-7 -right-3 -z-10 h-16 w-24 rounded-full ${card.decoration} opacity-60`}
              />

              {/* Icon */}
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.iconBg} sm:h-14 sm:w-14`}
              >
                <Icon
                  aria-hidden="true"
                  className={`h-7 w-7 ${card.iconColor} sm:h-8 sm:w-8`}
                  strokeWidth={2.5}
                />
              </div>

              {/* Statistic information */}
              <div className="relative min-w-0 flex-1">
                <p className="text-xl font-black leading-tight tracking-tight text-blue-800 sm:text-2xl">
                  {card.value}
                </p>

                <p className="mt-0.5 text-xs font-semibold leading-tight text-slate-500">
                  {card.title}
                </p>

                {/* Single increase arrow */}
                <p
                  className={`mt-1 flex items-center gap-1 text-[11px] font-bold ${card.trendColor}`}
                >
                  <TrendingUp className="h-3 w-3 shrink-0" />
                  <span>{card.trend}</span>
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default WeeklySummary;
