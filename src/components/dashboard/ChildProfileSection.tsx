
import { useState, useEffect } from "react";
import type { Child } from "../../data/mock-data";
import {
  CalendarDays,
  Cake,
  Venus,
  Mars,
} from "lucide-react";

interface ChildProfileSectionProps {
  child: Child;
  onViewProfile: () => void;
}

// Calculate age using the child's date of birth
const calculateAge = (dateOfBirth: string): number | null => {
  if (!dateOfBirth) return null;

  const birthDate = new Date(`${dateOfBirth.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();

  if (
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age >= 0 ? age : null;
};

// Format date of birth
const formatDate = (dateOfBirth: string): string => {
  if (!dateOfBirth) return "Not provided";

  const date = new Date(`${dateOfBirth.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "Not provided";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Get a consistent fallback avatar
const getDefaultAvatar = (gender: string | null | undefined) => {
  if (gender?.toLowerCase() === "male") return "👦";
  if (gender?.toLowerCase() === "female") return "👧";
  return "🧒";
};

const ChildProfileSection = ({
  child,
//   onViewProfile,
}: ChildProfileSectionProps) => {
  const age = calculateAge(child.dateOfBirth);

  const isFemale = child.gender?.toLowerCase() === "female";
  const isMale = child.gender?.toLowerCase() === "male";

  // Use the database avatar first.
  const avatarSource = child.avatarUrl || child.img || "";

  // Reset image error when switching children or avatar
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [child.id, avatarSource]);

  // Check whether an image URL is available
  const isValidImage =
    Boolean(avatarSource) &&
    (avatarSource.startsWith("http://") ||
      avatarSource.startsWith("https://") ||
      avatarSource.startsWith("/") ||
      avatarSource.startsWith("data:image/"));

  return (
    <section className="relative flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">

      {/* Child Avatar */}
      <div className="relative shrink-0">
        <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-sky-200 bg-white shadow-sm sm:h-32 sm:w-32">

          {isValidImage && !imageError ? (
            <img
              key={`${child.id}-${avatarSource}`}
              src={avatarSource}
              alt={`${child.name}'s profile`}
              className="h-full w-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-sky-50 text-6xl">
              {getDefaultAvatar(child.gender)}
            </div>
          )}

        </div>

        {/* Decorative sparkles */}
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

      {/* Child Information */}
      <div className="min-w-0 flex-1 text-center sm:text-left">

        {/* Name */}
        <h2 className="break-words text-2xl font-extrabold leading-tight tracking-tight text-blue-800 sm:text-3xl">
          {child.name}
        </h2>

        {/* Gender Badge */}
        <div className="mt-2 flex justify-center sm:justify-start">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${
              isFemale
                ? "bg-fuchsia-100 text-fuchsia-700"
                : isMale
                  ? "bg-sky-100 text-sky-700"
                  : "bg-violet-100 text-violet-700"
            }`}
          >
            {isFemale ? (
              <Venus className="h-5 w-5" />
            ) : isMale ? (
              <Mars className="h-5 w-5" />
            ) : null}

            {child.gender || "Not specified"}
          </span>
        </div>

        {/* Date of Birth and Age */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">

          {/* Date of Birth */}
          <div className="flex min-w-0 items-center gap-3 text-left">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 sm:h-12 sm:w-12">
              <CalendarDays className="h-6 w-6 text-sky-500" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-blue-800 sm:text-base">
                {formatDate(child.dateOfBirth)}
              </p>

              {/* <p className="mt-1 text-sm text-slate-500">
                Date of Birth
              </p> */}
            </div>
          </div>

          {/* Age */}
          <div className="flex min-w-0 items-center gap-3 border-t border-blue-200 pt-3 text-left sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-100 sm:h-12 sm:w-12">
              <Cake className="h-6 w-6 text-orange-500" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-blue-800 sm:text-base">
                {age === null
                  ? "Not provided"
                  : `${age} ${age === 1 ? "year" : "years"} old`}
              </p>

              {/* <p className="mt-1 text-sm text-slate-500">
                Age
              </p> */}
            </div>
          </div>
        </div>

        {/* View Full Profile */}
        {/* <button
          type="button"
          onClick={onViewProfile}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white/80 px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-white hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          View Child full profile
          <ArrowRight className="h-4 w-4" />
        </button> */}

      </div>
    </section>
  );
};

export default ChildProfileSection;
