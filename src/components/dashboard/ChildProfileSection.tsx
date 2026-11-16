
import { useState, useEffect } from "react";
import type { Child } from "../../types/child";
import {
  Cake,
  CalendarHeart,
  Venus,
  Mars,
  Star,
} from "lucide-react";

interface ChildProfileSectionProps {
  child: Child;
  onViewProfile: () => void;
}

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

const getDefaultAvatar = (gender: string | null | undefined) => {
  if (gender?.toLowerCase() === "male") return "👦";
  if (gender?.toLowerCase() === "female") return "👧";
  return "🧒";
};

const isImageUrl = (value: unknown): value is string => {
  if (typeof value !== "string" || !value.trim()) return false;

  const source = value.trim();

  return (
    source.startsWith("http://") ||
    source.startsWith("https://") ||
    source.startsWith("/") ||
    source.startsWith("data:image/")
  );
};

const ChildProfileSection = ({
  child,
}: ChildProfileSectionProps) => {
  const age = calculateAge(child.dateOfBirth);

  const isFemale = child.gender?.toLowerCase() === "female";
  const isMale = child.gender?.toLowerCase() === "male";

  const accumulatedStars =
    (child as Child & { accumulatedStars?: number }).accumulatedStars ?? 0;

  const avatarSource = [
    child.img,
    child.avatarUrl,
  ].find(isImageUrl)?.trim() || "";

  const avatarFallback =
    child.img && !isImageUrl(child.img)
      ? child.img
      : child.avatarUrl && !isImageUrl(child.avatarUrl)
        ? child.avatarUrl
        : getDefaultAvatar(child.gender);

  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [child.id, avatarSource]);

  const showImage = Boolean(avatarSource) && !imageError;

  return (
    <section className="relative flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">

      {/* Child Avatar */}
      <div className="relative shrink-0">
        <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-sky-200 bg-white shadow-sm sm:h-32 sm:w-32">
          {showImage ? (
            <img
              key={`${child.id}-${avatarSource}`}
              src={avatarSource}
              alt={`${child.name}'s profile`}
              className="h-full w-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-sky-50 text-6xl">
              {avatarFallback}
            </div>
          )}
        </div>

        {/* Decorative Sparkles */}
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

        {/* Gender and Accumulated Stars */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">

          {/* Gender Badge */}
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

          {/* Accumulated Stars */}
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-bold text-amber-800">
            <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
            {/* {accumulatedStars.toLocaleString()} Stars */}
            {child.starsEarned} Stars
          </span>
        </div>

        {/* Date of Birth and Age */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">

          {/* Date of Birth */}
          <div className="flex min-w-0 items-center gap-3 text-left">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 sm:h-12 sm:w-12">
              <Cake className="h-6 w-6 text-sky-500" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-blue-800 sm:text-base">
                {formatDate(child.dateOfBirth)}
              </p>
            </div>
          </div>

          {/* Age */}
          <div className="flex min-w-0 items-center gap-3 border-t border-blue-200 pt-3 text-left sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-100 sm:h-12 sm:w-12">
              <CalendarHeart className="h-6 w-6 text-orange-500" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-blue-800 sm:text-base">
                {age === null
                  ? "Not provided"
                  : `${age} ${age === 1 ? "year" : "years"} old`}
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default ChildProfileSection;
