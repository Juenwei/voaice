import React, { useEffect, useRef, useState } from "react";
import { AudioLines, CalendarDays, Check, ChevronDown, Clock, Flag } from "lucide-react";
import { DATE_RANGES } from "../../data/mock-data";

// import "../../../../../packages/ui/src/styles/material-symbols.css";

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

    document.addEventListener("click", handleClickOutside);

    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  const handleDateRangeChange = (range: string) => {
    onDateRangeChange(range);
    setDateDropdownOpen(false);
  };

  return (
    <section className="flex w-full flex-col gap-4 py-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 max-[768px]:items-start">
        <div className="text-xl leading-tight font-bold">
          Weekly Summary
        </div>

        <div className="relative max-[768px]:w-full" ref={dateDropdownRef}>
          <button
            type="button"
            onClick={() => setDateDropdownOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full border border-[#DCEDEF] bg-[#EFFBFC] px-4 py-2 text-[#172033] transition-colors duration-200 hover:border-[#0EB4C9] max-[768px]:w-full max-[768px]:justify-center"
          >
            <CalendarDays
                aria-hidden="true"
                className="size-4 text-primary"
            />
            {/* <span className="material-symbols-outlined text-lg text-[#0EB4C9]">
              calendar_today
            </span> */}

            <span className="text-xs font-bold">{selectedDateRange}</span>

            {/* <span
              className={`material-symbols-outlined text-lg text-[#5A6E78] transition-transform duration-200 ${dateDropdownOpen ? "rotate-180" : ""} `}
            >
              expand_more
            </span> */}
            <ChevronDown
                aria-hidden="true"
                className="size-4 text-primary"
            />
          </button>

          {dateDropdownOpen && (
            <div className="absolute top-[calc(100%+8px)] right-0 z-50 flex w-60 flex-col gap-1 rounded-2xl border border-[#DCEDEF] bg-white p-2 shadow-[0_10px_30px_rgba(0,0,0,0.12)] max-[768px]:w-full">
              {DATE_RANGES.map((range) => {
                const isSelected = range === selectedDateRange;

                return (
                  <button
                    key={range}
                    type="button"
                    onClick={() => handleDateRangeChange(range)}
                    className={`flex w-full items-center justify-between rounded-xl border-0 px-3.5 py-2.5 text-left text-[13px] transition-colors duration-200 hover:bg-[#EFFBFC] ${
                      isSelected
                        ? "bg-[#EFFBFC] font-bold text-[#006875]"
                        : "bg-transparent font-medium text-[#172033]"
                    } `}
                  >
                    <span>{range}</span>

                    {isSelected && (
                      <Check
                            aria-hidden="true"
                            className="size-4 text-primary"
                        />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 max-[768px]:grid-cols-1">
        {/* Practice Sessions */}
        <div className="flex min-h-[150px] flex-col justify-between rounded-2xl border border-[#DCEDEF] bg-[#EFFBFC] p-5 transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(0,0,0,0.08)] max-[768px]:min-h-[130px] max-[480px]:p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(245,158,11,0.15)] text-[#F59E0B]">
            {/* <span className="material-symbols-outlined text-[21px]">flag</span> */}
            <Flag
                aria-hidden="true"
                className="size-5"
            />
          </div>

          <div className="mt-3 flex flex-col">
            <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#5A6E78] uppercase">
              PRACTICE SESSIONS
            </span>

            <span className="mt-1 text-[28px] leading-tight font-black tracking-[-0.02em] text-[#172033] max-[480px]:text-[26px]">
              {stats.sessions}
            </span>

            <span className="mt-0.5 text-[11px] font-semibold text-[#5A6E78]">
              this week
            </span>
          </div>
        </div>

        {/* Practice Time */}
        <div className="flex min-h-[150px] flex-col justify-between rounded-2xl border border-[#DCEDEF] bg-[#EFFBFC] p-5 transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(0,0,0,0.08)] max-[768px]:min-h-[130px] max-[480px]:p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(14,180,201,0.15)] text-[#0EB4C9]">
            <Clock
                aria-hidden="true"
                className="size-5"
            />
          </div>

          <div className="mt-3 flex flex-col">
            <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#5A6E78] uppercase">
              PRACTICE TIME
            </span>

            <span className="mt-1 text-[28px] leading-tight font-black tracking-[-0.02em] text-[#172033] max-[480px]:text-[26px]">
              {stats.minutes}m
            </span>

            <span className="mt-0.5 text-[11px] font-semibold text-[#5A6E78]">
              minutes
            </span>
          </div>
        </div>

        {/* Average Accuracy */}
        <div className="flex min-h-[150px] flex-col justify-between rounded-2xl border border-[#DCEDEF] bg-[#EFFBFC] p-5 transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(0,0,0,0.08)] max-[768px]:min-h-[130px] max-[480px]:p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(16,185,129,0.15)] text-[#10B981]">
            <AudioLines
                aria-hidden="true"
                className="size-5"
            />
          </div>

          <div className="mt-3 flex flex-col">
            <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#5A6E78] uppercase">
              AVERAGE ACCURACY
            </span>

            <span className="mt-1 text-[28px] leading-tight font-black tracking-[-0.02em] text-[#172033] max-[480px]:text-[26px]">
              {stats.accuracy}%
            </span>

            <span className="mt-0.5 flex min-w-0 overflow-hidden text-[11px] font-bold text-ellipsis whitespace-nowrap text-[#10B981]">
              {stats.trendText}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WeeklySummary;
