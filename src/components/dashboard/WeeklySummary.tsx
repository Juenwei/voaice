

import { useState, useEffect } from "react";

import {

  AudioLines,

  BookOpen,

  CalendarDays,

  Flame,

  Target,

  ChevronLeft,

  ChevronRight,

  ChevronDown,

} from "lucide-react";



import { useChild } from "../../context/ChildContext";



// =========================================================

// INTERFACES

// =========================================================



interface WeeklyAnalyticsResponse {

  child_id: number;

  week_start: string;

  week_end: string;

  words_practised: number;

  practice_accuracy: number | null;

  completed_sessions: number;

  practice_days: number;

  goal_days: number;

}



interface WeeklyStats {

  wordsPractised: number;

  sessions: number;

  accuracy: number;

  practiceDays: number;

  goalDays: number;

}



// =========================================================

// SETTINGS

// =========================================================



const API_BASE_URL = (

  import.meta.env.VITE_API_BASE_URL ?? ""

).replace(/\/$/, "");



const getTodayString = (): string => {

  const today = new Date();



  const year = today.getFullYear();

  const month = String(today.getMonth() + 1).padStart(2, "0");

  const day = String(today.getDate()).padStart(2, "0");



  return `${year}-${month}-${day}`;

};



// Parse YYYY-MM-DD using local date to avoid UTC shifting.

const parseLocalDate = (value: string): Date => {

  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);

};



// Convert any selected date into Monday of that week.

const getMondayDate = (dateString: string): string => {

  const date = parseLocalDate(dateString);

  const dayOfWeek = date.getDay();



  const difference = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;



  date.setDate(date.getDate() + difference);



  return toDateString(date);

};



// Convert Date into YYYY-MM-DD.

const toDateString = (date: Date): string => {

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");



  return `${year}-${month}-${day}`;

};



// Get Sunday from selected week's Monday.

const getSundayDate = (weekStart: string): string => {

  const sunday = parseLocalDate(weekStart);

  sunday.setDate(sunday.getDate() + 6);



  return toDateString(sunday);

};



// Format week range.

const formatWeekRange = (

  weekStart: string,

  weekEnd: string

): string => {

  if (!weekStart || !weekEnd) return "Select a week";



  const start = parseLocalDate(weekStart);

  const end = parseLocalDate(weekEnd);



  const options: Intl.DateTimeFormatOptions = {

    day: "numeric",

    month: "short",

    year: "numeric",

  };



  return `${start.toLocaleDateString("en-GB", options)} – ${end.toLocaleDateString("en-GB", options)}`;

};



// Generate calendar dates starting from Monday.

const getCalendarDays = (monthDate: Date): Date[] => {

  const firstDay = new Date(

    monthDate.getFullYear(),

    monthDate.getMonth(),

    1

  );



  const start = new Date(firstDay);

  const offset = (firstDay.getDay() + 6) % 7;



  start.setDate(firstDay.getDate() - offset);



  const lastDay = new Date(

    monthDate.getFullYear(),

    monthDate.getMonth() + 1,

    0

  );



  const end = new Date(lastDay);

  const endOffset = 6 - ((lastDay.getDay() + 6) % 7);



  end.setDate(lastDay.getDate() + endOffset);



  const days: Date[] = [];



  for (

    const current = new Date(start);

    current <= end;

    current.setDate(current.getDate() + 1)

  ) {

    days.push(new Date(current));

  }



  return days;

};



// =========================================================

// COMPONENT

// =========================================================



const WeeklySummary = () => {

  const { selectedChild, loading: childLoading } = useChild();



  const [selectedDate, setSelectedDate] = useState(getTodayString());



  const [calendarOpen, setCalendarOpen] = useState(false);



  const [displayedMonth, setDisplayedMonth] = useState(() => {

    const today = new Date();

    return new Date(today.getFullYear(), today.getMonth(), 1);

  });



  const [stats, setStats] = useState<WeeklyStats>({

    wordsPractised: 0,

    sessions: 0,

    accuracy: 0,

    practiceDays: 0,

    goalDays: 7,

  });



  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);



  // Selected week's Monday and Sunday.

  const weekStart = getMondayDate(selectedDate);

  const weekEnd = getSundayDate(weekStart);



  // =======================================================

  // FETCH WEEKLY ANALYTICS

  // =======================================================



  useEffect(() => {

    if (childLoading) return;



    const childId = Number(selectedChild?.id);



    if (

      !selectedChild?.id ||

      !Number.isInteger(childId) ||

      childId <= 0

    ) {

      setStats({

        wordsPractised: 0,

        sessions: 0,

        accuracy: 0,

        practiceDays: 0,

        goalDays: 7,

      });



      setError(null);

      setLoading(false);

      return;

    }



    const controller = new AbortController();



    const fetchWeeklySummary = async () => {

      try {

        setLoading(true);

        setError(null);



        const response = await fetch(

          `${API_BASE_URL}/api/v1/weekly-analytics/${childId}?week_start=${weekStart}`,

          {

            method: "GET",

            headers: {

              Accept: "application/json",

            },

            signal: controller.signal,

          }

        );



        if (!response.ok) {

          const errorData = await response.json().catch(() => null);



          throw new Error(

            errorData?.detail ||

              `Failed to load weekly analytics (${response.status})`

          );

        }



        const data: WeeklyAnalyticsResponse =

          await response.json();



        setStats({

          wordsPractised: Number(data.words_practised ?? 0),

          sessions: Number(data.completed_sessions ?? 0),

          accuracy: Number(data.practice_accuracy ?? 0),

          practiceDays: Number(data.practice_days ?? 0),

          goalDays: Number(data.goal_days ?? 7),

        });



      } catch (err) {

        if (

          err instanceof Error &&

          err.name === "AbortError"

        ) {

          return;

        }



        setError(

          err instanceof Error

            ? err.message

            : "Unable to load weekly practice summary."

        );

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false);

        }

      }

    };



    void fetchWeeklySummary();



    return () => controller.abort();



  }, [selectedChild?.id, childLoading, weekStart]);



  // =======================================================

  // STATISTIC CARDS

  // =======================================================



  const cards = [

    {

      title: "Words practised",

      value: String(stats.wordsPractised),

      icon: BookOpen,

      cardColor: "bg-emerald-50",

      borderColor: "border-emerald-100",

      iconBg: "bg-emerald-100",

      iconColor: "text-emerald-600",

      decoration: "bg-emerald-200/60",

    },

    {

      title: "Practice accuracy",

      value: `${stats.accuracy.toFixed(1)}%`,

      icon: Target,

      cardColor: "bg-orange-50",

      borderColor: "border-orange-100",

      iconBg: "bg-orange-100",

      iconColor: "text-orange-500",

      decoration: "bg-orange-200/60",

    },

    {

      title: "Completed sessions",

      value: String(stats.sessions),

      icon: Flame,

      cardColor: "bg-purple-50",

      borderColor: "border-purple-100",

      iconBg: "bg-purple-100",

      iconColor: "text-purple-600",

      decoration: "bg-purple-200/60",

    },

    {

      title: "Days practised",
      value: `${stats.practiceDays}/${stats.goalDays}`,

      icon: CalendarDays,

      cardColor: "bg-sky-50",

      borderColor: "border-sky-100",

      iconBg: "bg-sky-100",

      iconColor: "text-blue-600",

      decoration: "bg-sky-200/60",

    },

  ];



  // =======================================================

  // RENDER

  // =======================================================



  return (

    <section className="flex w-full flex-col gap-3">



      {/* Header + Custom Week Picker */}

      <div className="relative z-20 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">



        {/* Header */}

        <div className="flex items-center gap-2">

          <AudioLines className="h-6 w-6 shrink-0 text-blue-500" />



          <div>

            <h2 className="text-xl font-black tracking-tight text-blue-800 sm:text-2xl">

              Weekly Overview

            </h2>



            <p className="text-xs text-slate-500">

              Your child's weekly practice performance

            </p>

          </div>

        </div>



        {/* Week Picker */}

        <div className="relative">



          {/* Picker Trigger */}

          <button

            type="button"

            onClick={() => setCalendarOpen((open) => !open)}

            aria-expanded={calendarOpen}

            aria-label="Choose a week"

            className="flex w-full items-center justify-between gap-3 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-blue-800 shadow-sm transition hover:border-blue-300 hover:shadow-md sm:w-auto"

          >

            <CalendarDays className="h-5 w-5 shrink-0 text-blue-500" />



            <span>

              {formatWeekRange(weekStart, weekEnd)}

            </span>



            <ChevronDown

              className={`h-4 w-4 shrink-0 text-blue-600 transition-transform ${

                calendarOpen ? "rotate-180" : ""

              }`}

            />

          </button>



          {/* Calendar Popover */}

          {calendarOpen && (

            <div className="absolute right-0 top-full z-50 mt-3 w-[min(340px,calc(100vw-40px))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">



              {/* Calendar Header */}

              <div className="mb-4 flex items-center justify-between">



                <button

                  type="button"

                  onClick={() =>

                    setDisplayedMonth(

                      new Date(

                        displayedMonth.getFullYear(),

                        displayedMonth.getMonth() - 1,

                        1

                      )

                    )

                  }

                  aria-label="Previous month"

                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"

                >

                  <ChevronLeft className="h-5 w-5" />

                </button>



                <h3 className="text-base font-bold text-slate-800">

                  {displayedMonth.toLocaleDateString("en-GB", {

                    month: "long",

                    year: "numeric",

                  })}

                </h3>



                <button

                  type="button"

                  disabled={

                    displayedMonth.getFullYear() ===

                      new Date().getFullYear() &&

                    displayedMonth.getMonth() >= new Date().getMonth()

                  }

                  onClick={() =>

                    setDisplayedMonth(

                      new Date(

                        displayedMonth.getFullYear(),

                        displayedMonth.getMonth() + 1,

                        1

                      )

                    )

                  }

                  aria-label="Next month"

                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-30"

                >

                  <ChevronRight className="h-5 w-5" />

                </button>



              </div>



              {/* Weekday Labels */}

              <div className="mb-2 grid grid-cols-7 text-center">

                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(

                  (day) => (

                    <div

                      key={day}

                      className="py-2 text-xs font-bold text-slate-500"

                    >

                      {day}

                    </div>

                  )

                )}

              </div>



              {/* Calendar Dates */}

              <div className="grid grid-cols-7 gap-y-1">

                {getCalendarDays(displayedMonth).map((day) => {

                  const dateString = toDateString(day);



                  const selected = dateString === selectedDate;



                  const isInSelectedWeek =

                    dateString >= weekStart &&

                    dateString <= weekEnd;



                  const isCurrentMonth =

                    day.getMonth() === displayedMonth.getMonth();



                  const isFuture =

                    dateString > getTodayString();



                  return (

                    <button

                      key={dateString}

                      type="button"

                      disabled={isFuture}

                      onClick={() => {

                        setSelectedDate(dateString);



                        setDisplayedMonth(

                          new Date(

                            day.getFullYear(),

                            day.getMonth(),

                            1

                          )

                        );



                        setCalendarOpen(false);

                      }}

                      aria-label={day.toLocaleDateString("en-GB")}

                      aria-pressed={selected}

                      className={`

                        relative flex h-10 items-center justify-center text-sm font-semibold

                        transition

                        ${!isCurrentMonth ? "text-slate-300" : "text-slate-700"}

                        ${isInSelectedWeek ? "bg-blue-100 text-blue-700" : "hover:bg-blue-50"}

                        ${selected ? "!rounded-full !bg-blue-600 !text-white shadow-sm" : ""}

                        ${isFuture ? "cursor-not-allowed opacity-30" : "cursor-pointer"}

                        ${isInSelectedWeek && day.getDay() === 1 && !selected ? "rounded-l-full" : ""}

                        ${isInSelectedWeek && day.getDay() === 0 && !selected ? "rounded-r-full" : ""}

                      `}

                    >

                      {day.getDate()}

                    </button>

                  );

                })}

              </div>



              {/* Selected Week Summary */}

              <div className="mt-4 flex items-center gap-3 rounded-xl bg-blue-50 px-3 py-3">

                <CalendarDays className="h-6 w-6 shrink-0 text-blue-600" />



                <div>

                  <p className="text-xs font-medium text-slate-500">

                    Selected week

                  </p>



                  <p className="text-sm font-bold text-blue-800">

                    {formatWeekRange(weekStart, weekEnd)}

                  </p>

                </div>

              </div>



            </div>

          )}

        </div>

      </div>



      {/* Loading */}

      {(childLoading || loading) && (

        <div className="py-6 text-center text-sm text-slate-500">

          Loading weekly practice statistics...

        </div>

      )}



      {/* Error */}

      {!childLoading && !loading && error && (

        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">

          {error}

        </div>

      )}



      {/* No Child Selected */}

      {!childLoading && !loading && !error && !selectedChild && (

        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">

          Please select a child profile to view practice statistics.

        </div>

      )}



      {/* Statistic Cards */}

      {!childLoading && !loading && !error && selectedChild && (

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">



          {cards.map((card) => {

            const Icon = card.icon;



            return (

              <article

                key={card.title}

                className={`relative isolate flex min-h-[88px] items-center gap-3 overflow-hidden rounded-2xl border ${card.borderColor} ${card.cardColor} px-3 py-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:min-h-[96px] sm:px-4`}

              >

                {/* Decorative Background */}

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



                {/* Statistic */}

                <div className="relative min-w-0 flex-1">
                  {card.title === "Days practised" ? (
                    <p className="text-xl font-black leading-tight tracking-tight sm:text-2xl">
                      <span className="text-blue-800">
                        {stats.practiceDays}
                      </span>
                      <span className="mx-0.5 text-slate-400">/</span>
                      <span className="text-blue-500">
                        {stats.goalDays}
                      </span>
                      <span className="ml-1 text-blue-500"
                      >days</span>
                    </p>
                  ) : (
                    <p className="text-xl font-black leading-tight tracking-tight text-blue-800 sm:text-2xl">
                      {card.value}
                    </p>
                  )}

                  <p className="mt-1.5 text-xs font-semibold leading-tight text-slate-500">
                    {card.title}
                  </p>
                </div>

              </article>

            );

          })}



        </div>

      )}



    </section>

  );

};



export default WeeklySummary;
